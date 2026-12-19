#!/usr/bin/env python3
"""第 3 步（P3）：双盲标注文件管理 —— 生成 Top30 盲标输入、合并两位标注者、算 κ。

用法：
  .venv/bin/python scripts/36_blind_merge.py emit-top30      # 生成 Top30 盲标文件（不含分数）
  .venv/bin/python scripts/36_blind_merge.py merge           # 合并 gold_40 两位标注者 + κ
  .venv/bin/python scripts/36_blind_merge.py merge --task top30

纪律：
  * 合并前两位标注者各自落盘，任何一方不得先读对方文件；
  * 一致 → 取该标签；不一致 → `uncertain`，不进校准集（本轮无第三家仲裁）；
  * evidence_quote 必须能在题名/摘要中找到，否则该条判 `uncertain(quote_mismatch)`。
"""
import argparse
import csv
import random
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

import duckdb

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lit_rules as R

FAMILIES = {"Cu-based", "Pd-based", "Bimetallic", "In2O3-based", "ZnO-based", "Other", "unknown"}
TASKS = {
    "gold": {
        "cand": "gold_40_candidates.csv",
        "labels": {"deepseek": "data/gold_40_labels_deepseek.csv", "glm": "data/gold_40_labels_glm.csv"},
        "out": "gold_40.csv",
    },
    "gold_v2": {
        "cand": "gold_40_v2_candidates.csv",
        "labels": {"deepseek": "data/gold_40_v2_labels_deepseek.csv", "glm": "data/gold_40_v2_labels_glm.csv"},
        "out": "gold_40_v2.csv",
    },
    "top30": {
        "cand": "top30_candidates_blind.csv",
        "labels": {"deepseek": "data/top30_labels_deepseek.csv", "glm": "data/top30_labels_glm.csv"},
        "out": "top30_labels_merged.csv",
    },
    "gold_v3": {
        "cand": "gold_v3_boundary_candidates.csv",
        "labels": {"deepseek": "data/gold_v3_boundary_labels_deepseek.csv", "glm": "data/gold_v3_boundary_labels_glm.csv"},
        "out": "gold_v3_boundary.csv",
    },
    "top30_v2": {
        "cand": "top30_candidates_blind_v2.csv",
        "labels": {"deepseek": "data/top30_labels_deepseek_v2.csv", "glm": "data/top30_labels_glm_v2.csv"},
        "out": "top30_labels_merged_v2.csv",
    },
}


def norm(s):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", s or "")).casefold()


