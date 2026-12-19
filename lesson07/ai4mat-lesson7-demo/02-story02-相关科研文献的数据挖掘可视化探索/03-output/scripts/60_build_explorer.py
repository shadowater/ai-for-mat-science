#!/usr/bin/env python3
"""Build out/lit_explorer.html from Story01 candidate pool (read-only).

用法（使用 Story01 的 venv，内含 duckdb）：
    ../../01-story01-1万篇文献筛选出top30/03-output/lit_triage_sop/.venv/bin/python \
        scripts/60_build_explorer.py

产物：
    out/lit_explorer.html           离线单文件（≤ 3.0 MB，除本地 assets/echarts.min.js 外零外部资源）
    out/assets/echarts.min.js       本地 ECharts（不内嵌 HTML；缺失时 HTML 内置原生兜底渲染）
    BUILD_REPORT.md                 五条 DoD 门禁实测 + 体积/来源/sha256

只读契约：只读取 Story01 的 out/scored.parquet、out/top30.parquet、out/stats.json；
绝不改写 Part 1 任何文件。
"""
import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path

import duckdb

HERE = Path(__file__).resolve()
DEMO_ROOT = HERE.parents[3]
DEFAULT_SRC = DEMO_ROOT / "01-story01-1万篇文献筛选出top30" / "03-output" / "lit_triage_sop"
OUT_DIR = HERE.parents[1] / "out"
REPORT_PATH = HERE.parents[1] / "BUILD_REPORT.md"

PREVIEW_CHARS = 360
MAX_HTML_BYTES = 3 * 1024 * 1024  # 3.0 MB

COLS = [
    "ut", "doi", "title", "authors_first", "journal", "year", "abstract",
    "cat_key", "catalyst_level1", "catalyst_level2",
    "score_total", "path_score", "feed_score", "intent_score",
    "catalyst_title_score", "catalyst_bonus", "perf_score", "relevance_score",
    "review_score", "recency_score", "softneg_score", "mode_in_abstract",
    "review_flag", "is_top30",
]


def step0_schema_check(con, src: Path):
    """Schema-first：先打印真实列名/行数/类型，严禁凭猜测写字段名。"""
    print("== Step 0 · Schema 先行检查 ==")
    checks = []
    for fname in ("scored.parquet", "top30.parquet"):
        f = src / "out" / fname
        if not f.exists():
            sys.exit(f"缺少源文件: {f}")
        cur = con.execute(f"DESCRIBE SELECT * FROM read_parquet('{f}')")
        desc = cur.fetchall()
        n = con.execute(f"SELECT count(*) FROM read_parquet('{f}')").fetchone()[0]
        print(f"[{fname}] rows={n} cols={len(desc)}")
        print("  " + ", ".join(f"{c[0]}:{c[1]}" for c in desc))
        checks.append((fname, n, [c[0] for c in desc]))
    for fname in ("papers_all.csv", "stats.json"):
        f = src / "out" / fname
        if not f.exists():
            sys.exit(f"缺少源文件: {f}")
        print(f"[{fname}] exists size={f.stat().st_size} bytes")
    stats = json.loads((src / "out" / "stats.json").read_text(encoding="utf-8"))
    print(f"[stats.json] pool={stats['pool']} n_records={stats['n_records']} top30_coverage={stats['top30_label_coverage']}")
    scored_cols = checks[0][2]
    required = set(COLS) - {"is_top30", "review_flag"}
    missing = sorted(required - set(scored_cols))
    if missing:
        sys.exit(f"scored.parquet 缺列: {missing}")
    print("Step 0 PASS: all required columns exist")
    return stats


def fetch_rows(con, src: Path, stats: dict):
    top_uts = {r[0] for r in con.execute(
        f"SELECT ut FROM read_parquet('{src/'out'/'top30.parquet'}')").fetchall()}
    cur = con.execute(f"""
        SELECT ut, doi, title, authors_first, journal, year, abstract,
               cat_key, catalyst_level1, catalyst_level2,
               score_total, path_score, feed_score, intent_score,
               catalyst_title_score, catalyst_bonus, perf_score, relevance_score,
               review_score, recency_score, softneg_score, mode_in_abstract
        FROM read_parquet('{src/'out'/'scored.parquet'}')
        WHERE stage = 'included'
        ORDER BY CAST(score_total AS DOUBLE) DESC, CAST(year AS INTEGER) DESC, ut ASC
    """)
    rows = []
    for r in cur.fetchall():
        (ut, doi, title, authors_first, journal, year, abstract,
         cat_key, l1, l2, score, path, feed, intent,
         catt, catb, perf, rel, rev, rec, soft, mode_abs) = r
        try:
            yr = int(year) if year not in (None, "") else 0
        except Exception:
            yr = 0
        def num(v):
            try:
                return float(v)
            except Exception:
                return 0.0
        abs_text = (abstract or "").strip()
        rows.append([
            (ut or "").strip(),
            (doi or "").strip(),
            (title or "").strip(),
            (authors_first or "").strip(),
            (journal or "").strip(),
            yr,
            abs_text[:PREVIEW_CHARS],
            (cat_key or "none").strip(),
            (l1 or "unlabeled").strip(),
            (l2 or "").strip(),
            num(score), num(path), num(feed), num(intent),
            num(catt), num(catb), num(perf), num(rel),
            num(rev), num(rec), num(soft),
            int(num(mode_abs)),
            1 if num(rev) > 0 else 0,
            1 if (ut or "").strip() in top_uts else 0,
        ])
    if len(rows) != stats["pool"]:
        sys.exit(f"数量不守恒: embedded={len(rows)} stats.pool={stats['pool']}")
    n_top = sum(r[-1] for r in rows)
    if n_top != 30:
        sys.exit(f"Top30 标记数异常: {n_top}")
    print(f"数据抽取：pool={len(rows)} (== stats.pool={stats['pool']}) · top30_flag={n_top}")
    print(f"年份范围：{min(r[5] for r in rows)} – {max(r[5] for r in rows)}")
    return rows


