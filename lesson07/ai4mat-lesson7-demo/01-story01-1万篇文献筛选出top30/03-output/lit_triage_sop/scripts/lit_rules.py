"""共享工具：路径解析、terms.json 读取、文本归一化、催化剂标签与打分的 Python 参考实现。

SQL 版（30_screen_score.py）是判定与打分的生产实现；本模块的 Python 版只用于
① 生成盲标候选（P3） ② 50_check.py 的 SQL/Python 交叉校验 ③ 回归用例。
两版不一致 → 检查不通过，必须回到 terms.json 找分歧。
"""
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TERMS_PATH = ROOT / "rules" / "terms.json"
OUT = ROOT / "out"
DATA = ROOT / "data"
SRC_DIR = ROOT.parent  # 11 个 ciw 原件所在目录

PAPERS_SCHEMA = [
    "ut", "doi", "title", "authors_first", "authors_count", "journal", "year",
    "volume", "issue", "pages", "doc_type", "wos_index", "times_cited",
    "abstract", "abstract_len", "language_guess", "source_file", "row_no",
    "reaction_mode", "feedstock", "confidence",
]


def load_terms(path=TERMS_PATH):
    terms = json.loads(Path(path).read_text(encoding="utf-8"))
    for name, rule in terms["rules"].items():
        for key in ("field", "boundary", "patterns"):
            if key not in rule:
                raise ValueError(f"rules.{name} 缺三要素 {key}，口径未冻结")
        if rule["field"] not in ("title", "abstract", "title+abstract"):
            raise ValueError(f"rules.{name}.field 非法：{rule['field']}")
        if rule["boundary"] not in ("SUB", "WORD"):
            raise ValueError(f"rules.{name}.boundary 非法：{rule['boundary']}")
    return terms


def normalize(text):
    s = unicodedata.normalize("NFKC", text or "")
    for a, b in (("–", "-"), ("—", "-"), ("‑", "-"), ("‐", "-"), ("₂", "2"), ("\xa0", " ")):
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s).strip().casefold()


def normalization_touched(text):
    """原文是否含需要归一化的字符（en-dash/em-dash/连字符变体/下标/不间断空格）。"""
    s = text or ""
    if any(ch in s for ch in ("–", "—", "‑", "‐", "₂", "\xa0")):
        return True
    return unicodedata.normalize("NFKC", s) != s


def field_text(rule_field, title, abstract):
    if rule_field == "title":
        return title
    if rule_field == "abstract":
        return abstract
    return title + " " + abstract


def rule_hits(terms, name, title, abstract):
    rule = terms["rules"][name]
    text = field_text(rule["field"], title, abstract)
    return [k for k, pat in rule["patterns"].items() if re.search(pat, text)]


def classify(terms, title, abstract):
    """题名优先，题名无命中再退到题名+摘要（与 30_screen_score.py 的 SQL 一致）。"""
    for item in terms["catalyst"]["order"]:
        if re.search(item["pattern"], title):
            return item["key"], item["level1"], item["level2"]
    text = title + " " + abstract
    for item in terms["catalyst"]["order"]:
        if re.search(item["pattern"], text):
            return item["key"], item["level1"], item["level2"]
    return "none", "unlabeled", ""