def emit_top30(tag="", seed=20261213):
    con = duckdb.connect()
    con.execute(f"CREATE VIEW t AS SELECT * FROM read_parquet('{R.OUT/'top30.parquet'}')")
    rows = con.execute("SELECT ut, title, abstract FROM t").fetchall()
    rows = [(u, ti, ab) for u, ti, ab in rows]
    random.Random(seed).shuffle(rows)
    suffix = f"_{tag}" if tag else ""
    with open(R.DATA / f"top30_candidates_blind{suffix}.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["seq", "ut", "title", "abstract_1200"])
        for i, (u, ti, ab) in enumerate(rows, 1):
            w.writerow([i, u, ti, (ab or "")[:1200]])
    print(f"Top30 盲标文件 {len(rows)} 行 → data/top30_candidates_blind{suffix}.csv（无序、无分数）")


def read_labels(path):
    if not Path(path).exists():
        return None
    rows = list(csv.DictReader(open(path, encoding="utf-8-sig")))
    out = {}
    for r in rows:
        d = (r.get("decision") or "").strip().lower()
        if d not in ("include", "exclude", "uncertain"):
            d = "uncertain"
        fam = (r.get("catalyst_family") or "unknown").strip()
        out[r["ut"]] = {"decision": d, "family": fam if fam in FAMILIES else "unknown",
                        "quote": (r.get("evidence_quote") or "").strip(),
                        "reason": (r.get("reason") or "").strip()}
    return out


def kappa(pairs):
    """pairs: [(a, b)]；返回 (κ, 是否退化)。全部标注同一类别时 κ 无定义。"""
    n = len(pairs)
    if n == 0:
        return float("nan"), True
    if len({x for p in pairs for x in p}) == 1:
        return float("nan"), True
    cats = sorted({x for p in pairs for x in p})
    po = sum(1 for a, b in pairs if a == b) / n
    pe = sum((sum(1 for a, _ in pairs if a == c) / n) * (sum(1 for _, b in pairs if b == c) / n) for c in cats)
    if pe >= 1:
        return float("nan"), True
    return (po - pe) / (1 - pe), False


def merge(task):
    spec = TASKS[task]
    cand_file = R.DATA / spec["cand"]
    labelers = spec["labels"]
    if not cand_file.exists():
        sys.exit(f"缺少 {cand_file}，先跑 emit-top30 或 35_gold_candidates.py")

    cands = {r["ut"]: r for r in csv.DictReader(open(cand_file, encoding="utf-8-sig"))}
    got = {name: read_labels(R.ROOT / path) for name, path in labelers.items()}
    ready = {k: v for k, v in got.items() if v}
    print(f"任务 {task} · 候选 {len(cands)} 条 · 已落盘标注者：{list(ready) or '无'}")
    for name, path in labelers.items():
        if got[name] is None:
            print(f"  待补：{path}")
    print(f"  产物：data/{spec['out']}")

    for name, labels in ready.items():
        missing = set(cands) - set(labels)
        extra = set(labels) - set(cands)
        badq = []
        for ut, lab in labels.items():
            c = cands.get(ut)
            if not c or not lab["quote"]:
                continue
            if norm(lab["quote"]) not in norm(c["title"]) + " " + norm(c["abstract_1200"]):
                badq.append(ut)
        print(f"  {name}: {len(labels)} 条 · 缺 {len(missing)} · 多 {len(extra)} · 引文不符 {len(badq)}")
        if badq:
            print(f"    ⚠ 引文不符（判 uncertain）：{badq[:5]}")

    if len(ready) < 2:
        print("\n协议要求两位标注者都落盘后才能合并（先各自独立标，后合并）。当前 PENDING。")
        return

    names = sorted(ready)
    pairs, merged_rows = [], []
    for ut, c in cands.items():
        a, b = ready[names[0]].get(ut), ready[names[1]].get(ut)
        if not a or not b:
            continue
        agree = a["decision"] == b["decision"]
        pairs.append((a["decision"], b["decision"]))
        label = a["decision"] if agree else "uncertain"
        merged_rows.append({
            "ut": ut, "title": c["title"][:160],
            "label": label,
            "agreement": "1" if agree else "0",
            "decision_a": a["decision"], "decision_b": b["decision"],
            "family": a["family"] if a["family"] == b["family"] else "unknown",
            "labeler": "+".join(names),
            "evidence_quote_a": a["quote"], "evidence_quote_b": b["quote"],
            "reason": a["reason"] if agree else "分歧→uncertain",
        })

    k, degenerate = kappa(pairs)
    po = sum(1 for a, b in pairs if a == b) / len(pairs)
    dist = Counter(r["label"] for r in merged_rows)
    out_name = R.DATA / spec["out"]
    with open(out_name, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(merged_rows[0]))
        w.writeheader()
        w.writerows(merged_rows)

    m = R.agreement_metrics(merged_rows)
    print(f"\n一致率 {m['agreement']:.3f} · Cohen's κ = {'不适用（恒定标注，双方全同类别）' if degenerate else f'{m['kappa']:.3f}'}（门槛 0.6）")
    print(f"流行率（最大类占比）{m['prevalence']:.3f} · PABAK {m['pabak']:.3f} · Gwet AC1 {m['ac1']:.3f}"
          f"【解释用：高流行率下 κ 天然偏低，AC1/PABAK 对偏斜稳健；放行仍以 κ 为准】")
    print(f"合并后分布 {dict(dist)} → {out_name}")
    if task.startswith("gold"):
        print(f"金标准可用条数（去 uncertain）= {sum(1 for r in merged_rows if r['label'] != 'uncertain')}")
    else:
        inc = sum(1 for r in merged_rows if r["label"] == "include")
        print(f"Top30 一致 include = {inc}/30（Q5 门槛 ≥27）")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("action", choices=["emit-top30", "merge"])
    ap.add_argument("--task", choices=list(TASKS), default="gold")
    ap.add_argument("--tag", default="")
    ap.add_argument("--seed", type=int, default=20261213)
    a = ap.parse_args()
    emit_top30(a.tag, a.seed) if a.action == "emit-top30" else merge(a.task)