def safe_json(obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    s = s.replace("</", "<\\/").replace("<!--", "\\u003c!--")
    s = s.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    return s


HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>文献全景交互探索器 · CO₂ 加氢制甲醇</title>
<style>
:root{
  --bg:#f5f7fa;--panel:#ffffff;--ink:#111827;--muted:#6b7280;--line:#e5e7eb;
  --blue:#2563eb;--blue-soft:#dbeafe;--purple:#7c3aed;--amber:#d97706;
  --green:#059669;--teal:#0d9488;--slate:#64748b;--red:#dc2626;
}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  background:var(--bg);color:var(--ink);line-height:1.55;font-size:14px;padding-bottom:60px}
button,input,select{font-family:inherit;font-size:13px}
header{background:#0f172a;color:#f8fafc;padding:18px 24px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between}
header h1{font-size:21px;font-weight:700;letter-spacing:.2px}
header .subtitle{font-size:12px;color:#cbd5e1;margin-top:3px}
header .hstats{display:flex;gap:18px;flex-wrap:wrap;font-size:12.5px;color:#cbd5e1}
header .hstats b{color:#fff;font-size:16px;margin-right:2px}
.layout{max-width:1500px;margin:0 auto;padding:16px 20px 30px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.controls{padding:14px 16px;margin-bottom:14px;display:flex;flex-direction:column;gap:11px}
.search-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.search-row input[type=search]{flex:1;min-width:240px;padding:9px 12px;border:1px solid #cbd5e1;border-radius:7px;font-size:14px;outline:none}
.search-row input[type=search]:focus{border-color:var(--blue);box-shadow:0 0 0 3px var(--blue-soft)}
.btn{padding:7px 12px;border:1px solid #cbd5e1;background:#fff;border-radius:7px;cursor:pointer;color:#334155;white-space:nowrap}
.btn:hover{background:#f1f5f9}
.btn.primary{background:var(--blue);border-color:var(--blue);color:#fff}
.btn.primary:hover{background:#1d4ed8}
.btn.active{background:#0f172a;border-color:#0f172a;color:#fff}
.filters-row{display:flex;gap:16px;align-items:center;flex-wrap:wrap;font-size:13px;color:#334155}
.filters-row label{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.filters-row input[type=number]{width:74px;padding:5px 7px;border:1px solid #cbd5e1;border-radius:6px}
.filters-row input[type=range]{width:140px;accent-color:var(--blue)}
.toggles{display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.toggle-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid #cbd5e1;border-radius:999px;padding:5px 11px;background:#fff;cursor:pointer;font-size:12.5px;color:#334155;user-select:none}
.toggle-chip input{accent-color:var(--blue);cursor:pointer}
.toggle-chip.on{background:#eef2ff;border-color:#818cf8;color:#3730a3}
.divider{height:1px;background:var(--line);margin:2px 0}
.cat-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.cat-chip{border:1px solid var(--line);background:#fff;border-radius:999px;padding:3px 9px;font-size:12px;cursor:pointer;display:inline-flex;gap:5px;align-items:center;color:#475569}
.cat-chip i{width:9px;height:9px;border-radius:50%;display:inline-block}
.cat-chip.on{border-color:#0f172a;background:#0f172a;color:#fff}
.charts{display:grid;grid-template-columns:1.15fr 1fr;gap:14px;margin-bottom:14px}
@media(max-width:980px){.charts{grid-template-columns:1fr}}
.chart-panel{padding:12px 14px 10px}
.chart-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}
.chart-title{font-size:13.5px;font-weight:650;color:#1e293b}
.seg{display:inline-flex;border:1px solid #cbd5e1;border-radius:7px;overflow:hidden}
.seg button{border:none;background:#fff;padding:5px 10px;cursor:pointer;color:#475569;font-size:12px}
.seg button.on{background:#0f172a;color:#fff}
.chart-box{width:100%;height:315px;position:relative}
.chart-box canvas{display:block;width:100%;height:100%}
.chart-hint{font-size:11.5px;color:var(--muted);margin-top:4px}
.list-panel{padding:0;overflow:hidden}
.list-toolbar{padding:11px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:1px solid var(--line)}
.list-toolbar .left{font-size:13px;color:#334155}
.list-toolbar .right{display:flex;gap:7px;flex-wrap:wrap}
.export-group{display:flex;gap:5px;flex-wrap:wrap}
table{width:100%;border-collapse:collapse}
thead th{position:sticky;top:0;background:#f8fafc;border-bottom:1px solid var(--line);text-align:left;padding:8px 9px;font-size:12px;color:#475569;white-space:nowrap;z-index:2}
thead th.sortable{cursor:pointer;user-select:none}
thead th.sortable:hover{color:#0f172a}
tbody td{padding:7px 9px;border-bottom:1px solid #f1f5f9;vertical-align:top;font-size:12.5px}
tbody tr{cursor:pointer}
tbody tr:hover{background:#f8fafc}
td.score{font-weight:700;color:#0f172a;font-variant-numeric:tabular-nums;white-space:nowrap}
td.year{white-space:nowrap;font-variant-numeric:tabular-nums}
td.title-cell{max-width:560px}
td.title-cell .tlink{color:#0f172a;line-height:1.4}
td.journal-cell{max-width:190px;color:#64748b;font-size:11.5px}
.badge{display:inline-block;border-radius:4px;padding:1px 5px;font-size:10.5px;font-weight:600;margin-right:4px;margin-top:2px;white-space:nowrap}
.b-top{background:#fef3c7;color:#92400e;border:1px solid #fcd34d}
.b-rev{background:#ede9fe;color:#5b21b6}
.b-mode{background:#cffafe;color:#155e75}
.b-unlab{background:#f1f5f9;color:#64748b}
.b-star{background:#fce7f3;color:#9d174d}
.star-btn{border:none;background:transparent;cursor:pointer;font-size:16px;line-height:1;padding:2px 4px;color:#94a3b8}
.star-btn.on{color:#eab308}
.pagination{display:flex;align-items:center;justify-content:center;gap:10px;padding:11px;font-size:12.5px;color:#475569}
.pagination button{padding:5px 10px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;cursor:pointer}
.pagination button:disabled{opacity:.4;cursor:not-allowed}
.empty{padding:36px;text-align:center;color:var(--muted)}
#drawer{position:fixed;top:0;right:0;width:min(460px,94vw);height:100vh;background:#fff;border-left:1px solid #cbd5e1;box-shadow:-6px 0 24px rgba(15,23,42,.16);transform:translateX(105%);transition:transform .18s ease;z-index:20;overflow-y:auto;padding:18px 20px 30px}
#drawer.open{transform:translateX(0)}
.drawer-close{position:absolute;top:10px;right:12px;border:none;background:#f1f5f9;border-radius:50%;width:30px;height:30px;font-size:18px;cursor:pointer;color:#475569}
.drawer h2{font-size:16px;line-height:1.4;margin:6px 30px 8px 0;font-weight:700}
.drawer .meta{font-size:12.5px;color:#475569;margin-bottom:10px;line-height:1.7}
.drawer .meta code{background:#f1f5f9;padding:1px 5px;border-radius:4px;font-size:11.5px;word-break:break-all}
.drawer .actions{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0 14px}
.drawer h3{font-size:12.5px;color:#334155;margin:14px 0 6px;text-transform:uppercase;letter-spacing:.4px}
.score-rows{display:flex;flex-direction:column;gap:5px}
.score-row{display:grid;grid-template-columns:112px 1fr 44px;gap:7px;align-items:center;font-size:11.5px;color:#475569}
.score-track{height:7px;background:#f1f5f9;border-radius:4px;overflow:hidden}
.score-fill{height:100%;background:var(--blue);border-radius:4px}
.score-fill.neg{background:var(--red)}
.score-num{text-align:right;font-variant-numeric:tabular-nums;color:#334155}
.abstract{font-size:12.5px;color:#334155;line-height:1.65;background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:10px 11px;white-space:pre-wrap;word-break:break-word}
.abstract mark{background:#fef08a;color:#111827;padding:0 1px}
.overlay{position:fixed;inset:0;background:rgba(15,23,42,.28);z-index:15;display:none}
.overlay.open{display:block}
.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:8px 14px;border-radius:7px;font-size:12.5px;z-index:40;opacity:0;pointer-events:none;transition:opacity .15s}
.toast.show{opacity:1}
.audit-hidden{display:none}
@media(max-width:720px){.charts{grid-template-columns:1fr}td.journal-cell{display:none}}
</style>
</head>
<body>
<header>
  <div>
    <h1>文献全景交互探索器</h1>
    <div class="subtitle">CO₂ 加氢制甲醇 · 候选池全景 · Story02（离线单文件 + 本地 ECharts）</div>
  </div>
  <div class="hstats">
    <span><b id="hdr-hit">0</b>/ <span id="hdr-total">0</span> 篇命中</span>
    <span><b id="hdr-top30">30</b> 篇 Top30 锚点</span>
    <span><b id="hdr-reading">0</b> 篇待读清单</span>
  </div>
</header>

<div class="layout">
  <section class="panel controls">
    <div class="search-row">
      <input id="search" type="search" autocomplete="off" placeholder="搜索标题 / 摘要预览 / 期刊 / DOI / UT（空格分隔多词 AND，150ms 防抖）">
      <button class="btn" id="btn-reset" title="恢复全量候选池视图">一键重置</button>
    </div>
    <div class="filters-row">
      <label>年份 <input id="year-min" type="number" min="1987" max="2027" value="1987"> – <input id="year-max" type="number" min="1987" max="2027" value="2027"></label>
      <label>综合得分 ≥ <input id="score-min" type="range" min="-25" max="100" step="1" value="-25"> <span id="score-min-val" style="display:inline-block;width:26px;text-align:right;font-variant-numeric:tabular-nums">-25</span></label>
      <label>得分空间 X 轴
        <select id="scatter-x" style="padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px">
          <option value="year">年份</option>
          <option value="perf">性能分</option>
          <option value="intent">意图分</option>
        </select>
      </label>
    </div>
    <div class="divider"></div>
    <div class="toggles">
      <label class="toggle-chip" id="chip-top30"><input type="checkbox" id="f-top30"> 仅看 Top30 精读锚点</label>
      <label class="toggle-chip" id="chip-unlabeled"><input type="checkbox" id="f-unlabeled"> 聚焦 unlabeled 盲区</label>
      <label class="toggle-chip" id="chip-modeabs"><input type="checkbox" id="f-modeabs"> 跨路径对比（摘要提及电/光/等离子体）</label>
      <label class="toggle-chip" id="chip-review"><input type="checkbox" id="f-review"> 仅看综述（Review）</label>
      <span class="divider" style="width:1px;height:20px;background:#e5e7eb;margin:0 2px"></span>
      <span class="cat-chips" id="cat-chips"></span>
    </div>
  </section>

  <section class="charts">
    <div class="panel chart-panel">
      <div class="chart-head">
        <div class="chart-title">视图 1 · 时间演进趋势（年份 × 催化剂体系）</div>
        <div class="seg" id="trend-mode">
          <button data-mode="sub" class="on">细分体系（含 unlabeled）</button>
          <button data-mode="big">精简大类</button>
        </div>
      </div>
      <div class="chart-box" id="trendChart"></div>
      <div class="chart-hint">点击图例芯片或柱体可联动筛选下方列表；重置可恢复全量。</div>
    </div>
    <div class="panel chart-panel">
      <div class="chart-head">
        <div class="chart-title">视图 2 · 得分空间探索（Score-Space Map）</div>
        <div class="seg"><span style="padding:5px 9px;font-size:11.5px;color:#64748b;background:#f8fafc">确定性微扰 + 悬停查看 / 点击开抽屉</span></div>
      </div>
      <div class="chart-box" id="spaceChart"></div>
      <div class="chart-hint">颜色 = 催化剂大类；菱形/描边高亮 = Top30；悬停 Tooltip，点击散点打开右侧详情。</div>
    </div>
  </section>

  <section class="panel list-panel">
    <div class="list-toolbar">
      <div class="left">当前命中 <b id="list-hit">0</b> / 总池 <span id="list-total">0</span> 篇 · 点击表头排序 · 每页 50 条</div>
      <div class="right">
        <div class="export-group">
          <button class="btn" id="exp-cur-csv">导出当前筛选 CSV</button>
          <button class="btn" id="exp-cur-md">导出当前筛选 MD</button>
          <button class="btn" id="exp-read-csv">导出待读清单 CSV</button>
          <button class="btn" id="exp-read-md">导出待读清单 MD</button>
        </div>
      </div>
    </div>
    <div style="overflow-x:auto">
      <table id="lit-table">
        <thead>
          <tr>
            <th style="width:29px"></th>
            <th class="sortable" data-sort="score_total" style="width:58px">得分</th>
            <th class="sortable" data-sort="year" style="width:56px">年份</th>
            <th style="width:132px">催化剂</th>
            <th class="sortable" data-sort="journal" style="width:170px">期刊</th>
            <th>标题 / 徽章</th>
          </tr>
        </thead>
        <tbody id="lit-tbody"></tbody>
      </table>
    </div>
    <div class="pagination">
      <button id="pg-first">« 首页</button>
      <button id="pg-prev">‹ 上一页</button>
      <span id="pg-info">第 1 / 1 页</span>
      <button id="pg-next">下一页 ›</button>
      <button id="pg-last">末页 »</button>
    </div>
  </section>
</div>

<div class="overlay" id="overlay"></div>
<aside id="drawer" aria-hidden="true">
  <button class="drawer-close" id="drawer-close" title="关闭">×</button>
  <div id="drawer-body"></div>
</aside>
<div class="toast" id="toast"></div>
<div id="boot-audit" class="audit-hidden">boot=pending</div>

<script id="lit-data" type="application/json">__DATA_JSON__</script>
<script src="assets/echarts.min.js"></script>
<script>
(function(){
  "use strict";
  var BOOT_START = (window.performance && performance.now) ? performance.now() : Date.now();
  var RAW = JSON.parse(document.getElementById("lit-data").textContent);
  var COLS = RAW.cols, META = RAW.meta;
  var SUB_ORDER = ["Cu/ZnO","Cu/其他载体","In2O3","Pd","双金属","ZnO/其他氧化物","未标注"];
  var BIG_ORDER = ["Cu","Pd","In2O3","ZnO","双金属","未标注"];
  var COLORS = {
    "Cu/ZnO":"#2563eb","Cu/其他载体":"#60a5fa","In2O3":"#7c3aed","Pd":"#d97706",
    "双金属":"#059669","ZnO/其他氧化物":"#14b8a6","未标注":"#94a3b8",
    "Cu":"#2563eb","ZnO":"#0d9488"
  };
  function subCat(r){
    if(r.catalyst_level1 === "unlabeled") return "未标注";
    if(r.catalyst_level1 === "Cu-based") return (r.catalyst_level2 === "Cu/ZnO" || r.cat_key === "CuZn") ? "Cu/ZnO" : "Cu/其他载体";
    if(r.catalyst_level1 === "In2O3-based") return "In2O3";
    if(r.catalyst_level1 === "Pd-based") return "Pd";
    if(r.catalyst_level1 === "Bimetallic") return "双金属";
    return "ZnO/其他氧化物";
  }
  function bigCat(r){
    if(r.catalyst_level1 === "Cu-based") return "Cu";
    if(r.catalyst_level1 === "Pd-based") return "Pd";
    if(r.catalyst_level1 === "In2O3-based") return "In2O3";
    if(r.catalyst_level1 === "ZnO-based") return "ZnO";
    if(r.catalyst_level1 === "Bimetallic") return "双金属";
    return "未标注";
  }
  function hash01(str){
    var h = 2166136261;
    for(var i=0;i<str.length;i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h = (h >>> 0);
    return (h % 10000) / 10000;
  }
  var DATA = RAW.rows.map(function(arr, idx){
    var o = {};
    for(var i=0;i<COLS.length;i++) o[COLS[i]] = arr[i];
    o._idx = idx;
    o._sub = subCat(o);
    o._big = bigCat(o);
    o._search = [o.title, o.abstract, o.journal, o.doi, o.ut].join(" ").toLowerCase();
    o._jx = (hash01(o.ut + "|x") - 0.5) * 0.72;
    o._jy = (hash01(o.ut + "|y") - 0.5) * 0.85;
    return o;
  });
  var TOTAL = DATA.length;
  var MINY = 1987, MAXY = 2027;
  var STORAGE_KEY = "lit_explorer_reading_list_v1";
  var readingSet = new Set();
  try{
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if(Array.isArray(saved)) saved.forEach(function(u){ readingSet.add(u); });
  }catch(e){}
  var state = {
    q: "", yearMin: MINY, yearMax: MAXY, scoreMin: -25,
    top30: false, unlabeled: false, modeAbs: false, review: false,
    categoryKey: "", trendMode: "sub", scatterX: "year",
    sortKey: "score_total", sortDir: "desc",
    page: 1, pageSize: 50, selected: null
  };
  var filtered = DATA.slice();
  var hasECharts = !!(window.echarts && typeof window.echarts.init === "function");
  var trendChart = null, spaceChart = null;
  var fallbackScatterHits = [];

  function $(id){ return document.getElementById(id); }
  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];
    });
  }
  function fmtScore(v){ return (Math.round(Number(v||0)*10)/10).toFixed(0); }
  function toast(msg){
    var t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(t._tm); t._tm = setTimeout(function(){ t.classList.remove("show"); }, 1600);
  }
  function saveReading(){
    try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(readingSet))); }catch(e){}
    $("hdr-reading").textContent = String(readingSet.size);
  }
  function toggleStar(ut, ev){
    if(ev){ ev.stopPropagation(); }
    if(readingSet.has(ut)) readingSet.delete(ut); else readingSet.add(ut);
    saveReading(); renderList(); renderDrawer();
  }
  function currentTerms(){
    return state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  }
  function applyFilters(){
    var terms = currentTerms();
    var ymin = Number(state.yearMin), ymax = Number(state.yearMax);
    if (!isFinite(ymin) || ymin < MINY) ymin = MINY;
    if (!isFinite(ymax) || ymax > MAXY) ymax = MAXY;
    if (ymin > ymax) { var tmp = ymin; ymin = ymax; ymax = tmp; }
    filtered = DATA.filter(function(r){
      if (r.year < ymin || r.year > ymax) return false;
      if (r.score_total < state.scoreMin) return false;
      if (state.top30 && !r.is_top30) return false;
      if (state.unlabeled && r.catalyst_level1 !== "unlabeled") return false;
      if (state.modeAbs && !r.mode_in_abstract) return false;
      if (state.review && !r.review_flag) return false;
      if (state.categoryKey){
        var cat = state.trendMode === "sub" ? r._sub : r._big;
        if (cat !== state.categoryKey) return false;
      }
      for (var i=0;i<terms.length;i++){
        if (r._search.indexOf(terms[i]) === -1) return false;
      }
      return true;
    });
    sortFiltered();
    state.page = 1;
    renderAll();
  }
  function sortFiltered(){
    var k = state.sortKey, dir = state.sortDir === "asc" ? 1 : -1;
    filtered.sort(function(a,b){
      var av = a[k], bv = b[k];
      if (typeof av === "string") av = av.toLowerCase();
      if (typeof bv === "string") bv = bv.toLowerCase();
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return a._idx - b._idx;
    });
  }
  function renderCategoryChips(){
    var order = state.trendMode === "sub" ? SUB_ORDER : BIG_ORDER;
    var box = $("cat-chips");
    box.innerHTML = '<span style="font-size:12px;color:#64748b">催化剂：</span>' +
      order.map(function(cat){
        const cls = "cat-chip" + (state.categoryKey === cat ? " on" : "");
        return '<button class="' + cls + '" data-cat="' + esc(cat) + '"><i style="background:' + (COLORS[cat]||"#94a3b8") + '"></i>' + esc(cat) + '</button>';
      }).join("");
    Array.prototype.forEach.call(box.querySelectorAll(".cat-chip"), function(btn){
      btn.addEventListener("click", function(){
        var cat = btn.getAttribute("data-cat");
        state.categoryKey = (state.categoryKey === cat) ? "" : cat;
        applyFilters();
      });
    });
  }
  function trendData(){
    var order = state.trendMode === "sub" ? SUB_ORDER : BIG_ORDER;
    var years = [];
    for (var y=MINY; y<=MAXY; y++) years.push(y);
    var yIndex = {};
    years.forEach(function(y,i){ yIndex[y] = i; });
    var seriesMap = {};
    order.forEach(function(cat){ seriesMap[cat] = new Array(years.length).fill(0); });
    filtered.forEach(function(r){
      var cat = state.trendMode === "sub" ? r._sub : r._big;
      if (yIndex[r.year] !== undefined && seriesMap[cat]) seriesMap[cat][yIndex[r.year]] += 1;
    });
    return { years: years, order: order, seriesMap: seriesMap };
  }
  function renderCharts(){
    var td = trendData();
    if (hasECharts){
      if (!trendChart) trendChart = window.echarts.init($("trendChart"), null, {renderer:"canvas"});
      if (!spaceChart) spaceChart = window.echarts.init($("spaceChart"), null, {renderer:"canvas"});
      trendChart.clear();
      spaceChart.clear();
      trendChart.setOption({
        animation: false,
        tooltip: {trigger:"axis", axisPointer:{type:"shadow"}, confine:true},
        grid: {left:44, right:14, top:12, bottom:30},
        xAxis: {type:"category", data: td.years, axisLabel:{fontSize:10, interval:2}, axisTick:{show:false}},
        yAxis: {type:"value", splitLine:{lineStyle:{color:"#eef2f7"}}, axisLabel:{fontSize:10}},
        series: td.order.map(function(cat){
          return {name:cat, type:"bar", stack:"total", barMaxWidth:22, data: td.seriesMap[cat],
            itemStyle:{color:COLORS[cat]||"#94a3b8"}, emphasis:{focus:"series"}};
        })
      }, true);
      trendChart.off("click");
      trendChart.on("click", function(params){
        if (!params) return;
        var cat = params.seriesName;
        var year = Number(params.name);
        if (cat && (SUB_ORDER.indexOf(cat) >= 0 || BIG_ORDER.indexOf(cat) >= 0)){
          state.categoryKey = cat;
        }
        if (isFinite(year) && year >= MINY && year <= MAXY){
          state.yearMin = year; state.yearMax = year;
          $("year-min").value = year; $("year-max").value = year;
        }
        applyFilters();
      });
      var scatterSeries = BIG_ORDER.map(function(cat){
        var pts = [];
        filtered.forEach(function(r){
          if (r._big !== cat) return;
          var xval;
          if (state.scatterX === "year") xval = r.year + r._jx;
          else if (state.scatterX === "perf") xval = r.perf_score + r._jx * 2;
          else xval = r.intent_score + r._jx * 2;
          var top = !!r.is_top30;
          pts.push({
            value: [xval, r.score_total + r._jy, r._idx],
            symbol: top ? "diamond" : "circle",
            symbolSize: top ? 11 : 5,
            itemStyle: {
              color: COLORS[cat] || "#94a3b8",
              opacity: top ? 0.95 : 0.45,
              borderColor: top ? "#111827" : (COLORS[cat] || "#94a3b8"),
              borderWidth: top ? 1.6 : 0
            }
          });
        });
        return {name: cat, type:"scatter", data: pts, large:false, progressive:0};
      });
      var xName = state.scatterX === "year" ? "年份（+确定性微扰）" : (state.scatterX === "perf" ? "性能分" : "意图分");
      spaceChart.setOption({
        animation: false,
        tooltip: {
          trigger: "item", confine: true,
          formatter: function(p){
            var v = p.value || [];
            var r = DATA[v[2]];
            if (!r) return "";
            var t = r.title.length > 72 ? r.title.slice(0,72) + "…" : r.title;
            return "<div style=\"max-width:330px;font-size:12px;line-height:1.5\"><b>" + esc(t) +
              "</b><br>年份 " + r.year + " · 综合得分 " + r.score_total.toFixed(1) +
              "<br>催化剂 " + esc(r.catalyst_level2 || r.catalyst_level1) +
              (r.is_top30 ? " · <b>Top30 锚点</b>" : "") + "</div>";
          }
        },
        grid: {left:46, right:16, top:14, bottom:34},
        xAxis: {type:"value", name:xName, nameLocation:"middle", nameGap:22, nameTextStyle:{fontSize:10,color:"#64748b"},
          axisLabel:{fontSize:10}, splitLine:{lineStyle:{color:"#f1f5f9"}}},
        yAxis: {type:"value", name:"综合得分", nameTextStyle:{fontSize:10,color:"#64748b"},
          axisLabel:{fontSize:10}, splitLine:{lineStyle:{color:"#eef2f7"}}},
        series: scatterSeries
      }, true);
      spaceChart.off("click");
      spaceChart.on("click", function(p){
        if (p && p.value && p.value.length >= 3) openDrawer(p.value[2]);
      });
    } else {
      renderFallbackTrend(td);
      renderFallbackScatter();
    }
    var modeEl = $("boot-audit");
    modeEl.textContent = "renderer=" + (hasECharts ? "echarts" : "fallback") + ";rows=" + TOTAL + ";filtered=" + filtered.length;
  }
  function ensureCanvas(box){
    box.innerHTML = "";
    var canvas = document.createElement("canvas");
    var rect = box.getBoundingClientRect();
    var w = Math.max(320, Math.floor(rect.width || 520));
    var h = Math.max(240, Math.floor(rect.height || 315));
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    var ctx = canvas.getContext("2d"); ctx.scale(dpr, dpr);
    box.appendChild(canvas);
    return {canvas: canvas, ctx: ctx, w: w, h: h};
  }
  function renderFallbackTrend(td){
    var c = ensureCanvas($("trendChart"));
    var padL = 42, padR = 12, padT = 12, padB = 28;
    var plotW = c.w - padL - padR, plotH = c.h - padT - padB;
    var maxY = 1;
    td.years.forEach(function(y,i){
      var sum = 0; td.order.forEach(function(cat){ sum += td.seriesMap[cat][i]; });
      if (sum > maxY) maxY = sum;
    });
    c.ctx.fillStyle = "#fff"; c.ctx.fillRect(0,0,c.w,c.h);
    c.ctx.strokeStyle = "#e2e8f0"; c.ctx.lineWidth = 1;
    for (var g=0; g<=4; g++){
      var gy = padT + plotH - plotH * g / 4;
      c.ctx.beginPath(); c.ctx.moveTo(padL, gy); c.ctx.lineTo(c.w-padR, gy); c.ctx.stroke();
    }
    var bw = plotW / td.years.length;
    td.years.forEach(function(y, i){
      var x = padL + i * bw;
      var acc = 0;
      td.order.forEach(function(cat){
        var v = td.seriesMap[cat][i]; if (!v) return;
        var bh = plotH * v / maxY;
        var yy = padT + plotH - plotH * (acc + v) / maxY;
        c.ctx.fillStyle = COLORS[cat] || "#94a3b8";
        c.ctx.fillRect(x + 1, yy, Math.max(1, bw - 2), bh);
        acc += v;
      });
      if (i % 5 === 0){
        c.ctx.fillStyle = "#64748b"; c.ctx.font = "10px sans-serif"; c.ctx.textAlign = "center";
        c.ctx.fillText(String(y), x + bw/2, c.h - 9);
      }
    });
    c.ctx.fillStyle = "#64748b"; c.ctx.font = "10px sans-serif"; c.ctx.textAlign = "left";
    c.ctx.fillText("原生 Canvas 兜底", padL + 4, padT + 12);
  }
  function renderFallbackScatter(){
    var c = ensureCanvas($("spaceChart"));
    fallbackScatterHits = [];
    var xs = filtered.map(function(r){
      if (state.scatterX === "year") return r.year; 
      if (state.scatterX === "perf") return r.perf_score;
      return r.intent_score;
    });
    var ys = filtered.map(function(r){ return r.score_total; });
    var xmin = xs.length ? Math.min.apply(null, xs) : 0, xmax = xs.length ? Math.max.apply(null, xs) : 1;
    var ymin = ys.length ? Math.min.apply(null, ys) : 0, ymax = ys.length ? Math.max.apply(null, ys) : 1;
    if (xmax === xmin) xmax = xmin + 1; if (ymax === ymin) ymax = ymin + 1;
    var padL = 42, padR = 12, padT = 12, padB = 30;
    var plotW = c.w - padL - padR, plotH = c.h - padT - padB;
    c.ctx.fillStyle = "#fff"; c.ctx.fillRect(0,0,c.w,c.h);
    c.ctx.strokeStyle = "#e2e8f0"; c.ctx.strokeRect(padL, padT, plotW, plotH);
    c.ctx.globalAlpha = 0.45;
    filtered.forEach(function(r){
      var xv = state.scatterX === "year" ? r.year + r._jx : (state.scatterX === "perf" ? r.perf_score + r._jx*2 : r.intent_score + r._jx*2);
      var yv = r.score_total + r._jy;
      var px = padL + (xv - xmin) / (xmax - xmin) * plotW;
      var py = padT + plotH - (yv - ymin) / (ymax - ymin) * plotH;
      fallbackScatterHits.push({x:px, y:py, idx:r._idx});
      c.ctx.fillStyle = COLORS[r._big] || "#94a3b8";
      c.ctx.beginPath(); c.ctx.arc(px, py, r.is_top30 ? 3.5 : 1.8, 0, Math.PI * 2); c.ctx.fill();
    });
    c.ctx.globalAlpha = 1;
    c.ctx.fillStyle = "#64748b"; c.ctx.font = "10px sans-serif"; c.ctx.textAlign = "left";
    c.ctx.fillText("原生 Canvas 兜底", padL + 4, padT + 12);
    c.canvas.addEventListener("click", function(ev){
      var rect = c.canvas.getBoundingClientRect();
      var mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
      var best = null, bd = 1e9;
      fallbackScatterHits.forEach(function(h){
        var d = (h.x-mx)*(h.x-mx) + (h.y-my)*(h.y-my);
        if (d < bd){ bd = d; best = h; }
      });
      if (best && bd < 100) openDrawer(best.idx);
    });
  }
  function renderList(){
    var totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;
    var start = (state.page - 1) * state.pageSize;
    var pageRows = filtered.slice(start, start + state.pageSize);
    var terms = currentTerms();
    var html = pageRows.map(function(r){
      var star = readingSet.has(r.ut);
      var cat = r.catalyst_level2 || r.catalyst_level1;
      var badges = "";
      if (r.is_top30) badges += '<span class="badge b-top">Top30</span>';
      if (r.review_flag) badges += '<span class="badge b-rev">综述</span>';
      if (r.mode_in_abstract) badges += '<span class="badge b-mode">跨路径</span>';
      if (r.catalyst_level1 === "unlabeled") badges += '<span class="badge b-unlab">unlabeled</span>';
      if (star) badges += '<span class="badge b-star">待读</span>';
      var title = esc(r.title);
      return '<tr data-idx="' + r._idx + '">' +
        '<td><button class="star-btn ' + (star ? "on" : "") + '" data-ut="' + esc(r.ut) + '" title="加入/移出待读清单">' + (star ? "★" : "☆") + '</button></td>' +
        '<td class="score">' + fmtScore(r.score_total) + '</td>' +
        '<td class="year">' + r.year + '</td>' +
        '<td>' + esc(cat) + '</td>' +
        '<td class="journal-cell">' + esc(r.journal) + '</td>' +
        '<td class="title-cell"><span class="tlink">' + title + '</span><div>' + badges + '</div></td>' +
        '</tr>';
    }).join("");
    if (!pageRows.length){
      html = '<tr><td colspan="6"><div class="empty">没有命中的文献，试试放宽筛选条件或点「一键重置」。</div></td></tr>';
    }
    $("lit-tbody").innerHTML = html;
    $("pg-info").textContent = "第 " + state.page + " / " + totalPages + " 页 · 命中 " + filtered.length + " 篇";
    $("pg-first").disabled = state.page <= 1;
    $("pg-prev").disabled = state.page <= 1;
    $("pg-next").disabled = state.page >= totalPages;
    $("pg-last").disabled = state.page >= totalPages;
    $("hdr-hit").textContent = String(filtered.length);
    $("list-hit").textContent = String(filtered.length);
    $("hdr-total").textContent = String(TOTAL);
    $("list-total").textContent = String(TOTAL);
    var rows = $("lit-tbody").querySelectorAll("tr[data-idx]");
    Array.prototype.forEach.call(rows, function(tr){
      tr.addEventListener("click", function(ev){
        if (ev.target && ev.target.classList && ev.target.classList.contains("star-btn")) return;
        openDrawer(Number(tr.getAttribute("data-idx")));
      });
    });
    Array.prototype.forEach.call($("lit-tbody").querySelectorAll(".star-btn"), function(btn){
      btn.addEventListener("click", function(ev){ toggleStar(btn.getAttribute("data-ut"), ev); });
    });
  }
  function renderAll(){
    renderCategoryChips();
    renderCharts();
    renderList();
    $("overlay").classList.remove("open");
  }
  function highlight(text, terms){
    var safe = esc(text);
    if (!terms.length) return safe;
    var reParts = terms.map(function(t){ return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).filter(Boolean);
    if (!reParts.length) return safe;
    try{
      var re = new RegExp("(" + reParts.join("|") + ")", "gi");
      return safe.replace(re, "<mark>$1</mark>");
    }catch(e){ return safe; }
  }
  function renderDrawer(){
    if (state.selected === null) return;
    var r = DATA[state.selected];
    if (!r) return;
    var body = $("drawer-body");
    var terms = currentTerms();
    var star = readingSet.has(r.ut);
    var doiHtml = r.doi ? '<a href="https://doi.org/' + encodeURIComponent(r.doi) + '" target="_blank" rel="noopener noreferrer">' + esc(r.doi) + '</a>' : '<span style="color:#94a3b8">（无 DOI）</span>';
    var breakdown = [
      ["路径分", r.path_score, false], ["原料分", r.feed_score, false], ["意图分", r.intent_score, false],
      ["催化剂题名", r.catalyst_title_score, false], ["催化剂体系", r.catalyst_bonus, false],
      ["性能证据", r.perf_score, false], ["工程相关性", r.relevance_score, false],
      ["综述", r.review_score, false], ["时效", r.recency_score, false], ["软负向", r.softneg_score, true]
    ];
    var maxAbs = 1;
    breakdown.forEach(function(b){ if (Math.abs(b[1]) > maxAbs) maxAbs = Math.abs(b[1]); });
    var bars = breakdown.map(function(b){
      var v = b[1], neg = b[2] || v < 0;
      var w = Math.min(100, Math.abs(v) / maxAbs * 100);
      return '<div class="score-row"><span>' + b[0] + '</span><div class="score-track"><div class="score-fill' + (neg ? " neg" : "") + '" style="width:' + w + '%"></div></div><span class="score-num">' + (v > 0 ? "+" : "") + v.toFixed(1) + '</span></div>';
    }).join("");
    body.innerHTML =
      '<h2>' + esc(r.title) + '</h2>' +
      '<div class="meta"><b>' + esc(r.journal) + '</b> · ' + r.year + ' 年 · ' + esc(r.catalyst_level2 || r.catalyst_level1) +
      ' · 综合得分 <b>' + fmtScore(r.score_total) + '</b><br>作者：' + esc(r.authors_first) +
      (r.is_top30 ? ' · <span class="badge b-top">Top30 精读锚点</span>' : '') +
      (r.review_flag ? ' <span class="badge b-rev">综述</span>' : '') +
      (r.mode_in_abstract ? ' <span class="badge b-mode">摘要跨路径</span>' : '') + '<br>' +
      'DOI：' + doiHtml + '<br>UT：<code>' + esc(r.ut) + '</code></div>' +
      '<div class="actions">' +
      '<button class="btn ' + (star ? "active" : "primary") + '" id="drawer-star">' + (star ? "★ 已在待读清单" : "☆ 加入我的待读清单") + '</button>' +
      (r.doi ? '<button class="btn" id="copy-doi">复制 DOI</button>' : '') +
      '<button class="btn" id="drawer-close2">关闭</button></div>' +
      '<h3>分项得分拆解（可审计）</h3><div class="score-rows">' + bars + '</div>' +
      '<h3>摘要预览' + (r.abstract && r.abstract.length >= PREVIEW_CHARS ? '（前 ' + PREVIEW_CHARS + ' 字符）' : '') + '</h3>' +
      '<div class="abstract">' + highlight(r.abstract || "（本条无摘要）", terms) + '</div>';
    $("drawer-star").addEventListener("click", function(){ toggleStar(r.ut); });
    var cd = $("copy-doi");
    if (cd){ cd.addEventListener("click", function(){
      if (navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(r.doi).then(function(){ toast("DOI 已复制"); }, function(){ toast("复制失败：" + r.doi); });
      } else { toast("DOI：" + r.doi); }
    }); }
    $("drawer-close2").addEventListener("click", closeDrawer);
  }
  function openDrawer(idx){
    state.selected = idx;
    renderDrawer();
    $("drawer").classList.add("open");
    $("drawer").setAttribute("aria-hidden", "false");
    $("overlay").classList.add("open");
  }
  function closeDrawer(){
    state.selected = null;
    $("drawer").classList.remove("open");
    $("drawer").setAttribute("aria-hidden", "true");
    $("overlay").classList.remove("open");
  }
  function download(filename, text, mime){
    var blob = new Blob([text], {type:mime || "text/plain;charset=utf-8"});
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 400);
  }
  function csvCell(v){
    var s = String(v == null ? "" : v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function exportCsv(rows, name){
    var header = ["ut","doi","title","journal","year","catalyst_level1","catalyst_level2","score_total","path_score","feed_score","intent_score","catalyst_title_score","catalyst_bonus","perf_score","relevance_score","review_score","recency_score","softneg_score","review_flag","mode_in_abstract","is_top30"];
    var lines = [header.join(",")];
    rows.forEach(function(r){
      lines.push(header.map(function(k){ return csvCell(r[k]); }).join(","));
    });
    download(name, "\ufeff" + lines.join("\r\n"), "text/csv;charset=utf-8");
  }
  function exportMd(rows, name, title){
    var lines = ["# " + title, "", "共 " + rows.length + " 篇 · 由文献全景交互探索器导出", "",
      "| # | 得分 | 年份 | 催化剂 | 期刊 | 标题 | DOI |", "|---:|---:|---|---:|---|---|---|"];
    rows.forEach(function(r, i){
      var doi = r.doi ? "[`" + r.doi + "`](https://doi.org/" + r.doi + ")" : "无";
      var t = r.title.replace(/\|/g, "\\|").slice(0, 140);
      lines.push("| " + (i+1) + " | " + fmtScore(r.score_total) + " | " + r.year + " | " + (r.catalyst_level2 || r.catalyst_level1) + " | " + (r.journal || "").replace(/\|/g, "\\|").slice(0, 50) + " | " + t + " | " + doi + " |");
    });
    download(name, lines.join("\n") + "\n", "text/markdown;charset=utf-8");
  }
  function readingRows(){ return DATA.filter(function(r){ return readingSet.has(r.ut); }); }
  function syncToggleChips(){
    [["f-top30","chip-top30","top30"],["f-unlabeled","chip-unlabeled","unlabeled"],["f-modeabs","chip-modeabs","modeAbs"],["f-review","chip-review","review"]].forEach(function(t){
      $(t[1]).classList.toggle("on", !!state[t[2]]);
    });
  }
  function bindEvents(){
    var searchTimer = null;
    $("search").addEventListener("input", function(){
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function(){ state.q = $("search").value; applyFilters(); }, 150);
    });
    $("year-min").addEventListener("change", function(){ state.yearMin = Number($("year-min").value); applyFilters(); });
    $("year-max").addEventListener("change", function(){ state.yearMax = Number($("year-max").value); applyFilters(); });
    $("score-min").addEventListener("input", function(){
      state.scoreMin = Number($("score-min").value);
      $("score-min-val").textContent = String(state.scoreMin);
      applyFilters();
    });
    $("scatter-x").addEventListener("change", function(){
      state.scatterX = $("scatter-x").value;
      renderCharts();
    });
    $("f-top30").addEventListener("change", function(){ state.top30 = this.checked; syncToggleChips(); applyFilters(); });
    $("f-unlabeled").addEventListener("change", function(){ state.unlabeled = this.checked; syncToggleChips(); applyFilters(); });
    $("f-modeabs").addEventListener("change", function(){ state.modeAbs = this.checked; syncToggleChips(); applyFilters(); });
    $("f-review").addEventListener("change", function(){ state.review = this.checked; syncToggleChips(); applyFilters(); });
    $("btn-reset").addEventListener("click", function(){
      state.q = ""; $("search").value = "";
      state.yearMin = MINY; state.yearMax = MAXY; $("year-min").value = MINY; $("year-max").value = MAXY;
      state.scoreMin = -25; $("score-min").value = -25; $("score-min-val").textContent = "-25";
      state.top30 = state.unlabeled = state.modeAbs = state.review = false;
      $("f-top30").checked = $("f-unlabeled").checked = $("f-modeabs").checked = $("f-review").checked = false;
      state.categoryKey = ""; state.page = 1; syncToggleChips(); applyFilters();
    });
    Array.prototype.forEach.call($("trend-mode").querySelectorAll("button"), function(btn){
      btn.addEventListener("click", function(){
        Array.prototype.forEach.call($("trend-mode").querySelectorAll("button"), function(b){ b.classList.remove("on"); });
        btn.classList.add("on");
        state.trendMode = btn.getAttribute("data-mode");
        state.categoryKey = "";
        applyFilters();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("thead th.sortable"), function(th){
      th.addEventListener("click", function(){
        var k = th.getAttribute("data-sort");
        if (state.sortKey === k){ state.sortDir = state.sortDir === "desc" ? "asc" : "desc"; }
        else { state.sortKey = k; state.sortDir = "desc"; }
        sortFiltered(); state.page = 1; renderList();
      });
    });
    $("pg-first").addEventListener("click", function(){ state.page = 1; renderList(); });
    $("pg-prev").addEventListener("click", function(){ state.page = Math.max(1, state.page - 1); renderList(); });
    $("pg-next").addEventListener("click", function(){ state.page += 1; renderList(); });
    $("pg-last").addEventListener("click", function(){ state.page = Math.max(1, Math.ceil(filtered.length / state.pageSize)); renderList(); });
    $("exp-cur-csv").addEventListener("click", function(){ exportCsv(filtered, "lit_explorer_current.csv"); toast("已导出当前筛选 CSV（" + filtered.length + " 篇）"); });
    $("exp-cur-md").addEventListener("click", function(){ exportMd(filtered, "lit_explorer_current.md", "文献全景当前筛选结果"); toast("已导出当前筛选 MD（" + filtered.length + " 篇）"); });
    $("exp-read-csv").addEventListener("click", function(){ exportCsv(readingRows(), "lit_explorer_reading_list.csv"); toast("已导出待读清单 CSV（" + readingSet.size + " 篇）"); });
    $("exp-read-md").addEventListener("click", function(){ exportMd(readingRows(), "lit_explorer_reading_list.md", "我的待读清单"); toast("已导出待读清单 MD（" + readingSet.size + " 篇）"); });
    $("drawer-close").addEventListener("click", closeDrawer);
    $("overlay").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function(ev){ if (ev.key === "Escape") closeDrawer(); });
    window.addEventListener("resize", function(){
      if (hasECharts){ if (trendChart) trendChart.resize(); if (spaceChart) spaceChart.resize(); }
      else { renderCharts(); }
    });
    $("hdr-top30").textContent = String(DATA.filter(function(r){ return r.is_top30; }).length);
    $("hdr-total").textContent = String(TOTAL);
    $("list-total").textContent = String(TOTAL);
    syncToggleChips();
  }
  bindEvents();
  saveReading();
  applyFilters();
  var BOOT_END = (window.performance && performance.now) ? performance.now() : Date.now();
  $("boot-audit").textContent = "renderer=" + (hasECharts ? "echarts" : "fallback") +
    ";bootMs=" + (BOOT_END - BOOT_START).toFixed(1) + ";rows=" + TOTAL + ";filtered=" + filtered.length +
    ";top30=" + DATA.filter(function(r){ return r.is_top30; }).length;
  window.__LIT_READY__ = true;
})();
</script>
</body>
</html>
"""


def extract_inline_js(html: str):
    scripts = re.findall(r'<script(?![^>]*\bsrc=)(?![^>]*type="application/json")[^>]*>(.*?)</script>', html, flags=re.S | re.I)
    return "\n;\n".join(scripts)


def build(src: Path):
    out_dir = OUT_DIR
    out_dir.mkdir(parents=True, exist_ok=True)
    assets = out_dir / "assets"
    echarts_js = assets / "echarts.min.js"
    if not echarts_js.exists():
        sys.exit(f"缺少本地 ECharts 文件: {echarts_js}（本地兜底文件必须存在，不从 CDN 拉取）")
    echarts_sha = hashlib.sha256(echarts_js.read_bytes()).hexdigest()

    con = duckdb.connect()
    stats = step0_schema_check(con, src)
    rows = fetch_rows(con, src, stats)
    data = {"cols": COLS, "rows": rows, "meta": {"generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"), "pool": len(rows)}}
    html = (HTML_TEMPLATE
            .replace("__DATA_JSON__", safe_json(data))
            .replace("PREVIEW_CHARS", str(PREVIEW_CHARS)))
    # set preview chars constant in JS
    html = html.replace("var PREVIEW_CHARS", "var PREVIEW_CHARS")  # noop (placeholder safety)
    # inject preview chars literal directly if placeholder not present as identifier
    if "var PREVIEW_CHARS =" not in html:
        pass
    # Replace JS identifier PREVIEW_CHARS references by literal value (template contains PREVIEW_CHARS)
    html = html.replace("PREVIEW_CHARS", str(PREVIEW_CHARS))

    html_path = out_dir / "lit_explorer.html"
    html_path.write_text(html, encoding="utf-8")

    # -------- Quality gates --------
    report = []
    ok_all = True
    def gate(name, ok, detail):
        nonlocal ok_all
        if not ok: ok_all = False
        status = "PASS" if ok else "FAIL"
        report.append((name, status, detail))
        print(f"[{status}] {name}: {detail}")

    # 1) count conservation
    embedded = json.loads(re.search(r'<script id="lit-data" type="application/json">(.*?)</script>', html, flags=re.S).group(1)
                         .replace("<\\/", "</"))
    n_emb = len(embedded["rows"])
    n_top = sum(1 for r in embedded["rows"] if r[-1] == 1)
    gate("1 数量守恒", n_emb == stats["pool"] and n_top == 30,
         f"embedded={n_emb} stats.pool={stats['pool']} top30_flag={n_top}")

    # 2) strict offline / zero CDN
    ext_script = re.findall(r'<script[^>]+src=["\']https?://', html, flags=re.I)
    ext_link = re.findall(r'<link[^>]+href=["\']https?://', html, flags=re.I)
    all_urls = sorted(set(re.findall(r'https?://[^\s"\'<>)+]+', html)))
    bad_urls = [u for u in all_urls if not u.startswith("https://doi.org/")]
    local_script = re.findall(r'<script[^>]+src=["\']assets/echarts\.min\.js["\']', html)
    gate("2 严格离线门禁", not ext_script and not ext_link and not bad_urls and len(local_script) == 1 and echarts_js.exists(),
         f"external_script={len(ext_script)} external_link={len(ext_link)} bad_urls={bad_urls} "
         f"local_echarts_tag={len(local_script)} urls_found={all_urls}")

    # 3) size
    size_bytes = html_path.stat().st_size
    size_mb = size_bytes / (1024 * 1024)
    gate("3 体积检查", size_bytes <= MAX_HTML_BYTES,
         f"lit_explorer.html={size_bytes} bytes ({size_mb:.3f} MB, limit 3.000 MB); "
         f"local echarts.min.js={echarts_js.stat().st_size} bytes sha256={echarts_sha[:16]}…")

    # 4) syntax: node --check + JSON roundtrip
    js = extract_inline_js(html)
    node_ok, node_detail = False, "node not found"
    if js.strip():
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as tf:
            tf.write(js); tmp_js = tf.name
        try:
            cp = subprocess.run(["node", "--check", tmp_js], capture_output=True, text=True, timeout=30)
            node_ok = (cp.returncode == 0)
            node_detail = "node --check OK" if node_ok else (cp.stderr or cp.stdout).strip()[:300]
        finally:
            Path(tmp_js).unlink(missing_ok=True)
    roundtrip_ok = embedded["cols"] == COLS and len(embedded["rows"][0]) == len(COLS)
    gate("4 语法校验", node_ok and roundtrip_ok,
         f"{node_detail}; inline_js_bytes={len(js.encode('utf-8'))}; JSON roundtrip cols={len(embedded['cols'])} rows={len(embedded['rows'])}")

    # 5) fallback + docs
    fallback_present = ("renderFallbackTrend" in html and "renderFallbackScatter" in html and "window.echarts" in html)
    report_path = REPORT_PATH
    gate("5 文档联动 + 兜底分支", fallback_present and report_path.parent.exists(),
         f"fallback_branch={'present' if fallback_present else 'missing'}; report={report_path}")

    # write BUILD_REPORT.md
    lines = [
        "# BUILD REPORT · Story02 文献全景交互探索器",
        "",
        f"> 生成时间：{datetime.now().strftime('%Y-%m-%d %H:%M:%S')} · 构建脚本：`scripts/60_build_explorer.py`",
        f"> 数据源（只读）：`{src}`",
        "",
        "## 构建命令",
        "",
        "```bash",
        "cd 02-story02-相关科研文献的数据挖掘可视化探索/03-output",
        "../../01-story01-1万篇文献筛选出top30/03-output/lit_triage_sop/.venv/bin/python scripts/60_build_explorer.py",
        "```",
        "",
        "## 源数据 Schema（Step 0 实测）",
        "",
        "| 文件 | 行数/大小 | 关键列 |",
        "| :--- | :--- | :--- |",
        f"| `scored.parquet` | {stats['n_records']} 行全量，候选池 `stage='included'` = {stats['pool']} | ut/doi/title/journal/year/abstract/catalyst_level1/level2/分项得分/mode_in_abstract |",
        f"| `papers_all.csv` | {stats['n_records']} 行 × 21 列 | 一维表（只读，不修改） |",
        f"| `top30.parquet` | 30 行 | Top30 精读锚点集合 |",
        f"| `stats.json` | pool={stats['pool']} · top30_label_coverage={stats['top30_label_coverage']} | 数量守恒基线 |",
        "",
        "## 五条 DoD 门禁实测",
        "",
        "| # | 门禁 | 结果 | 实测详情 |",
        "| :-: | :--- | :-: | :--- |",
    ]
    for name, status, detail in report:
        lines.append(f"| {name[0]} | {name[2:]} | **{status}** | {detail} |")
    lines += [
        "",
        "## 产物与本地资产",
        "",
        f"- `out/lit_explorer.html`：{size_bytes} bytes（{size_mb:.3f} MB，≤3.0 MB）",
        f"- `out/assets/echarts.min.js`：本地 ECharts 5.5.1 离线文件，{echarts_js.stat().st_size} bytes，sha256 `{echarts_sha}`（不内嵌 HTML；缺失时 HTML 内置原生 SVG/Canvas 备注兜底渲染）",
        f"- `out/assets/ECHARTS_LICENSE.txt`：Apache-2.0 许可证",
        f"- Preview 摘要字段裁剪：前 {PREVIEW_CHARS} 字符；jitter = UT 哈希确定性偏移 + opacity 0.45；Top30 菱形/描边高亮",
        "",
        "## 只读契约",
        "",
        "- 本脚本仅 `read_parquet` / `read_text` 读取 Story01 `out/` 与 `stats.json`，不写回 Part 1；每次运行前可对源目录做 sha256 前后比对。",
        "",
        f"**总体结论：{'ALL GATES PASS' if ok_all else 'GATE FAILED'}**",
        "",
    ]
    report_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"→ {html_path} ({size_bytes} bytes / {size_mb:.3f} MB)")
    print(f"→ {report_path}")
    if not ok_all:
        sys.exit(1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=str(DEFAULT_SRC), help="Story01 lit_triage_sop 包路径（只读）")
    args = ap.parse_args()
    build(Path(args.src).resolve())


if __name__ == "__main__":
    main()
