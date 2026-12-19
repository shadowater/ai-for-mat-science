#!/usr/bin/env python3
"""第 2 步：papers_all.csv → papers.parquet（含归一化列），并做守卫断言。

归一化（NFKC、连字符、下标、不间断空格、空白折叠、casefold）在 Python 侧完成，
因为 DuckDB 没有 NFKC；SQL 只在归一化列上做匹配，保证口径可复现。
"""
import argparse
import csv
import sys
from pathlib import Path

import duckdb

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lit_rules as R


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=str(R.OUT / "papers_all.csv"))
    ap.add_argument("--out", default=str(R.OUT / "papers.parquet"))
    args = ap.parse_args()

    rows = list(csv.DictReader(open(args.csv, encoding="utf-8-sig")))
    con = duckdb.connect()
    con.execute("CREATE TABLE papers AS SELECT * FROM read_csv_auto(?, all_varchar=true)", [args.csv])

    norm = [(r["ut"], R.normalize(r["title"]), R.normalize(r["abstract"])) for r in rows]
    con.execute("CREATE TABLE norm (ut VARCHAR, title_norm VARCHAR, abstract_norm VARCHAR)")
    con.executemany("INSERT INTO norm VALUES (?, ?, ?)", norm)
    con.execute("ALTER TABLE papers ADD COLUMN title_norm VARCHAR")
    con.execute("ALTER TABLE papers ADD COLUMN abstract_norm VARCHAR")
    con.execute("UPDATE papers SET title_norm = norm.title_norm, abstract_norm = norm.abstract_norm FROM norm WHERE papers.ut = norm.ut")

    total = con.execute("SELECT count(*) FROM papers").fetchone()[0]
    uniq = con.execute("SELECT count(DISTINCT ut) FROM papers").fetchone()[0]
    n_blocks, header_lines = R.parse_ciw(R.SRC_DIR)
    if args.csv.endswith("papers_all.csv"):
        assert total == uniq == len(n_blocks) == 10078, f"守卫失败: rows={total} uniq={uniq} blocks={len(n_blocks)}"
        print(f"块数 {len(n_blocks)} == 唯一 UT {uniq} == 输出行 {total} ✅（文件头 {header_lines} 行已排除）")
    else:
        assert total == uniq
        print(f"样例模式：{total} 行")

    con.execute(f"COPY papers TO '{args.out}' (FORMAT parquet)")
    print(f"→ {args.out}")
    touched = sum(1 for r in rows if R.normalization_touched(r["title"]) or R.normalization_touched(r["abstract"]))
    print(f"归一化命中（原文含 en-dash/下标/不间断空格）: {touched} 条（0 表示本例是防御性措施）")


if __name__ == "__main__":
    main()
