#!/usr/bin/env python3
"""第 4 步：导出 Top30 下载清单（xlsx 六 sheet + md + csv）与哈希用 CSV。

产物：
  out/top30.xlsx            00_说明 / 01_Top30 / 02_已打分全池 / 03_淘汰留证 / 04_统计 / 05_金标准
  out/top30.md              直接贴进教案/周报的清单
  out/top30.csv             机器读
  out/scored_for_hash.csv   固定排序 + 定点小数，供 Q3 复算哈希
"""
import argparse
import csv
import hashlib
import json
import sys
from pathlib import Path

import duckdb
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lit_rules as R

HEADER_FILL = PatternFill("solid", fgColor="1F3864")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=10)


def why(row):
    bits = []
    if row["path_score"] >= 25:
        bits.append("题名点明 CO2 加氢")
    elif row["path_score"] >= 18:
        bits.append("题名点明 CO 加氢")
    elif row["path_score"] > 0:
        bits.append("摘要含 CO2/CO 加氢")
    if row["feed_score"]:
        bits.append("合成气路线")
    if row["intent_score"] >= 20:
        bits.append("题名即甲醇合成/制备")
    if row["catalyst_level1"] != "unlabeled":
        bits.append(f"催化剂 {row['catalyst_level2'] or row['catalyst_level1']}")
    if row["review_score"]:
        bits.append("综述")
    if row["recency_score"]:
        bits.append(f"{row['year']} 年")
    if row["softneg_score"]:
        bits.append("含软负向词（降权）")
    return "；".join(bits)


def style_sheet(ws, widths, freeze="A2"):
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    for cell in ws[1]:
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(vertical="center", wrap_text=True)
    ws.freeze_panes = freeze
    ws.auto_filter.ref = ws.dimensions
    ws.row_dimensions[1].height = 26
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(vertical="top", wrap_text=False)


