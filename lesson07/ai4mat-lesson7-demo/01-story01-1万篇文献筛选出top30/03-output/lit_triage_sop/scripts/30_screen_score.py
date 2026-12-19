#!/usr/bin/env python3
"""第 3 步：判据漏斗 + 打分 + 配额选片（DuckDB）。

设计：
  * 判定与打分由 terms.json **生成 SQL**，生成的 SQL 落盘到 out/screen_score.sql，
    任何人可读、可改、可 diff（口径即代码）。
  * 配额选片用 Python 做集合运算（纯排序 + 分类配额 + 综述保底），结果写回 DuckDB。

产物：
  out/scored.parquet          全量（含 stage、分项得分、催化剂标签、mode 泄漏标志）
  out/excluded.parquet        被淘汰的（stage + 原因），用于误杀抽查
  out/top30.parquet           配额版 Top30
  out/top30_pure_score.parquet 纯排序 Top30（对照）
  out/screen_score.sql        生成的 SQL（审计用）
  out/stats.json              漏斗、mode 泄漏、标签覆盖、配额分布
"""
import argparse
import csv
import json
import sys
from pathlib import Path

import duckdb

sys.path.insert(0, str(Path(__file__).resolve().parent))
import lit_rules as R


def q(pat):
    return "$$" + pat + "$$"


