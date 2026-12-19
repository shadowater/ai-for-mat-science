#!/usr/bin/env python3
"""P3-v3：κ 不达标后的「判据修订 + 边界加密」复测集（24 条，三族各 8）。

判据修订（prompt p2）对应三类边界：
  S1 非热催化（光/电/等离子）——主题即非热催化 → exclude
  S2 甲醇生产链的工艺环节（RWGS / CAMERE / DME 串联） → include
  S3 甲醇选择性/产率为核心量之一（多产物调控） → include

输出：data/gold_v3_boundary_candidates.csv（盲标，无分数无标签）
      data/gold_v3_sampling_key.csv（层别，标注完成前不得阅读）
"""
import argparse
import csv
import random
import sys
from pathlib import Path

import duckdb

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lit_rules as R


def used_uts():
    used = set()
    for name in ("gold_40_candidates.csv", "gold_40_v2_candidates.csv"):
        p = R.DATA / name
        if p.exists():
            used |= {r["ut"] for r in csv.DictReader(open(p, encoding="utf-8-sig"))}
    return used


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=311)
    ap.add_argument("--per-stratum", type=int, default=8)
    args = ap.parse_args()
    used = used_uts()
    con = duckdb.connect()
    con.execute(f"CREATE VIEW s AS SELECT * FROM read_parquet('{R.OUT/'scored.parquet'}')")

    q = {
        "S1_nonthermal": r"""
            SELECT ut, title, abstract FROM s
            WHERE stage LIKE 'excluded:mode:%' AND abstract IS NOT NULL AND length(abstract) > 300
              AND regexp_matches(title_norm, $$methanol$$)
        """,
        "S2_process_chain": r"""
            SELECT ut, title, abstract FROM s
            WHERE stage IN ('included','excluded:intent','excluded:topic2')
              AND regexp_matches(title_norm, $$reverse water|rws|rwgs|camere|dimethyl ether|\bdme\b|dehydration|tandem|methanol-to-|intermediate$$)
              AND regexp_matches(title_norm||' '||abstract_norm, $$methanol$$)
        """,
        "S3_selectivity_centric": r"""
            SELECT ut, title, abstract FROM s
            WHERE stage='included' AND regexp_matches(title_norm, $$selectivity|product distribution|product control|pressure-controlled|tuning$$
            ) AND NOT regexp_matches(title_norm, $$methanol synthesis|to methanol$$)
        """,
    }

    rng = random.Random(args.seed)
    picks = []
    for name, sql in q.items():
        rows = [r for r in con.execute(sql).fetchall() if r[0] not in used]
        take = min(args.per_stratum, len(rows))
        for ut, ti, ab in rng.sample(rows, take):
            picks.append((ut, ti, ab, name))
        print(f"{name}: 可用 {len(rows)} · 抽 {take}")
    rng.shuffle(picks)
    assert len({p[0] for p in picks}) == len(picks)

    with open(R.DATA / "gold_v3_boundary_candidates.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["seq", "ut", "title", "abstract_1200"])
        for i, (ut, ti, ab, _) in enumerate(picks, 1):
            w.writerow([i, ut, ti, (ab or "")[:1200]])

    with open(R.DATA / "gold_v3_sampling_key.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["seq", "ut", "stratum"])
        for i, (ut, _, _, st) in enumerate(picks, 1):
            w.writerow([i, ut, st])

    print(f"\n边界复测集 {len(picks)} 条 → data/gold_v3_boundary_candidates.csv")


if __name__ == "__main__":
    main()
