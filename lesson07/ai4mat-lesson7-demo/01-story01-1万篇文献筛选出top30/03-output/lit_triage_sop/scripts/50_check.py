#!/usr/bin/env python3
"""第 5 步：一键质检 Q1–Q10（+ 催化剂回归 + 误杀受害者回归）。

设计原则：Q1 断言的是**运行时守恒**（blocks == unique_ut == sum(stages)），
不断言任何 stage 的字面常数；字面值只作打印对照。

用法：.venv/bin/python scripts/50_check.py [--rerun]
"""
import argparse
import csv
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

import duckdb
from openpyxl import load_workbook

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lit_rules as R

results = []


def check(qid, name, ok, detail):
    results.append((qid, name, "PASS" if ok is True else ("PENDING" if ok is None else "FAIL"), detail))
    return ok


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rerun", action="store_true", help="连跑 30/40 两次比对哈希（耗时约 20 s）")
    args = ap.parse_args()

    terms = R.load_terms()
    out = R.OUT
    con = duckdb.connect()
    con.execute(f"CREATE VIEW scored AS SELECT * FROM read_parquet('{out/'scored.parquet'}')")
    stats = json.loads((out / "stats.json").read_text(encoding="utf-8"))

    # ---- Q1 运行时守恒
    blocks, header_lines = R.parse_ciw(R.SRC_DIR)
    n_blocks = len(blocks)
    n_uniq = len({r.get("UT") for r in blocks if r.get("UT")})
    n_rows = con.execute("SELECT count(*) FROM scored").fetchone()[0]
    sum_stages = stats["sum_stages"]
    ok = (n_blocks == n_uniq == n_rows == sum_stages == 10078) and header_lines == 22
    check("Q1", "运行时守恒 blocks==unique_ut==rows==sum(stages)", ok,
          f"blocks {n_blocks} / unique {n_uniq} / rows {n_rows} / sum(stages) {sum_stages} / 文件头 {header_lines} 行")

    # ---- Q2 空值
    empty = con.execute("SELECT count(*) FROM scored WHERE ut IS NULL OR title IS NULL OR trim(title)=''").fetchone()[0]
    no_doi = con.execute("SELECT count(*) FROM scored WHERE coalesce(doi,'')=''").fetchone()[0]
    check("Q2", "无空 ut/title；doi 缺失如实保留", empty == 0 and no_doi > 0,
          f"空 ut/title {empty} 条 · 无 DOI {no_doi} 条（预期 401）")

    # ---- Q3 哈希复算
    digest = hashlib.sha256((out / "scored_for_hash.csv").read_bytes()).hexdigest()
    saved = (out / "scored_for_hash.sha256").read_text().split()[0]
    ok3 = digest == saved
    detail3 = f"sha256 {digest[:16]}… {'== 落盘值' if ok3 else '≠ 落盘值'}"
    if args.rerun and ok3:
        subprocess.run([sys.executable, "scripts/30_screen_score.py"], check=True, capture_output=True)
        subprocess.run([sys.executable, "scripts/40_export.py"], check=True, capture_output=True)
        again = hashlib.sha256((out / "scored_for_hash.csv").read_bytes()).hexdigest()
        ok3 = again == digest
        detail3 += f" · 重跑 {'一致' if ok3 else '不一致'}"
    check("Q3", "打分可复算（固定排序 + 定点小数）", ok3, detail3)

    # ---- Q4 Top30 卫生
    top = con.execute("SELECT * FROM scored WHERE ut IN (SELECT ut FROM read_parquet(?) )",
                      [str(out / "top30.parquet")]).fetch_count if False else con.execute(
        f"SELECT * FROM scored WHERE ut IN (SELECT ut FROM read_parquet('{out/'top30.parquet'}'))").fetchall()
    cols = [d[0] for d in con.description]
    top = [dict(zip(cols, r)) for r in top]
    bad_stage = [t for t in top if t["stage"] != "included"]
    bad_mode = [t for t in top if t["reaction_mode"] != "thermal"]
    uniq_ut = len({t["ut"] for t in top}) == len(top) == 30
    labeled = sum(1 for t in top if t["catalyst_level1"] != "unlabeled")
    check("Q4", "Top30：零淘汰/零非热催化/30 条不重复/标签 30", 
          not bad_stage and not bad_mode and uniq_ut and labeled == 30,
          f"淘汰混入 {len(bad_stage)} · 非 thermal {len(bad_mode)} · 唯一 {uniq_ut} · 标签 {labeled}/30")

    # ---- Q5/Q6 金标准依赖项
    def kappa_from(rows):
        pairs = [(r["decision_a"], r["decision_b"]) for r in rows if r.get("decision_a")]
        if not pairs:
            return float("nan"), 0.0
        n = len(pairs)
        po = sum(1 for a, b in pairs if a == b) / n
        cats = {x for p in pairs for x in p}
        pe = sum((sum(1 for a, _ in pairs if a == c) / n) * (sum(1 for _, b in pairs if b == c) / n) for c in cats)
        return ((po - pe) / (1 - pe) if pe < 1 else float("nan")), po

    t30 = R.DATA / "top30_labels_merged_v2.csv"  # v1 为 P3-INC-1 披露态，禁止作放行依据
    if t30.exists():
        rows = list(csv.DictReader(open(t30, encoding="utf-8-sig")))
        inc = sum(1 for g in rows if g["label"] == "include")
        check("Q5", "Top30 异构双 AI 一致 include ≥27/30", inc >= 27,
              f"一致 include {inc}/{len(rows)}（分歧→uncertain {sum(1 for g in rows if g['label']=='uncertain')} 条）")
    else:
        check("Q5", "Top30 异构双 AI 一致 include ≥27/30", None,
              "PENDING：缺 data/top30_labels_glm_v2.csv（v1 为披露态，不可作放行依据）")

    gold = R.DATA / "gold_40_v2.csv"  # 同上：只认 v2 干净轮
    if gold.exists():
        rows = list(csv.DictReader(open(gold, encoding="utf-8-sig")))
        k, po = kappa_from(rows)
        key_file = R.DATA / ("gold_40_v2_sampling_key.csv" if "v2" in gold.name else "gold_40_sampling_key.csv")
        key = {r["ut"]: float(r["score_total"]) for r in csv.DictReader(open(key_file, encoding="utf-8-sig"))}
        ranked = sorted(rows, key=lambda g: -key.get(g["ut"], 0))[:10]
        hit = sum(1 for g in ranked if g["label"] == "include")
        pabak = 2 * po - 1
        cats = sorted({x for g in rows for x in (g["decision_a"], g["decision_b"])})
        pi = {c: (sum(1 for g in rows if g["decision_a"] == c) + sum(1 for g in rows if g["decision_b"] == c)) / (2 * len(rows)) for c in cats}
        pe = sum(pi[c] * (1 - pi[c]) for c in cats) / (max(1, len(cats) - 1))
        ac1 = (po - pe) / (1 - pe) if pe < 1 else float("nan")
        check("Q6", "precision@10 与 κ（n=40，CI≈±0.2，仅作校准）", (hit / 10) >= 0.8 and k >= 0.6,
              f"precision@10 = {hit}/10 · 一致率 {po:.3f} · κ {k:.3f}（门槛 0.6）"
              f" · PABAK {pabak:.3f} · AC1 {ac1:.3f}【解释用，不作放行】"
              + ("" if k >= 0.6 else " → 已触发「回改判据」（p2 三条边界），修订有效性见 Q6b；本条保留 FAIL 作为历史记录"))
    else:
        check("Q6", "precision@10 与 κ（n=40，CI≈±0.2，仅作校准）", None,
              "PENDING：缺 data/gold_40_v2_labels_glm.csv（v1 为披露态，不可作放行依据）")

    v3 = R.DATA / "gold_v3_boundary.csv"
    if v3.exists():
        rows = list(csv.DictReader(open(v3, encoding="utf-8-sig")))
        k, po = kappa_from(rows)
        check("Q6b", "判据修订后边界加密复测（v3，24 条）κ ≥ 0.6", k >= 0.6,
              f"一致率 {po:.3f} · κ {k:.3f} · 分歧 {sum(1 for g in rows if g['agreement']=='0')} 条")
    else:
        check("Q6b", "判据修订后边界加密复测（v3，24 条）κ ≥ 0.6", None,
              "PENDING：缺 data/gold_v3_boundary_labels_glm.csv（DeepSeek 侧 24 条已落盘）")

    # ---- Q7 淘汰留证分层抽样可执行性
    strat = con.execute("""
        SELECT stage, count(*) FROM scored WHERE stage <> 'included' GROUP BY 1 ORDER BY 2 DESC
    """).fetchall()
    sample = con.execute("""
        SELECT stage, count(*) FROM (
          SELECT stage, row_number() OVER (PARTITION BY stage ORDER BY ut) rn
          FROM scored WHERE stage <> 'included') WHERE rn <= 10 GROUP BY 1 ORDER BY 1
    """).fetchall()
    check("Q7", "淘汰留证可分层抽样（每 stage 抽 10）", len(sample) >= 4,
          f"stage 分布 {dict(strat)} · 可抽层 {dict(sample)}；误杀率需 AI/人工判读后填")

    # ---- Q8 环境
    try:
        import duckdb as d
        import openpyxl as o
        ok8 = d.__version__ == "2.0.1" and o.__version__ == "3.1.5"
        detail8 = f"duckdb {d.__version__} · openpyxl {o.__version__}"
    except Exception as e:  # noqa: BLE001
        ok8, detail8 = False, f"import 失败 {e}"
    check("Q8", "依赖版本与 requirements.txt 一致", ok8, detail8)

    # ---- Q9 xlsx 回读
    xlsx = out / "top30.xlsx"
    wb = load_workbook(xlsx)
    want = ["00_说明", "01_Top30", "02_已打分全池", "03_淘汰留证", "04_统计", "05_金标准"]
    ws = wb["01_Top30"]
    links = sum(1 for row in ws.iter_rows(min_row=2, min_col=8, max_col=8) if row[0].hyperlink)
    check("Q9", "xlsx 六 sheet + Top30 31 行 + 30 超链接",
          wb.sheetnames == want and ws.max_row == 31 and links == 30,
          f"sheets {wb.sheetnames} · rows {ws.max_row} · hyperlink {links}")

    # ---- Q10 SQL / Python 交叉校验
    sample_rows = con.execute("""
        SELECT ut, ti_dummy FROM (SELECT ut, 1 AS ti_dummy FROM scored USING SAMPLE 200 ROWS (reservoir, 42))
    """).fetchall() if False else con.execute("""
        SELECT ut FROM scored ORDER BY hash(ut) LIMIT 200
    """).fetchall()
    uts = [r[0] for r in sample_rows]
    db = con.execute(f"""
        SELECT ut, stage, score_total, cat_key FROM scored WHERE ut IN ({','.join("'" + u + "'" for u in uts)})
    """).fetchall()
    papers = {r["ut"]: r for r in csv.DictReader(open(out / "papers_all.csv", encoding="utf-8-sig"))}
    mism = []
    for ut, stage, sc, ck in db:
        p = papers.get(ut)
        if not p:
            mism.append((ut, "缺记录")); continue
        ti, ab = R.normalize(p["title"]), R.normalize(p["abstract"])
        if not re.search(terms["rules"]["no_methanol"]["patterns"]["methanol"], ti + " " + ab):
            s = "excluded:no_methanol"
        else:
            m = R.rule_hits(terms, "mode", ti, ab); h = R.rule_hits(terms, "hard", ti, ab)
            if m and m[0] not in terms["scope"]["modes"]:
                s = "excluded:mode:" + m[0]
            elif h:
                s = "excluded:hard:" + h[0]
            elif not R.rule_hits(terms, "topic2", ti, ab):
                s = "excluded:topic2"
            elif not R.rule_hits(terms, "intent", ti, ab):
                s = "excluded:intent"
            else:
                s = "included"
        py_score, _, py_cat = R.score(terms, ti, ab, int(p["year"]) if p["year"].isdigit() else 0)
        if s != stage or ck != py_cat or abs(py_score - sc) > 1e-9:
            mism.append((ut, f"sql={s}/{sc}/{ck} py={s if s==stage else s}/{py_score}/{py_cat}"))
    check("Q10", "SQL 与 Python 参考实现一致（200 条抽样）", not mism,
          f"抽样 200 条，不一致 {len(mism)} 条" + (f"：{mism[:3]}" if mism else ""))

    # ---- R15 催化剂回归
    reg = []
    for case in terms["catalyst"]["regression"]:
        _, l1, _ = R.classify(terms, R.normalize(case["text"]), "")
        reg.append((case["text"], case["level1"], l1))
    bad = [r for r in reg if r[1] != r[2]]
    check("R15", "催化剂 9 条回归用例", not bad, f"{len(reg)-len(bad)}/{len(reg)} 通过" + (f" 失败 {bad}" if bad else ""))

    # ---- 误杀受害者回归
    dm = con.execute("""
        SELECT count(*) FROM scored WHERE ti LIKE '%direct methanol%' AND ti NOT LIKE '%fuel%'
    """).fetchone()[0]
    dm_killed = con.execute("""
        SELECT count(*) FROM scored WHERE ti LIKE '%direct methanol%' AND ti NOT LIKE '%fuel%'
          AND stage LIKE 'excluded:hard%'
    """).fetchone()[0]
    eng = con.execute("SELECT count(*) FROM scored WHERE ti LIKE '%engineer%'").fetchone()[0]
    eng_killed = con.execute("SELECT count(*) FROM scored WHERE ti LIKE '%engineer%' AND stage='excluded:hard:combustion'").fetchone()[0]
    check("R13/R14", "direct methanol / engineer* 不再被误杀", dm_killed == 0 and eng_killed == 0,
          f"direct methanol {dm} 条（被杀 {dm_killed}）· engineer* {eng} 条（被杀 {eng_killed}）")

    # ---- R20 mode 泄漏可观测
    leak = con.execute("SELECT count(*) FROM scored WHERE stage='included' AND mode_in_abstract=1").fetchone()[0]
    bl = con.execute("SELECT count(*) FROM scored WHERE mode_borderline=1").fetchone()[0]
    check("R20b", "mode 淘汰中的过程/系统分析类可观测", bl == stats.get("mode_borderline_excluded"),
          f"borderline {bl} 条（如 TEA/工艺设计，建议人工扫一眼）")

    check("R20", "mode 摘要泄漏可观测（stats + 标志列）", leak == stats["mode_in_abstract_pool_4125"] and leak > 0,
          f"池内泄漏 {leak} 条 · 分模式 {stats['mode_in_abstract_by_mode_pool']}")

    print(f"{'ID':10s}{'结果':8s}判据")
    print("-" * 100)
    for qid, name, status, detail in results:
        print(f"{qid:10s}{status:8s}{name}\n          └ {detail}")
    fails = [r for r in results if r[2] == "FAIL"]
    print("-" * 100)
    print(f"PASS {sum(1 for r in results if r[2]=='PASS')} · PENDING {sum(1 for r in results if r[2]=='PENDING')} · FAIL {len(fails)}")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
