# BUILD REPORT · Story02 文献全景交互探索器

> 生成时间：2026-12-19 17:53:17 · 构建脚本：`scripts/60_build_explorer.py`
> 数据源（只读）：`01-story01-1万篇文献筛选出top30/03-output/lit_triage_sop`

## 构建命令

```bash
cd 02-story02-相关科研文献的数据挖掘可视化探索/03-output
../../01-story01-1万篇文献筛选出top30/03-output/lit_triage_sop/.venv/bin/python scripts/60_build_explorer.py
```

## 源数据 Schema（Step 0 实测）

| 文件 | 行数/大小 | 关键列 |
| :--- | :--- | :--- |
| `scored.parquet` | 10078 行全量，候选池 `stage='included'` = 4125 | ut/doi/title/journal/year/abstract/catalyst_level1/level2/分项得分/mode_in_abstract |
| `papers_all.csv` | 10078 行 × 21 列 | 一维表（只读，不修改） |
| `top30.parquet` | 30 行 | Top30 精读锚点集合 |
| `stats.json` | pool=4125 · top30_label_coverage=30/30 | 数量守恒基线 |

## 五条 DoD 门禁实测

| # | 门禁 | 结果 | 实测详情 |
| :-: | :--- | :-: | :--- |
| 1 | 数量守恒 | **PASS** | embedded=4125 stats.pool=4125 top30_flag=30 |
| 2 | 严格离线门禁 | **PASS** | external_script=0 external_link=0 bad_urls=[] local_echarts_tag=1 urls_found=['https://doi.org/'] |
| 3 | 体积检查 | **PASS** | lit_explorer.html=2703477 bytes (2.578 MB, limit 3.000 MB); local echarts.min.js=1030855 bytes sha256=e84270bd0cd5bdf6… |
| 4 | 语法校验 | **PASS** | node --check OK; inline_js_bytes=29120; JSON roundtrip cols=24 rows=4125 |
| 5 | 文档联动 + 兜底分支 | **PASS** | fallback_branch=present; report=02-story02-相关科研文献的数据挖掘可视化探索/03-output/BUILD_REPORT.md |

## 产物与本地资产

- `out/lit_explorer.html`：2703477 bytes（2.578 MB，≤3.0 MB）
- `out/assets/echarts.min.js`：本地 ECharts 5.5.1 离线文件，1030855 bytes，sha256 `e84270bd0cd5bdf60fefc26d00c2a391cb2e81f4d26a7a9ee16185a54773a3cf`（不内嵌 HTML；缺失时 HTML 内置原生 SVG/Canvas 备注兜底渲染）
- `out/assets/ECHARTS_LICENSE.txt`：Apache-2.0 许可证
- Preview 摘要字段裁剪：前 360 字符；jitter = UT 哈希确定性偏移 + opacity 0.45；Top30 菱形/描边高亮

## 只读契约

- 本脚本仅 `read_parquet` / `read_text` 读取 Story01 `out/` 与 `stats.json`，不写回 Part 1；每次运行前可对源目录做 sha256 前后比对。

## 运行时验证（2026-12-19 17:53，Chrome headless）

| 项 | 本地 ECharts（`out/assets/echarts.min.js`） | 兜底（复制 HTML 到无 assets 临时目录） |
| :--- | :--- | :--- |
| 渲染器 | `echarts`（canvas×2，`_echarts_instance_` 存在） | `fallback`（原生 Canvas×2） |
| 初始命中/总池 | 4125 / 4125 · Top30 30 | 4125 / 4125 · Top30 30 |
| 冷启动耗时（页面内测量） | ~102 ms（<500 ms） | ~35 ms |
| 交互回归：搜索 `In2O3` → 开跨路径 → 重置 → 点行开抽屉 → 收藏 → 仅看 Top30 | 270 → 20 → 4125 → drawer open/title/10 分项条 → 待读 1 → 30，`done=OK` | 同上，`done=OK` |

> 详细原始输出见 Story 目录 `addendum_*_explorer-gates.txt`。

**总体结论：ALL GATES PASS**
