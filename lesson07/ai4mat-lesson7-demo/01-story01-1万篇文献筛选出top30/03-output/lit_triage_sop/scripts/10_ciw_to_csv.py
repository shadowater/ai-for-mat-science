#!/usr/bin/env python3
"""第 1 步：把 Web of Science 导出的 .ciw 纯文本转成一维表 papers_all.csv。

用法：
    python3 scripts/10_ciw_to_csv.py --src ..            # 读上级目录的 11 个 ciw
    python3 scripts/10_ciw_to_csv.py --src data/sample_input --out out/papers_sample.csv

规则：
  * 记录以 PT 行开始、单独一行 ER 结束；3 空格开头的行是上一字段的续行。
  * 主键 UT；UT 去重是**防御性措施**（本数据集真实重复为 0，见 README 事实勘验）。
  * 缺失字段一律留空字符串，禁止写 0 或 N/A。
"""
import argparse
import csv
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lit_rules as R


def build_row(rec, row_no, terms):
    authors = [a.strip() for a in (rec.get("AU", "") or "").split(";") if a.strip()]
    pages = ""
    if rec.get("BP") and rec.get("EP"):
        pages = f"{rec['BP']}-{rec['EP']}"
    elif rec.get("BP"):
        pages = rec["BP"]
    title = (rec.get("TI", "") or "").strip()
    abstract = (rec.get("AB", "") or "").strip()
    ti_n, ab_n = R.normalize(title), R.normalize(abstract)

    mode = "thermal"
    for key in ("electro", "photo", "plasma", "bio"):
        if re.search(terms["rules"]["mode"]["patterns"][key], ti_n):
            mode = key
            break

    feedstock = ""
    for label, pat in (("CO2", r"co2|carbon dioxide"), ("CO", r"\bco\b"),
                       ("syngas", r"syngas|syn-?gas|synthesis gas|water[- ]gas")):
        if re.search(pat, ti_n) or re.search(pat, ab_n):
            feedstock = label
            break

    return {
        "ut": (rec.get("UT", "") or "").strip(),
        "doi": (rec.get("DI", "") or "").strip(),
        "title": title,
        "authors_first": authors[0] if authors else "",
        "authors_count": str(len(authors)) if authors else "",
        "journal": (rec.get("SO", "") or "").strip(),
        "year": (rec.get("PY", "") or "").strip(),
        "volume": (rec.get("VL", "") or "").strip(),
        "issue": (rec.get("IS", "") or "").strip(),
        "pages": pages,
        "doc_type": (rec.get("PT", "") or "").strip(),
        "wos_index": (rec.get("WE", "") or "").strip(),
        "times_cited": (rec.get("TC", "") or "").strip(),
        "abstract": abstract,
        "abstract_len": str(len(abstract)),
        "language_guess": "en" if title.isascii() else "non-ascii",
        "source_file": rec.get("_file", ""),
        "row_no": str(row_no),
        "reaction_mode": mode,
        "feedstock": feedstock,
        "confidence": "certain" if len(abstract) >= 200 else "uncertain",
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=str(R.SRC_DIR), help="含 savedrecs*.ciw 的目录")
    ap.add_argument("--out", default=str(R.OUT / "papers_all.csv"))
    args = ap.parse_args()

    terms = R.load_terms()
    records, header_lines = R.parse_ciw(args.src)
    if not records:
        sys.exit(f"未在 {args.src} 找到 savedrecs*.ciw")

    seen, dup, rows = set(), 0, []
    for i, rec in enumerate(records, 1):
        ut = (rec.get("UT", "") or "").strip()
        if not ut:
            continue
        if ut in seen:
            dup += 1
            continue
        seen.add(ut)
        rows.append(build_row(rec, i, terms))

    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=R.PAPERS_SCHEMA)
        w.writeheader()
        w.writerows(rows)

    missing_ab = sum(1 for r in rows if not r["abstract"])
    print(f"文件头 FN/VR 行 : {header_lines}")
    print(f"记录块          : {len(records)}")
    print(f"唯一 UT（输出） : {len(rows)}")
    print(f"重复 UT（丢弃） : {dup}")
    print(f"无摘要          : {missing_ab}（confidence=uncertain）")
    print(f"reaction_mode   : {dict((m, sum(1 for r in rows if r['reaction_mode'] == m)) for m in ('thermal', 'electro', 'photo', 'plasma', 'bio'))}")
    print(f"→ {args.out}")

    assert len(rows) == len(seen)
    assert len(rows) + dup == len(records)


if __name__ == "__main__":
    main()