def build_sql(terms):
    rules = terms["rules"]
    mode_order = list(rules["mode"]["patterns"])
    hard_order = list(rules["hard"]["patterns"])
    mode_union = "|".join(rules["mode"]["patterns"][k] for k in mode_order)
    hard_case = "\n      ".join(
        f"WHEN regexp_matches(ti, {q(rules['hard']['patterns'][k])}) THEN '{k}'" for k in hard_order)
    mode_case = "\n      ".join(
        f"WHEN regexp_matches(ti, {q(rules['mode']['patterns'][k])}) THEN '{k}'" for k in mode_order)
    cat_case_title = "\n      ".join(
        f"WHEN regexp_matches(ti, {q(item['pattern'])}) THEN '{item['key']}'"
        for item in terms["catalyst"]["order"])
    cat_case_abs = "\n      ".join(
        f"WHEN regexp_matches(ta, {q(item['pattern'])}) THEN '{item['key']}'"
        for item in terms["catalyst"]["order"])
    level1_case = "\n      ".join(
        f"WHEN cat_key = '{item['key']}' THEN '{item['level1']}'" for item in terms["catalyst"]["order"])
    # level2 细分：在 level1 已确定的前提下，再按载体/双金属对挑具体标签
    refine = {
        "Bimetallic": [("ni-?ga", "Ni-Ga"), ("co-?cu", "Co-Cu"), ("pd-?cu", "Pd-Cu"),
                        ("au-?cu", "Au-Cu"), ("au-?ag", "Au-Ag"), ("pd-?in", "Pd-In"), ("pd-?zn|pdzn", "Pd-Zn")],
        "Pd": [("ga2o3", "Pd/Ga2O3"), ("ceo2", "Pd/CeO2"), ("sio2", "Pd/SiO2"), ("zno", "Pd/ZnO"), ("zro2", "Pd/ZrO2")],
        "CuOther": [("zro2", "Cu/ZrO2"), ("al2o3", "Cu/Al2O3"), ("ceo2", "Cu/CeO2"), ("ga2o3", "Cu/Ga2O3"),
                    ("sio2", "Cu/SiO2"), ("tio2", "Cu/TiO2")],
        "ZnO": [("zro2", "ZnO/ZrO2"), ("cr2o3", "ZnO/Cr2O3")],
        "OtherOxide": [("zro2", "ZrO2"), ("ceo2", "CeO2"), ("ga2o3", "Ga2O3"), ("al2o3", "Al2O3"),
                       ("tio2", "TiO2"), ("sio2", "SiO2"), ("zeolite", "Zeolite")],
    }
    fallback = {"Bimetallic": "Bimetallic", "Pd": "Pd-based", "In2O3": "In2O3", "CuZn": "Cu/ZnO",
                "CuOther": "Cu-based", "ZnO": "ZnO-based", "OtherOxide": "Other", "none": ""}
    branches = []
    for item in terms["catalyst"]["order"]:
        key = item["key"]
        subs = refine.get(key, [])
        if subs:
            inner = " ".join(f"WHEN regexp_matches(ta, {q(pat)}) THEN '{lab}'" for pat, lab in subs)
            branches.append(f"WHEN cat_key = '{key}' THEN CASE {inner} ELSE '{fallback[key]}' END")
        else:
            branches.append(f"WHEN cat_key = '{key}' THEN '{fallback[key]}'")
    branches.append(f"ELSE '{fallback['none']}'")
    level2_case = "\n      ".join(branches)

    scope_list = ", ".join("'" + m + "'" for m in terms["scope"]["modes"])
    spec = terms["score"]
    def sc(key, field="title"):
        item = spec[key]
        col = {"title": "ti", "abstract": "ab", "title+abstract": "ta"}[item["field"]]
        return f"(CASE WHEN regexp_matches({col}, {q(item['pattern'])}) THEN {item['value']} ELSE 0 END)"

    base = f"""
CREATE OR REPLACE TABLE judged AS
WITH base AS (
  SELECT *, coalesce(title_norm, '') AS ti, coalesce(abstract_norm, '') AS ab,
         CAST(try_cast(year AS INTEGER) AS INTEGER) AS yr,
         coalesce(title_norm, '') || ' ' || coalesce(abstract_norm, '') AS ta
  FROM papers
), flagged AS (
  SELECT *,
    CASE
      {mode_case}
    END AS mode_title,
    CASE
      {hard_case}
    END AS hard_title,
    CASE WHEN regexp_matches(ab, {q(mode_union)}) THEN 1 ELSE 0 END AS mode_in_abstract
  FROM base
)
SELECT *,
  CASE
    WHEN NOT regexp_matches(ta, {q(rules['no_methanol']['patterns']['methanol'])}) THEN 'excluded:no_methanol'
    WHEN mode_title IS NOT NULL AND mode_title NOT IN ({scope_list}) THEN 'excluded:mode:' || mode_title
    WHEN hard_title IS NOT NULL THEN 'excluded:hard:' || hard_title
    WHEN NOT regexp_matches(ta, {q(rules['topic2']['patterns']['topic2'])}) THEN 'excluded:topic2'
    WHEN NOT regexp_matches(ta, {q(rules['intent']['patterns']['intent'])}) THEN 'excluded:intent'
    ELSE 'included'
  END AS stage
FROM flagged;
"""
    scored = f"""
CREATE OR REPLACE TABLE scored AS
WITH cat AS (
  SELECT *,
    CASE {cat_case_title} ELSE 'none' END AS cat_key_title,
    CASE {cat_case_abs} ELSE 'none' END AS cat_key_abs
  FROM judged
), cat2 AS (
  SELECT *, CASE WHEN cat_key_title <> 'none' THEN cat_key_title ELSE cat_key_abs END AS cat_key,
         CASE WHEN cat_key_title <> 'none' THEN 'title' WHEN cat_key_abs <> 'none' THEN 'abstract' ELSE '' END AS catalyst_evidence
  FROM cat
), parts AS (
  SELECT *,
    CASE {level1_case} ELSE 'unlabeled' END AS catalyst_level1,
    CASE {level2_case} END AS catalyst_level2,
    (CASE
       WHEN regexp_matches(ti, {q(spec['path_co2h2_title']['pattern'])}) THEN {spec['path_co2h2_title']['value']}
       WHEN regexp_matches(ti, {q(spec['path_coh2_title']['pattern'])}) THEN {spec['path_coh2_title']['value']}
       WHEN regexp_matches(ab, {q(spec['path_h2_abstract']['pattern'])}) THEN {spec['path_h2_abstract']['value']}
       ELSE 0 END) AS path_score,
    {sc('feed_syngas_title')} AS feed_score,
    (CASE WHEN regexp_matches(ti, {q(spec['intent_title']['pattern'])}) THEN {spec['intent_title']['value']}
          WHEN regexp_matches(ab, {q(spec['intent_abstract']['pattern'])}) THEN {spec['intent_abstract']['value']}
          ELSE 0 END) AS intent_score,
    {sc('catalyst_title')} AS catalyst_title_score,
    (CASE WHEN cat_key = 'Bimetallic' THEN 14 WHEN cat_key = 'CuZn' THEN 14
          WHEN cat_key = 'In2O3' THEN 13 WHEN cat_key = 'Pd' THEN 13
          WHEN cat_key = 'CuOther' THEN 12 WHEN cat_key = 'ZnO' THEN 12
          WHEN cat_key = 'OtherOxide' THEN 8 ELSE 0 END) AS catalyst_bonus,
    {sc('perf_selectivity')} + {sc('perf_yield')} + {sc('perf_conditions')} AS perf_score,
    {sc('relevance_industrial')} AS relevance_score,
    {sc('review')} AS review_score,
    (CASE WHEN yr >= 2024 THEN {spec['recent_2024']['value']} WHEN yr >= 2020 THEN {spec['recent_2020s']['value']} ELSE 0 END) AS recency_score,
    {sc('soft_negative')} AS softneg_score
  FROM cat2
)
SELECT *,
  (CASE WHEN stage LIKE 'excluded:mode:%'
        AND regexp_matches(ti, $$techno-economic|process (design|simulation|analysis|integration)|system(s)? analysis|exergy|4e analysis|\bplant\b|life cycle|\blca\b|feasibility|conceptual design$$)
        THEN 1 ELSE 0 END) AS mode_borderline,
  CAST(path_score + feed_score + intent_score + catalyst_title_score + catalyst_bonus
       + perf_score + relevance_score + review_score + recency_score + softneg_score AS DOUBLE) AS score_total,
  CASE WHEN path_score > 0 THEN 1 ELSE 0 END AS pathway_hits,
  CASE WHEN cat_key <> 'none' THEN 1 ELSE 0 END AS has_catalyst
FROM parts;
"""
    return base + scored


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--parquet", default=str(R.OUT / "papers.parquet"))
    ap.add_argument("--sample", action="store_true", help="样例数据模式（跳过全量断言）")
    args = ap.parse_args()

    terms = R.load_terms()
    con = duckdb.connect()
    con.execute(f"CREATE VIEW papers AS SELECT * FROM read_parquet('{args.parquet}')")
    sql = build_sql(terms)
    (R.OUT / "screen_score.sql").write_text(sql, encoding="utf-8")
    con.execute(sql)

    n = con.execute("SELECT count(*) FROM scored").fetchone()[0]
    uniq = con.execute("SELECT count(DISTINCT ut) FROM scored").fetchone()[0]
    assert n == uniq, "判定后行数不守恒"
    if not args.sample:
        assert n == 10078, f"行数 {n} != 10078"

    stage_rows = con.execute("""
        SELECT stage, count(*) c FROM scored GROUP BY 1 ORDER BY c DESC
    """).fetchall()
    stages = {s: c for s, c in stage_rows}
    assert sum(stages.values()) == n, "stage 守恒破裂"

    pool_n = stages.get("included", 0)
    borderline = con.execute("""
        SELECT count(*) FROM scored WHERE mode_borderline=1
    """).fetchone()[0]
    borderline_titles = [r[0] for r in con.execute("""
        SELECT title_norm FROM scored WHERE mode_borderline=1 ORDER BY hash(ut) LIMIT 5
    """).fetchall()]
    leak = con.execute("""
        SELECT coalesce(sum(mode_in_abstract),0), count(*) FILTER (WHERE mode_in_abstract=1)
        FROM scored WHERE stage='included'
    """).fetchone()
    leak_detail = dict(con.execute("""
        SELECT CASE WHEN regexp_matches(ab, $$electrochem\\w*|electrocatal\\w*|electroreduction|electrolys\\w*|\\bco2rr\\b|photoelectro\\w*$$) THEN 'electro'
                    WHEN regexp_matches(ab, $$photocatal\\w*|photoreduction|solar-driven|photochemical$$) THEN 'photo'
                    WHEN regexp_matches(ab, $$\\bplasma\\b|plasma-$$) THEN 'plasma'
                    WHEN regexp_matches(ab, $$enzymatic|biocatal\\w*|microbial|whole-cell$$) THEN 'bio' END k,
               count(*) c
        FROM scored WHERE stage='included' AND mode_in_abstract=1 GROUP BY 1 ORDER BY c DESC
    """).fetchall() if leak[1] else [])

    # 配额选片
    quota = terms["quota"]
    order = terms["tiebreak"]
    pool = con.execute("""
        SELECT ut, cat_key, catalyst_level1, score_total, yr, review_score, title_norm
        FROM scored WHERE stage='included'
        ORDER BY score_total DESC, pathway_hits DESC, has_catalyst DESC, yr DESC, ut ASC
    """).fetchall()
    top_n = quota["top_n"]
    picked, used, mix = [], set(), {}
    for fam, k in quota["by_catalyst"]:
        cnt = 0
        for row in pool:
            if cnt >= k:
                break
            if row[1] == fam and row[0] not in used:
                picked.append(row); used.add(row[0]); cnt += 1
        mix[fam] = cnt
    reviews = sum(1 for r in picked if r[5] > 0)
    for row in pool:
        if reviews >= quota["review_floor"] or len(picked) >= top_n:
            break
        if row[5] > 0 and row[0] not in used:
            picked.append(row); used.add(row[0]); reviews += 1
    for row in pool:
        if len(picked) >= top_n:
            break
        if row[0] not in used:
            picked.append(row); used.add(row[0])
    picked.sort(key=lambda r: (-r[3], -r[4], r[0]))

    con.execute("DROP TABLE IF EXISTS top30")
    con.execute("CREATE TABLE top30 (ut VARCHAR)")
    con.executemany("INSERT INTO top30 VALUES (?)", [(r[0],) for r in picked])
    con.execute("DROP TABLE IF EXISTS top30_pure_score")
    con.execute("CREATE TABLE top30_pure_score AS SELECT ut FROM scored WHERE stage='included' "
                "ORDER BY score_total DESC, pathway_hits DESC, has_catalyst DESC, yr DESC, ut ASC LIMIT 30")

    pure_mix = dict(con.execute("""
        SELECT cat_key, count(*) FROM scored WHERE ut IN (SELECT ut FROM top30_pure_score) GROUP BY 1 ORDER BY 2 DESC
    """).fetchall())
    quota_mix = dict(con.execute("""
        SELECT cat_key, count(*) FROM scored WHERE ut IN (SELECT ut FROM top30) GROUP BY 1 ORDER BY 2 DESC
    """).fetchall())
    label_cov = con.execute("""
        SELECT count(*) FILTER (WHERE catalyst_level1 <> 'unlabeled'), count(*) FROM scored WHERE ut IN (SELECT ut FROM top30)
    """).fetchone()
    pool_labeled = con.execute("""
        SELECT count(*) FILTER (WHERE catalyst_level1 <> 'unlabeled') * 1.0 / count(*) FROM scored WHERE stage='included'
    """).fetchone()[0]

    con.execute(f"COPY (SELECT * FROM scored) TO '{R.OUT/'scored.parquet'}' (FORMAT parquet)")
    con.execute(f"COPY (SELECT * FROM scored WHERE stage <> 'included') TO '{R.OUT/'excluded.parquet'}' (FORMAT parquet)")
    con.execute(f"COPY (SELECT * FROM scored WHERE ut IN (SELECT ut FROM top30)) TO '{R.OUT/'top30.parquet'}' (FORMAT parquet)")
    con.execute(f"COPY (SELECT * FROM scored WHERE ut IN (SELECT ut FROM top30_pure_score)) TO '{R.OUT/'top30_pure_score.parquet'}' (FORMAT parquet)")

    stats = {
        "terms_version": terms["version"],
        "n_blocks": 10078 if not args.sample else None,
        "n_records": n,
        "stages": stages,
        "stage_subs": {s: c for s, c in stage_rows if ":" in s},
        "sum_stages": sum(stages.values()),
        "pool": pool_n,
        "pool_labeled_ratio": round(pool_labeled, 4),
        "pool_unlabeled_1634": con.execute("SELECT count(*) FROM scored WHERE stage='included' AND catalyst_level1='unlabeled'").fetchone()[0],
        "mode_in_abstract_all": con.execute("SELECT count(*) FROM scored WHERE mode_in_abstract=1").fetchone()[0],
        "mode_in_abstract_pool_4125": leak[1],
        "mode_borderline_excluded": borderline,
        "mode_borderline_examples": borderline_titles,
        "mode_in_abstract_by_mode_pool": leak_detail,
        "quota_mix": quota_mix,
        "pure_score_mix": pure_mix,
        "review_in_top30": reviews,
        "top30_label_coverage": f"{label_cov[0]}/{label_cov[1]}",
    }
    gold_blocks = {}
    for tag, f in (("v2_main", "gold_40_v2.csv"), ("v3_boundary", "gold_v3_boundary.csv"),
                   ("v1_disclosed", "gold_40.csv")):
        path = R.DATA / f
        if path.exists():
            m = R.agreement_metrics(list(csv.DictReader(open(path, encoding="utf-8-sig"))))
            m["note"] = {"v2_main": "干净主证据（40 条）；κ<0.6 已触发判据修订",
                         "v3_boundary": "判据 p2 修订后边界加密复测（24 条）；知情者一致上限值，n 小 CI 宽",
                         "v1_disclosed": "P3-INC-1 披露态，仅过程证据，禁止作放行依据"}[tag]
            gold_blocks[tag] = m
    if gold_blocks:
        stats["gold"] = gold_blocks

    (R.OUT / "stats.json").write_text(json.dumps(stats, ensure_ascii=False, indent=1), encoding="utf-8")

    print("== 漏斗（stage 全覆盖）==")
    for s, c in stage_rows:
        print(f"  {s:24s}{c:>6d}")
    print(f"  {'SUM':24s}{sum(stages.values()):>6d}  (== {n}? {sum(stages.values()) == n})")
    print(f"\n池 {pool_n} · 标签覆盖 {pool_labeled*100:.1f}% · mode 摘要泄漏 {leak[1]} {leak_detail}")
    print(f"配额 Top30 mix: {quota_mix} · 综述 {reviews} · 标签 {label_cov[0]}/{label_cov[1]}")
    print(f"纯排序 Top30 mix: {pure_mix}")
    print(f"→ out/{{scored,excluded,top30,top30_pure_score}}.parquet · stats.json · screen_score.sql")


if __name__ == "__main__":
    main()
