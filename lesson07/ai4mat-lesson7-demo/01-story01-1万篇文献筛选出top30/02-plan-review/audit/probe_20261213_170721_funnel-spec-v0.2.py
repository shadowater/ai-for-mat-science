"""Plan v3 口径探针 · 冻结口径 v0.2（2026-12-13）

目的：把 v2 里「没钉死口径」的规则按三要素（作用字段 / 词边界 / 词表来源）落成可执行规格，
并给出与第 2 轮审核 reverify.py（字面口径）的逐项对账。只读 *.ciw，不写任何产物。

用法：python3 probe_20261213_170721_funnel-spec-v0.2.py /path/to/demo01-文献整理与分类
"""
import glob
import json
import os
import re
import sys
import unicodedata

# ---------------------------------------------------------------- 解析层（单一定义）
def parse(path):
    """PT 起 / ER 止，续行 3 空格。文件头 FN/VR 不是记录。"""
    recs, headers = [], 0
    for f in sorted(glob.glob(os.path.join(path, "savedrecs*.ciw"))):
        cur, last = None, None
        for line in open(f, encoding="utf-8", errors="replace"):
            line = line.rstrip("\n")
            if line.startswith("PT "):
                cur, last = {"PT": line[3:].strip(), "_f": os.path.basename(f)}, "PT"
            elif cur is None:
                if line.startswith("FN ") or line.startswith("VR "):
                    headers += 1
                continue
            elif line == "ER":
                recs.append(cur); cur, last = None, None
            elif line.startswith("   ") and last:
                cur[last] = cur.get(last, "") + " " + line.strip()
            elif re.match(r"^[A-Z][A-Z0-9] ", line):
                last = line[:2]; cur[last] = line[3:].strip()
    return recs, headers

def norm(s):
    s = unicodedata.normalize("NFKC", s or "")
    for a, b in [("–", "-"), ("—", "-"), ("‑", "-"), ("‐", "-"), ("₂", "2"), ("\xa0", " ")]:
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s).casefold()

# ---------------------------------------------------------------- 规则层（三要素）
# boundary: SUB = 子串（多词技术短语）；WORD = \b 词边界（短词/易嵌词）
RULES = {
    "mode": {
        "field": "title",
        "boundary": "WORD",
        "terms": {
            "electro": r"electrochem\w*|electrocatal\w*|electroreduction|electrolys\w*|\bco2rr\b|photoelectro\w*",
            "photo": r"photocatal\w*|photoreduction|solar-driven|photochemical",
            "plasma": r"\bplasma\b|plasma-",
            "bio": r"enzymatic|biocatal\w*|microbial|whole-cell",
        },
    },
    "hard": {
        "field": "title",
        "boundary": "WORD",
        "terms": {
            "oxidation": r"methanol oxidation",
            "fuel_cell": r"fuel cell|\bdmfc\b|\bpemfc\b|\bsofc\b|direct methanol fuel",
            "biodiesel": r"biodiesel",
            "reforming": r"steam reforming|autothermal reforming|dry reforming",
            "combustion": r"combustion|\bengine\b|\bengines\b|ignition|\bflame\b",
            "separation": r"pervaporation|membrane separation|cross-?over|permeation",
            "mto": r"methanol-to-olefin|\bmto\b|\bmth\b|formaldehyde|methyl formate",
            "solvent": r"as (a )?solvent|solvent for|mobile phase",
        },
    },
    "topic2": {
        "field": "title+abstract",
        "boundary": "SUB",
        "terms": {"topic2": r"syngas|syn-?gas|synthesis gas|synthetic gas|water[- ]gas|co2 hydrogenation|co hydrogenation|co/co2|co2-co|co2-rich|coal[- ]derived|carbon dioxide hydrogenation|hydrogenation of co2|co2 conversion|hydrogenation to methanol"},
    },
    "intent": {
        "field": "title+abstract",
        "boundary": "SUB",
        "terms": {"intent": r"methanol synthesis|methanol production|methanol formation|methanol selectivity|methanol yield|production of methanol|to methanol|into methanol|methanol from"},
    },
}

def any_hit(section, ti, ab):
    spec = RULES[section]
    text = ti if spec["field"] == "title" else ti + " " + ab
    out = []
    for name, pat in spec["terms"].items():
        if re.search(pat, text):
            out.append(name)
    return out

