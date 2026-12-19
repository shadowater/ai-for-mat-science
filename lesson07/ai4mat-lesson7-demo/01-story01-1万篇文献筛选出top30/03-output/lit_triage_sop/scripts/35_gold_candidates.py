#!/usr/bin/env python3
"""第 3 步（P3）：生成 40 篇双盲标注候选（只含题名+摘要，无分数无标签）。

分层：Top30 邻域 15 / 中分段 15 / 边界带 10（无摘要 + 紧邻淘汰线）。
本脚本同时写一份**抽样键**（含层别与分数）到 data/gold_40_sampling_key.csv，
供事后核对分层是否落实；标注者只允许看 gold_40_candidates.csv。
"""
import argparse
import csv
import random
import sys
from pathlib import Path

import duckdb

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lit_rules as R


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=20261213)
    ap.add_argument("--tag", default="", help="v2 等批次标记，决定输出文件名")
    ap.add_argument("--exclude", default="", help="已用过的 candidates csv，排除其 UT")
    args = ap.parse_args()
    used = set()
    if args.exclude and Path(args.exclude).exists():
        used = {r["ut"] for r in csv.DictReader(open(args.exclude, encoding="utf-8-sig"))}
        print(f"排除已用 UT {len(used)} 条")
    suffix = f"_{args.tag}" if args.tag else ""
    con = duckdb.connect()
    con.execute(f"CREATE VIEW scored AS SELECT * FROM read_parquet('{R.OUT/'scored.parquet'}')")
    con.execute(f"CREATE VIEW top30 AS SELECT * FROM read_parquet('{R.OUT/'top30.parquet'}')")

    top = con.execute("SELECT ut, title, abstract, score_total FROM scored WHERE ut IN (SELECT ut FROM top30)").fetchall()
    mid = con.execute("""
        SELECT ut, title, abstract, score_total FROM scored
        WHERE stage='included' AND ut NOT IN (SELECT ut FROM top30)
        ORDER BY score_total DESC LIMIT 600 OFFSET 120
    """).fetchall()
    boundary = con.execute("""
        SELECT ut, title, abstract, score_total FROM scored
        WHERE stage='included' AND confidence='uncertain'
    """).fetchall()
    near_line = con.execute("""
        SELECT ut, title, abstract, score_total FROM scored
        WHERE stage='excluded:intent' AND abstract IS NOT NULL AND length(abstract) > 300
        ORDER BY hash(ut) LIMIT 200
    """).fetchall()

    rng = random.Random(args.seed)
    top = [x for x in top if x[0] not in used]
    mid = [x for x in mid if x[0] not in used]
    boundary = [x for x in boundary if x[0] not in used]
    near_line = [x for x in near_line if x[0] not in used]
    picks = []
    picks += [(u, t, a, s, "top30_neighborhood") for u, t, a, s in rng.sample(top, min(15, len(top)))]
    picks += [(u, t, a, s, "mid_band") for u, t, a, s in rng.sample(mid, min(15, len(mid)))]
    b1 = rng.sample(boundary, min(5, len(boundary)))
    b2 = rng.sample(near_line, min(5, len(near_line)))
    picks += [(u, t, a, s, "boundary_no_abstract") for u, t, a, s in b1]
    picks += [(u, t, a, s, "boundary_near_cut") for u, t, a, s in b2]

    rng.shuffle(picks)
    assert len({p[0] for p in picks}) == len(picks), "抽样出现重复 UT"

    with open(R.DATA / f"gold_40{suffix}_candidates.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["seq", "ut", "title", "abstract_1200"])
        for i, (ut, title, abstract, _, _) in enumerate(picks, 1):
            w.writerow([i, ut, title, (abstract or "")[:1200]])

    with open(R.DATA / f"gold_40{suffix}_sampling_key.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["seq", "ut", "stratum", "score_total"])
        for i, (ut, _, _, score, stratum) in enumerate(picks, 1):
            w.writerow([i, ut, stratum, score])

    strata = {}
    for p in picks:
        strata[p[4]] = strata.get(p[4], 0) + 1
    print(f"盲标候选 {len(picks)} 条 → data/gold_40{suffix}_candidates.csv")
    print(f"分层：{strata}")
    print(f"标注键（不可给标注者）→ data/gold_40{suffix}_sampling_key.csv")


if __name__ == "__main__":
    main()