def add_hyperlinks(ws, col, col_letter):
    for row in range(2, ws.max_row + 1):
        cell = ws.cell(row=row, column=col)
        if cell.value:
            cell.hyperlink = f"https://doi.org/{cell.value}"
            cell.font = Font(color="0563C1", underline="single")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--outdir", default=str(R.OUT))
    args = ap.parse_args()
    out = Path(args.outdir)

    con = duckdb.connect()
    con.execute(f"CREATE VIEW scored AS SELECT * FROM read_parquet('{out/'scored.parquet'}')")
    con.execute(f"CREATE VIEW top30 AS SELECT * FROM read_parquet('{out/'top30.parquet'}')")
    con.execute(f"CREATE VIEW pure AS SELECT * FROM read_parquet('{out/'top30_pure_score.parquet'}')")
    stats = json.loads((out / "stats.json").read_text(encoding="utf-8"))

    cols = ("ut, doi, title, authors_first, journal, year, doc_type, catalyst_level1, catalyst_level2, "
            "score_total, path_score, feed_score, intent_score, catalyst_title_score, catalyst_bonus, "
            "perf_score, relevance_score, review_score, recency_score, softneg_score, abstract, confidence")
    rows = [dict(zip(cols.replace(" ", "").split(","), r)) for r in con.execute(
        f"SELECT {cols} FROM top30 ORDER BY score_total DESC, year DESC, ut").fetchall()]

    for i, r in enumerate(rows, 1):
        r["rank"] = i
        r["why"] = why(r)

    # ---- 01_Top30.csv / md
    with open(out / "top30.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["rank", "score", "催化剂大类", "催化剂细分", "year", "journal", "title", "doi", "入选理由", "ut"])
        for r in rows:
            w.writerow([r["rank"], r["score_total"], r["catalyst_level1"], r["catalyst_level2"],
                        r["year"], r["journal"], r["title"], r["doi"], r["why"], r["ut"]])

    md = ["# Top30 待下载清单（CO2/CO 加氢制甲醇）", "",
          f"生成时间：{__import__('datetime').datetime.now():%Y-%m-%d %H:%M} · 规则版本：{stats['terms_version']} · "
          f"候选池：{stats['pool']} 条（全量 {stats['n_records']}）", "",
          "排序 = 加权得分 + 催化剂类目配额（保证覆盖图 1 各类目）+ 综述保底 2 篇。",
          "纯分数排序对照见 `top30_pure_score.parquet`（会集中到 Cu/ZnO）。", "",
          "| # | 得分 | 催化剂 | 年 | 期刊 | 标题 | DOI |", "|---:|---:|---|---:|---|---|---|"]
    for r in rows:
        fam = r["catalyst_level2"] or r["catalyst_level1"]
        md.append(f"| {r['rank']} | {r['score_total']:.0f} | {fam} | {r['year']} | {r['journal'][:34]} | "
                  f"{r['title'][:96]} | [{r['doi'] or '-'}](https://doi.org/{r['doi']}) |" if r["doi"] else
                  f"| {r['rank']} | {r['score_total']:.0f} | {fam} | {r['year']} | {r['journal'][:34]} | {r['title'][:96]} | 无 |")
    (out / "top30.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    # ---- xlsx
    wb = Workbook()

    ws = wb.active
    ws.title = "00_说明"
    guide = [
        ("本文件是什么", "CO2/CO 加氢制甲醇文献的 AI 辅助筛选结果：从 10 078 条 WoS 导出记录中筛出候选池，再排序取 30 篇建议下载。"),
        ("生成时间", f"{__import__('datetime').datetime.now():%Y-%m-%d %H:%M}"),
        ("规则版本", stats["terms_version"]),
        ("记录总数", stats["n_records"]),
        ("候选池（included）", stats["pool"]),
        ("Top30 标签覆盖", stats["top30_label_coverage"]),
        ("池内催化剂覆盖率", f"{stats['pool_labeled_ratio']*100:.1f}%（其余 unlabeled，多为 TEA/过程模拟/机理综述，不强行贴标签）"),
        ("已知局限 1", "本导出未勾选 Times Cited，被引次数全为 0，故未按影响力排序。"),
        ("已知局限 2", "无作者关键词字段（DE/ID），打分只用题名+摘要+期刊+年份。"),
        ("已知局限 3", "模式判定只查题名；池内 417 条摘要提到电/光/等离子体（多为背景比较），已用 mode_in_abstract 标出，见 04_统计。"),
        ("已知局限 4", "196 条无摘要记录走 uncertain，不进 Top30，需人工看题名。"),
        ("怎么复核", "01 页每篇都有分项得分与入选理由；03 页是被淘汰的全部记录及原因，可抽查误杀。"),
        ("怎么复算", "scripts/10→20→30→40 + 50_check.py；同一 terms.json 重跑应得到同一个 scored_for_hash.csv 哈希。"),
        ("金标准两轮", "v1 = P3-INC-1 披露态，仅作过程证据（含 provenance 标记）；v2 = 干净主证据（40 条，κ=0.469 → 已触发判据修订）；v2 Top30 = 同批重标（重测语义，非同批独立抽样）。"),
    ]
    ws.append(["项目", "说明"])
    for k, v in guide:
        ws.append([k, v])
    style_sheet(ws, [24, 120])

    ws = wb.create_sheet("01_Top30")
    ws.append(["排名", "得分", "催化剂大类", "催化剂细分", "年份", "期刊", "标题", "DOI", "入选理由", "UT"])
    for r in rows:
        ws.append([r["rank"], r["score_total"], r["catalyst_level1"], r["catalyst_level2"], r["year"],
                   r["journal"], r["title"], r["doi"], r["why"], r["ut"]])
    style_sheet(ws, [6, 7, 16, 18, 7, 30, 70, 30, 46, 22])
    add_hyperlinks(ws, 8, "H")

    ws = wb.create_sheet("02_已打分全池")
    ws.append(["UT", "得分", "催化剂大类", "催化剂细分", "年", "期刊", "标题", "DOI", "路径分", "合成气", "意图分",
               "性能分", "综述分", "时效分", "软负", "mode泄漏"])
    pool = con.execute(f"""
        SELECT ut, score_total, catalyst_level1, catalyst_level2, year, journal, title, doi,
               path_score, feed_score, intent_score, perf_score, review_score, recency_score,
               softneg_score, mode_in_abstract
        FROM scored WHERE stage='included'
        ORDER BY score_total DESC, year DESC, ut""").fetchall()
    for p in pool:
        ws.append(list(p))
    style_sheet(ws, [22, 7, 16, 18, 6, 28, 62, 28, 7, 7, 7, 7, 7, 7, 6, 8])

    ws = wb.create_sheet("03_淘汰留证")
    ws.append(["UT", "淘汰阶段", "过程/系统分析?（1=建议人工看一眼）", "年", "期刊", "标题", "DOI"])
    for p in con.execute("""
        SELECT ut, stage, mode_borderline, year, journal, title, doi FROM scored WHERE stage <> 'included'
        ORDER BY mode_borderline DESC, stage, year DESC""").fetchall():
        ws.append(list(p))
    style_sheet(ws, [22, 28, 12, 6, 28, 70, 28])

    ws = wb.create_sheet("04_统计")
    ws.append(["项目", "数值"])
    ws.append(["记录总数", stats["n_records"]])
    for s, c in sorted(stats["stages"].items(), key=lambda kv: -kv[1]):
        ws.append([f"漏斗 · {s}", c])
    ws.append(["漏斗合计", stats["sum_stages"]])
    ws.append(["池内催化剂覆盖率", f"{stats['pool_labeled_ratio']*100:.1f}%"])
    ws.append(["池内 unlabeled（条数）", stats["pool_unlabeled_1634"]])
    ws.append(["摘要提到模式词（全量 10 078 条）", stats["mode_in_abstract_all"]])
    ws.append(["其中落在候选池 4 125 条内", stats["mode_in_abstract_pool_4125"]])
    ws.append(["mode 淘汰但属过程/系统分析（建议人工复核）", stats.get("mode_borderline_excluded", 0)])
    for k, v in stats["mode_in_abstract_by_mode_pool"].items():
        ws.append([f"  ↳ 摘要提到 {k}", v])
    ws.append(["配额 Top30 分布", json.dumps(stats["quota_mix"], ensure_ascii=False)])
    ws.append(["纯排序 Top30 分布", json.dumps(stats["pure_score_mix"], ensure_ascii=False)])
    ws.append(["Top30 综述篇数", stats["review_in_top30"]])
    style_sheet(ws, [38, 60])

    ws = wb.create_sheet("05_金标准")
    ws.append(["轮次", "UT", "双盲合并标签", "一致?", "标注A", "标注B", "催化剂", "说明"])
    blocks = [
        ("v2 干净主证据（40 条）", R.DATA / "gold_40_v2.csv",
         "κ<0.6 已触发判据修订；Q6 保留 FAIL 作为历史"),
        ("v3 边界加密复测（24 条）", R.DATA / "gold_v3_boundary.csv",
         "p2 修订后复测；双方均懂 p2，属知情者一致上限值，n 小 CI 宽"),
        ("v1 披露态（仅过程证据）", R.DATA / "gold_40.csv",
         "P3-INC-1：禁止作放行依据"),
    ]
    stats_gold = json.loads((out / "stats.json").read_text(encoding="utf-8")).get("gold", {})
    for title_line, path, note in blocks:
        ws.append([title_line, "", "", "", "", "", "", note])
        if path.exists():
            for g in csv.DictReader(open(path, encoding="utf-8-sig")):
                ws.append(["", g.get("ut", ""), g.get("label", ""), g.get("agreement", ""),
                           g.get("decision_a", ""), g.get("decision_b", ""),
                           g.get("family", g.get("catalyst_family", "")), ""])
    ws.append([])
    ws.append(["指标（κ 为放行口径，PABAK/AC1 仅解释）", "n", "一致率", "κ", "流行率", "PABAK", "AC1", "备注"])
    for key, label in (("v1_disclosed", "v1 披露态"), ("v2_main", "v2 干净主证据"), ("v3_boundary", "v3 边界复测")):
        m = stats_gold.get(key)
        if m:
            ws.append([label, m["n"], m["agreement"], m["kappa"], m["prevalence"], m["pabak"], m["ac1"], m["note"]])
    style_sheet(ws, [26, 22, 16, 8, 12, 12, 18, 56])

    wb.save(out / "top30.xlsx")

    # ---- 哈希用 CSV（固定排序 + 定点小数）
    with open(out / "scored_for_hash.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["ut", "stage", "score_total", "cat_key", "review_score", "year"])
        for u, st, sc, ck, rv, yr in con.execute("""
            SELECT ut, stage, printf('%.1f', score_total), cat_key, review_score, year
            FROM scored ORDER BY ut""").fetchall():
            w.writerow([u, st, sc, ck, rv, yr])
    digest = hashlib.sha256((out / "scored_for_hash.csv").read_bytes()).hexdigest()
    (out / "scored_for_hash.sha256").write_text(digest + "  scored_for_hash.csv\n", encoding="utf-8")

    print(f"Top30 标签覆盖 {stats['top30_label_coverage']} · 综述 {stats['review_in_top30']}")
    print(f"→ out/top30.xlsx · top30.md · top30.csv · scored_for_hash.csv")
    print(f"sha256(scored_for_hash.csv) = {digest}")


if __name__ == "__main__":
    main()