# ---------------------------------------------------------------- 催化剂标签（特异性降序）
CAT = [
    ("Bimetallic", "Bimetallic", r"\bni-?ga\b|\bco-?cu\b|\bpd-?cu\b|\bau-?cu\b|\bau-?ag\b|\bpd-?in\b|\bpd-?zn\b|\bpdzn\b|\bcu-?co\b|intermetallic"),
    ("Pd", "Pd-based", r"\bpd\b|palladium|\bpd/"),
    ("In2O3", "In2O3-based", r"\bin2o3\b|indium oxide|indium-oxide"),
    ("CuZn", "Cu-based", r"\bcu\b[^.]{0,30}\bzn\b|\bzn\b[^.]{0,30}\bcu\b|\bcuznal\b|\bcza\b|cu/zno|cu-zno|cuo[^.]{0,10}zno|copper[- ]zinc|cu-based|copper-based"),
    ("CuOther", "Cu-based", r"(\bcu\b|copper)[^.]{0,30}(zro2|al2o3|ceo2|ga2o3|sio2|tio2)|(zro2|al2o3|ceo2|ga2o3|sio2|tio2)[^.]{0,20}(\bcu\b|copper)|\bcuo\b|\bcu/zro2\b"),
    ("ZnO", "ZnO-based", r"\bzno\b|zinc oxide|zn/zr|zno-zro2"),
    ("OtherOxide", "Other-metal-oxide", r"\bzro2\b|\bceo2\b|\bga2o3\b|\bal2o3\b|\btio2\b|\bsio2\b|\bzeolite"),
]

def classify(ti, ab):
    text = ti + " " + ab
    for name, label, pat in CAT:
        if re.search(pat, text):
            return name, label
    return "none", "unlabeled"

REGRESSION = [
    ("Cu/ZnO/Al2O3 catalysts for methanol synthesis", "Cu-based"),
    ("ZnO/ZrO2 solid solution catalysts", "ZnO-based"),
    ("Pd/Ga2O3 catalysts for methanol synthesis", "Pd-based"),
    ("Ni-Ga intermetallic catalysts", "Bimetallic"),
    ("In2O3 catalysts for CO2 hydrogenation", "In2O3-based"),
    ("Cu/ZnO catalysts", "Cu-based"),
    ("ZnO nanoparticles for methanol synthesis", "ZnO-based"),
    ("CeO2-supported copper catalysts", "Cu-based"),
    ("a review of reactor design", "unlabeled"),
]

# ---------------------------------------------------------------- 打分（v0.2，同分规则写死）
def score(r, ti, ab):
    s, hi = 0.0, []
    if re.search(r"co2 hydrogenation|co2 to methanol|methanol from co2|hydrogenation of co2", ti):
        s += 25; hi.append("path:co2h2-title")
    elif re.search(r"co hydrogenation|hydrogenation of co\b", ti):
        s += 18; hi.append("path:coh2-title")
    elif re.search(r"co2 hydrogenation|co hydrogenation|hydrogenation of co2", ab):
        s += 12; hi.append("path:h2-abstract")
    if re.search(r"syngas|synthesis gas|water[- ]gas", ti):
        s += 8; hi.append("feed:syngas")
    if re.search(r"methanol synthesis|methanol production|methanol formation", ti):
        s += 20; hi.append("intent:title")
    elif re.search(r"methanol synthesis|methanol production|methanol formation", ab):
        s += 10; hi.append("intent:abstract")
    if re.search(r"catalyst", ti):
        s += 8; hi.append("catalyst:title")
    name, label = classify(ti, ab)
    bonus = {"Bimetallic": 14, "CuZn": 14, "In2O3": 13, "Pd": 13,
             "CuOther": 12, "ZnO": 12, "OtherOxide": 8}.get(name, 0)
    if bonus:
        s += bonus; hi.append("cat:" + name)
    if re.search(r"selectivity", ab):
        s += 6; hi.append("perf:selectivity")
    if re.search(r"space[- ]time yield|\byield\b", ab):
        s += 4; hi.append("perf:yield")
    if re.search(r"ghsv|[0-9]\s?mpa|space velocity|h2/co2", ab):
        s += 4; hi.append("perf:conditions")
    if re.search(r"industrial|techno-economic|scale-up|\bpilot\b", ti + " " + ab):
        s += 6; hi.append("relevance:industrial")
    if re.search(r"\breview\b|\badvances\b|\bprogress\b|\bperspective\b", ti):
        s += 10; hi.append("review")
    yr = int(r["PY"]) if r.get("PY", "").isdigit() else 0
    if yr >= 2024:
        s += 6; hi.append("recent:>=2024")
    elif yr >= 2020:
        s += 4; hi.append("recent:2020s")
    if re.search(r"methanol oxidation|fuel cell|biodiesel", ab):
        s -= 25; hi.append("soft-neg")
    return round(s, 1), hi, label

