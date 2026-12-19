"""Re-implementation of plan v2 funnel rules, most-literal reading.

Purpose: independent recomputation for plan review. Rules taken verbatim from
plan v2 (sections "判据常量" and "四级漏斗与守恒方程"), with each rule applied
to its most literal field scope:
  no_methanol : title+abstract   mode : title   hard : title
  topic2      : title+abstract   intent : title
Alternate scopes are printed for comparison. Read-only over *.ciw files.

Usage: python3 reverify.py <dir-with-savedrecs-ciw>
"""
import glob
import os
import re
import sys
import unicodedata
from collections import Counter

MODE = [
    ("electro", ("electro", "co2rr")),
    ("photo", ("photocatal", "photoreduction", "solar-driven", "photochemical")),
    ("plasma", ("plasma",)),
    ("bio", ("enzymatic", "biocatal", "microbial", "whole-cell")),
]
HARD_SUB = [
    "methanol oxidation", "fuel cell", "dmfc", "pemfc", "sofc", "direct methanol",
    "biodiesel", "steam reforming", "autothermal", "dry reforming", "combustion",
    "engine", "ignition", "flame", "pervaporation", "membrane separation",
    "crossover", "permeation", "methanol-to-olefin", "mto", "mth",
    "formaldehyde", "methyl formate",
]
HARD_RE = re.compile(r"as (a )?solvent|solvent for|mobile phase")
TOPIC2 = [
    "syngas", "syn-gas", "synthesis gas", "synthetic gas", "water-gas",
    "co2 hydrogenation", "co hydrogenation", "co/co2", "co2-rich",
    "coal-derived", "carbon dioxide hydrogenation", "hydrogenation of co2",
    "co2 conversion",
]
INTENT = [
    "methanol synthesis", "production", "formation", "selectivity", "yield",
    "production of methanol", "to methanol", "into methanol", "methanol from",
]


def parse(path):
    """Split ciw file into records at PT/ER boundaries; join continuation lines."""
    recs = []
    for f in sorted(glob.glob(os.path.join(path, "savedrecs*.ciw"))):
        cur, lasttag = None, None
        for line in open(f, encoding="utf-8", errors="replace"):
            line = line.rstrip("\n")
            if line.startswith("PT "):
                cur, lasttag = {"PT": line[3:].strip(), "_f": os.path.basename(f)}, "PT"
            elif cur is None:
                continue
            elif line == "ER":
                recs.append(cur)
                cur, lasttag = None, None
            elif line.startswith("   ") and lasttag:
                cur[lasttag] = cur.get(lasttag, "") + " " + line.strip()
            elif re.match(r"^[A-Z][A-Z0-9] ", line):
                tag = line[:2]
                cur[tag] = line[3:].strip()
                lasttag = tag
            elif line == "EF":
                break
    return recs


def norm(s):
    s = unicodedata.normalize("NFKC", s or "")
    for a, b in [("–", "-"), ("—", "-"), ("‑", "-"),
                 ("‐", "-"), ("₂", "2"), ("\xa0", " ")]:
        s = s.replace(a, b)
    return s.casefold()


def mode_of(t):
    for m, subs in MODE:
        if any(s in t for s in subs):
            return m
    return "thermal"


def hard_hit(t):
    return any(s in t for s in HARD_SUB) or bool(HARD_RE.search(t))


def hit(subs, txt):
    return any(s in txt for s in subs)


def main(path):
    recs = parse(path)
    print("blocks:", len(recs))
    seen, uniq = set(), []
    for r in recs:
        ut = r.get("UT", "")
        if ut and ut not in seen:
            seen.add(ut)
            uniq.append(r)
    print("unique UT:", len(uniq))
    for r in uniq:
        r["ti"], r["ab"] = norm(r.get("TI", "")), norm(r.get("AB", ""))

    for ch, name in [("–", "endash"), ("—", "emdash"),
                     ("₂", "sub2"), ("\xa0", "nbsp")]:
        print(f"unicode {name}:", sum(1 for r in uniq
                                      if ch in (r.get("TI", "") or "") + (r.get("AB", "") or "")))
    print("AB missing (uniq):", sum(1 for r in uniq if not (r.get("AB", "") or "").strip()))
    years = [int(r["PY"]) for r in uniq if r.get("PY", "").isdigit()]
    print("year range:", min(years), "-", max(years))
    dos = [r["DI"] for r in uniq if (r.get("DI", "") or "").strip()]
    print("with DOI:", len(dos), "unique DOI:", len(set(dos)))
    print("PT dist:", Counter(r["PT"][0] if r["PT"] else "?" for r in uniq))

    b1 = [r for r in uniq if "methanol" not in r["ti"] + " " + r["ab"]]
    rest1 = [r for r in uniq if "methanol" in r["ti"] + " " + r["ab"]]
    b2 = [r for r in rest1 if mode_of(r["ti"]) != "thermal"]
    rest2 = [r for r in rest1 if mode_of(r["ti"]) == "thermal"]
    b3 = [r for r in rest2 if hard_hit(r["ti"])]
    rest3 = [r for r in rest2 if not hard_hit(r["ti"])]
    b4 = [r for r in rest3 if not hit(TOPIC2, r["ti"] + " " + r["ab"])]
    rest4 = [r for r in rest3 if hit(TOPIC2, r["ti"] + " " + r["ab"])]
    b5 = [r for r in rest4 if not hit(INTENT, r["ti"])]
    inc = [r for r in rest4 if hit(INTENT, r["ti"])]
    print("FUNNEL v2-literal: no_methanol %d | mode %d | hard %d | topic2 %d | "
          "intent %d | included %d | sum %d"
          % (len(b1), len(b2), len(b3), len(b4), len(b5), len(inc),
             len(b1) + len(b2) + len(b3) + len(b4) + len(b5) + len(inc)))
    mc = Counter(mode_of(r["ti"]) for r in rest1)
    print("mode subcounts (rest1):", dict(mc))
    print("alt intent on ti+ab: included =",
          sum(1 for r in rest4 if hit(INTENT, r["ti"] + " " + r["ab"])))
    print("alt topic2 on ti only: pass =",
          sum(1 for r in rest3 if hit(TOPIC2, r["ti"])))
    print("electro|co2rr in title (all uniq):",
          sum(1 for r in uniq if "electro" in r["ti"] or "co2rr" in r["ti"]))
    print("co2 reduction in title:", sum(1 for r in uniq if "co2 reduction" in r["ti"]))

    dm = [r for r in uniq if "direct methanol" in r["ti"] and "fuel" not in r["ti"]]
    dm_bad = [r for r in dm if any(s in r["ti"] for s in
                                   ("synthes", "production", "hydrogenation", "co2"))]
    print('titles "direct methanol" without fuel:', len(dm),
          "| synthesis/production-ish:", len(dm_bad))
    for r in dm_bad[:4]:
        print("   DM victim:", r["ti"][:95])
    eng = [r for r in uniq if "engineer" in r["ti"]]
    eng_me = [r for r in eng if "methanol" in r["ti"] + " " + r["ab"]]
    print('titles containing "engineer..." (hit by substring "engine"):', len(eng),
          "| methanol-related:", len(eng_me))
    for r in eng_me[:3]:
        print("   ENGINE victim:", r["ti"][:95])
    mt = [r for r in uniq if re.search(r"[a-z]mto|mto[a-z]|[a-z]mth|mth[a-z]", r["ti"])]
    print("titles with embedded mto/mth substrings:", len(mt))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