def score(terms, title, abstract, year):
    """与 30_screen_score.py 生成的 SQL 逐项等价（50_check 会交叉校验）。"""
    total, hits = 0.0, []
    spec = terms["score"]

    def hit(key):
        item = spec[key]
        return re.search(item["pattern"], field_text(item["field"], title, abstract)) is not None

    if hit("path_co2h2_title"):
        total += spec["path_co2h2_title"]["value"]; hits.append("path_co2h2_title")
    elif hit("path_coh2_title"):
        total += spec["path_coh2_title"]["value"]; hits.append("path_coh2_title")
    elif hit("path_h2_abstract"):
        total += spec["path_h2_abstract"]["value"]; hits.append("path_h2_abstract")

    if hit("feed_syngas_title"):
        total += spec["feed_syngas_title"]["value"]; hits.append("feed_syngas_title")

    if hit("intent_title"):
        total += spec["intent_title"]["value"]; hits.append("intent_title")
    elif hit("intent_abstract"):
        total += spec["intent_abstract"]["value"]; hits.append("intent_abstract")

    for key in ("catalyst_title", "perf_selectivity", "perf_yield",
                "perf_conditions", "relevance_industrial", "review"):
        if hit(key):
            total += spec[key]["value"]; hits.append(key)

    cat_key, _, _ = classify(terms, title, abstract)
    bonus = {"Bimetallic": 14, "CuZn": 14, "In2O3": 13, "Pd": 13,
             "CuOther": 12, "ZnO": 12, "OtherOxide": 8}
    if cat_key in bonus:
        total += bonus[cat_key]; hits.append("catalyst:" + cat_key)

    if year:
        if year >= 2024:
            total += spec["recent_2024"]["value"]; hits.append("recent_2024")
        elif year >= 2020:
            total += spec["recent_2020s"]["value"]; hits.append("recent_2020s")

    if hit("soft_negative"):
        total += spec["soft_negative"]["value"]; hits.append("soft_negative")

    return round(total, 1), hits, cat_key



def agreement_metrics(rows):
    """rows = [{'decision_a','decision_b'}]；返回一致率/κ/流行率/PABAK/AC1（κ 为放行口径）。"""
    pairs = [(r["decision_a"], r["decision_b"]) for r in rows if r.get("decision_a")]
    n = len(pairs)
    if n == 0:
        return {}
    po = sum(1 for a, b in pairs if a == b) / n
    cats = sorted({x for p in pairs for x in p})
    pi = {c: (sum(1 for a, _ in pairs if a == c) + sum(1 for _, b in pairs if b == c)) / (2 * n) for c in cats}
    # Cohen's κ 的标准 p_e 用两侧边际乘积（不是池化平方），否则在边际不等时会偏
    pe = sum((sum(1 for a, _ in pairs if a == c) / n) * (sum(1 for _, b in pairs if b == c) / n) for c in cats)
    kappa = (po - pe) / (1 - pe) if pe < 1 else float("nan")
    pe_ac1 = sum(pi[c] * (1 - pi[c]) for c in cats) / (len(cats) - 1) if len(cats) > 1 else 1.0
    ac1 = (po - pe_ac1) / (1 - pe_ac1) if pe_ac1 < 1 else float("nan")
    return {"n": n, "agreement": round(po, 4), "kappa": round(kappa, 4) if kappa == kappa else None,
            "prevalence": round(max(pi.values()), 4), "pabak": round(2 * po - 1, 4),
            "ac1": round(ac1, 4) if ac1 == ac1 else None,
            "category_counts": dict((c, sum(1 for a, _ in pairs if a == c)) for c in cats)}


def parse_ciw(path):
    """PT 起 / ER 止；3 空格续行；返回 (记录列表, 文件头行数)。"""
    records, header_lines = [], 0
    for fi, f in enumerate(sorted(Path(path).glob("savedrecs*.ciw")), 1):
        cur, last = None, None
        for line in open(f, encoding="utf-8", errors="replace"):
            line = line.rstrip("\n")
            if line.startswith("PT "):
                cur, last = {"PT": line[3:].strip(), "_file": f.name, "_row": fi}, "PT"
            elif cur is None:
                if line.startswith(("FN ", "VR ")):
                    header_lines += 1
                continue
            elif line == "ER":
                records.append(cur)
                cur, last = None, None
            elif line.startswith("   ") and last:
                sep = "; " if last in ("AU", "AF") else " "
                cur[last] = cur.get(last, "") + sep + line.strip()
            elif re.match(r"^[A-Z][A-Z0-9] ", line):
                last = line[:2]
                cur[last] = line[3:].strip()
    return records, header_lines


def first_of(rec, tag, default=""):
    return (rec.get(tag) or default).strip()