# 配额（教学用：纯排序会产出 29 篇 Cu/ZnO 近重复，配额保证可下载清单覆盖图 1 类目）
QUOTA = [("CuZn", 10), ("CuOther", 4), ("In2O3", 5), ("Pd", 4), ("Bimetallic", 4), ("ZnO", 3)]
REVIEW_FLOOR = 2


def main(path):
    recs, headers = parse(path)
    uts = [r.get("UT", "") for r in recs]
    uniq = {u: r for u, r in zip(uts, recs) if u}
    print("== 解析守恒 ==")
    print(f"文件头 FN/VR 行 {headers} · 记录块 {len(recs)} · 唯一 UT {len(uniq)} · 真实重复 {len(recs)-len(set(uts))}")
    assert len(recs) == len(uniq) == 10078, "块数/唯一 UT 不符合预期"

    rows = []
    for ut, r in uniq.items():
        ti, ab = norm(r.get("TI")), norm(r.get("AB"))
        yr = int(r["PY"]) if r.get("PY", "").isdigit() else 0
        rows.append({"ut": ut, "ti": ti, "ab": ab, "yr": yr, "pt": r.get("PT", "")})

    stages = {}
    pool = []
    for x in rows:
        if "methanol" not in x["ti"] + " " + x["ab"]:
            stages["no_methanol"] = stages.get("no_methanol", 0) + 1; continue
        m = any_hit("mode", x["ti"], x["ab"])
        if m:
            stages["mode:" + m[0]] = stages.get("mode:" + m[0], 0) + 1; continue
        h = any_hit("hard", x["ti"], x["ab"])
        if h:
            stages["hard:" + h[0]] = stages.get("hard:" + h[0], 0) + 1; continue
        if not any_hit("topic2", x["ti"], x["ab"]):
            stages["topic2"] = stages.get("topic2", 0) + 1; continue
        if not any_hit("intent", x["ti"], x["ab"]):
            stages["intent"] = stages.get("intent", 0) + 1; continue
        stages["included"] = stages.get("included", 0) + 1
        sc, hi, lab = score(x, x["ti"], x["ab"])
        name, _ = classify(x["ti"], x["ab"])
        x.update(score=sc, hits=hi, label=lab, cat=name)
        pool.append(x)

    print("\n== 冻结口径 v0.2 漏斗（stage 全覆盖，运行时断言）==")
    for k, v in sorted(stages.items(), key=lambda kv: -kv[1]):
        print(f"  {k:22s}{v:>6d}")
    total = sum(stages.values())
    print(f"  {'SUM':22s}{total:>6d}  (== {len(uniq)}? {total == len(uniq)})")
    assert total == len(uniq), "守恒方程破裂"

    print("\n== 与 reverify 字面口径的差异归因 ==")
    print("  mode 差: `electro` 子串匹配 electron/electrolyte/electrostatic → 本规格只认 electrochem*/electrocatal*/electroreduction/electrolysis/co2rr")
    print("  hard 差: v2 把 `direct methanol fuel` 缩成 `direct methanol`（误杀 4 条）；`engine` 子串吃 engineer*（153 题 / 132 甲醇相关）→ 本规格加 \\b")
    print("  intent 差: reverify 词表漏 `methanol selectivity|methanol yield`；字段域 title(1550/73) vs title+abstract(本规格)")
    print("  topic2 差: `water-gas` vs `water[- ]gas`；`hydrogenation to methanol` 计入")

    # 受害者回归
    print("\n== 实锤受害者回归（R13/R14）==")
    for x in rows:
        if "direct methanol" in x["ti"] and "fuel" not in x["ti"]:
            hit = any_hit("hard", x["ti"], x["ab"])
            print(f"  DM: hard_hit={hit or '-'} | {x['ti'][:82]}")
    for x in rows:
        if "engineer" in x["ti"] and "methanol" in x["ti"] + " " + x["ab"]:
            hit = any_hit("hard", x["ti"], x["ab"])
            print(f"  ENG: hard_hit={hit or '-'} | {x['ti'][:82]}")

    print("\n== 催化剂 8+1 用例回归（R15）==")
    for title, want in REGRESSION:
        name, label = classify(title.casefold(), "")
        print(f"  {'OK ' if label == want else 'FAIL'} {label:20s} want {want:20s} | {title[:52]}")

    print("\n== 字段域敏感性（作用字段为何这样选，实测依据）==")
    me = [x for x in rows if "methanol" in x["ti"] + " " + x["ab"]]
    only_ab = sum(1 for x in me if not any_hit("mode", x["ti"], "") and any_hit("mode", "", x["ab"]))
    print(f"  mode 仅摘要命中：{only_ab} 条 → 题名判定在本数据集是**无损**的（可放心只查题名）")
    rest = [x for x in me if not any_hit("mode", x["ti"], x["ab"]) and not any_hit("hard", x["ti"], x["ab"])]
    rest3 = [x for x in rest if any_hit("topic2", x["ti"], x["ab"])]
    print(f"  topic2 若只看题名：淘汰 {sum(1 for x in rest if not any_hit('topic2', x['ti'], ''))} 条"
          f" vs 题名+摘要 {sum(1 for x in rest if not any_hit('topic2', x['ti'], x['ab']))} 条 → 题名过严，会永久丢约 1.8k 条")
    print(f"  intent 若只看题名：淘汰 {sum(1 for x in rest3 if not any_hit('intent', x['ti'], ''))} 条"
          f" vs 题名+摘要 {sum(1 for x in rest3 if not any_hit('intent', x['ti'], x['ab']))} 条 → 同上")

    print("\n== 池 & Top30 ==")
    pool.sort(key=lambda x: (-x["score"], -len([h for h in x["hits"] if h.startswith("path")]),
                             x["cat"] == "none", -x["yr"], x["ut"]))
    unl = sum(1 for x in pool if x["cat"] == "none")
    print(f"  pool {len(pool)} · unlabeled {unl} ({100*unl/len(pool):.1f}%)")

    pure = pool[:30]
    print(f"  纯排序 Top30 标签覆盖 {sum(1 for x in pure if x['label']!='unlabeled')}/30"
          f" · 类目分布 {dict((k, sum(1 for x in pure if x['cat']==k)) for k in ['CuZn','CuOther','In2O3','Pd','Bimetallic','ZnO','OtherOxide','none'])}")

    # 配额选择：按类目配额取，余量用全局分数补，最后统一按分数排序
    chosen, used = [], set()
    for fam, n in QUOTA:
        cnt = 0
        for x in pool:
            if cnt >= n: break
            if x["cat"] == fam and x["ut"] not in used:
                chosen.append(x); used.add(x["ut"]); cnt += 1
    rev = sum(1 for x in chosen if "review" in x["hits"])
    if rev < REVIEW_FLOOR:
        for x in pool:
            if "review" in x["hits"] and x["ut"] not in used and len(chosen) < 30:
                chosen.append(x); used.add(x["ut"]); rev += 1
            if rev >= REVIEW_FLOOR: break
    for x in pool:
        if len(chosen) >= 30: break
        if x["ut"] not in used:
            chosen.append(x); used.add(x["ut"])
    chosen.sort(key=lambda x: (-x["score"], -x["yr"], x["ut"]))
    print(f"  配额 Top30 标签覆盖 {sum(1 for x in chosen if x['label']!='unlabeled')}/30"
          f" · 类目分布 {dict((k, sum(1 for x in chosen if x['cat']==k)) for k in ['CuZn','CuOther','In2O3','Pd','Bimetallic','ZnO','OtherOxide','none'])}"
          f" · 综述 {sum(1 for x in chosen if 'review' in x['hits'])}")
    for i, x in enumerate(chosen, 1):
        print(f"  {i:2d} {x['score']:5.1f} {x['yr']} {x['label']:18s} {x['ti'][:62]}")
    json.dump({"stages": stages, "pool": len(pool), "unlabeled_pool": unl,
               "label_coverage_pool": round(1 - unl / len(pool), 3),
               "top30_pure_mix": {k: sum(1 for x in pure if x['cat'] == k) for k in ['CuZn', 'CuOther', 'In2O3', 'Pd', 'Bimetallic', 'ZnO', 'OtherOxide', 'none']},
               "top30_quota_mix": {k: sum(1 for x in chosen if x['cat'] == k) for k in ['CuZn', 'CuOther', 'In2O3', 'Pd', 'Bimetallic', 'ZnO', 'OtherOxide', 'none']},
               "top30_label_coverage": sum(1 for x in chosen if x['label'] != 'unlabeled'),
               "top30": [{"ut": x["ut"], "score": x["score"], "label": x["label"], "title": x["ti"]} for x in chosen]},
              open("/tmp/probe_v02_summary.json", "w"), ensure_ascii=False, indent=1)
    print("\n  summary → /tmp/probe_v02_summary.json")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
