# Plan · 文献整理 SOP 教案：ciw → 一维表 → 打分排序 → Top30 待下载清单（CO2 加氢制甲醇示例）

> 历史版本：v1 为首版，无历史版本。
> Supersession：无。

## First Principle

一万篇文献不能「整包丢给 AI」，但也不能「人眼逐篇过」。可教的解法是把学生的一次性劳动拆成三级漏斗：**机器可解释的规则做召回（宽）→ 加权打分做排序（窄）→ LLM 只对短名单做语义复核（贵的地方只花 3% 的钱）→ 人只做最后的 30 篇确认**。SOP 的价值不在脚本，而在每一级都留下「为什么进、为什么出」的证据，使结论可复查、可迁移到下一个课题。

## Intent Baseline（业务基准意图）

- 「对于 …/demo01-文献整理与分类 我准备为 ai-for-mat-science 做一个 demo 样例，如何使用 AI 辅助学生进行科研调研」（需求方，2026-12-13 16:2x）
- 「里面 ciw 其实是文本文件，我要先转为 csv，一维表」（同上）
- 「根据 文献整理问题.md 看看如何提炼出目标文档（可以采用打分制，根据标题、摘要等等信息，打分，得分靠前的排前面），然后，推荐 top30 值得下载的文章」（同上）
- 「目前产出是一份 sop 教案，已经利用这份 sop，如何处理导出的 ciw（根据 文献整理问题.md）打成目标」（需求方，2026-12-13 16:3x，追加定调：**主交付物是 SOP 教案，脚本与数据是教案的可执行附件**）
- 用户原始诉求（imported 素材）：`ai4s/demo01-文献整理与分类/文献整理问题.md`——课题＝CO2 加氢制甲醇；检索式保证查全但引入噪声；希望「先剔除不是制甲醇的文献，再按图 1 的催化剂类型分类」。

## Target

产出一份**学生可直接照做的 SOP 教案**（中文，无编程基础可执行），配套三个仅用 Python 标准库的脚本与一份样例产出，端到端跑通：

```
11 个 .ciw（10 078 条 WoS 记录）
  → papers_all.csv（10 078 行一维表）
  → 召回闸门 + 硬排除（→ ~3 000 条候选，excluded.csv 留证）
  → 加权打分排序（分项列可审计）
  → LLM 语义复核短名单 300 条（教案内提供 prompt 与成本账）
  → 人工确认 → top30_download_list.md / .csv（含 DOI、期刊、入选理由）
```

**非目标（本轮不做）**：不做 PDF 全文解析、不做 WoS 重新检索、不做催化剂类目的自动分类型（仅给规则标签 + 人工核对）、不改动 lesson03 现有讲义与演示页面。

## 数据事实勘验（2026-12-13 实测，脚本 `grep`/Python 逐文件核对）

| 事实 | 数值 | 对方案的影响 |
| :--- | :--- | :--- |
| `.ciw` 文件数 | 11（10×1000 + 78） | 批处理需按 `ER` 分块，不能按行读 |
| 记录块 / 唯一 UT | 10 089 / **10 078** | 头部有 11 个空块，必须按 UT 去重（教案第 1 步的判据） |
| 唯一 DOI | 9 674（3 组重复 DOI，401 条无 DOI） | 去重主键用 UT，DOI 只作参考 |
| 字段覆盖 | TI/AB/SO/PY/DI/AU/UT 齐全；**无 DE/ID 关键词字段**，无 LA 语种字段 | 打分只能用题名+摘要+期刊+年份，教案须写明此局限 |
| 摘要缺失 | 207 条（另 9 条 <200 字符） | 「无摘要」不可当作「不相关」，走 uncertain 通道 |
| 摘要长度 | 中位 1 298 字符，p75 1 557，max 4 890 | 全量喂 LLM 的成本账有了依据 |
| `TC`（被引） | **10 078 条全为 0** | 导出未勾选引用次数 → 放弃「按引用排序」，改为可选在线补 Crossref |
| `PT` 类型 | J 9 756 / C 269 / S 53，**无 R（综述）** | 综述只能靠题名启发式（review/advances/progress/perspective） |
| 年份跨度 | 1987–2027 | 打分含「近 5 年加权」需按导出日锚定，不用 `today()` |
| 题名含 methanol | 8 274 条 | 话题词单用等于没筛，必须双 Topic 合取 + 负向词 |
| 粗口径闸门命中 | 2 988 条（多阶段实测） | 与 LLM 全量方案对比的成本基线 |

## 三级漏斗设计（SOP 主线）

```mermaid
flowchart TD
  A["11 个 .ciw（10 078 条）"] --> B["第 1 步 ciw → papers_all.csv 一维表"]
  B --> C["第 2 步 把检索意图写成判据<br/>Topic1 主题词 / Topic2 体系词 / 排除词 / 催化剂标签"]
  C --> D["第 3 步 硬排除 + 召回闸门<br/>3 000 条候选 + excluded.csv"]
  D --> E["第 4 步 加权打分（分项列）<br/>标题权重 > 摘要权重"]
  E --> F["第 5 步 短名单 300 条 → LLM 语义复核"]
  F --> G["第 6 步 人工确认 → Top30 下载清单"]
  G --> H["第 7 步 质检归档 + 复现命令"]
  D -.-> X["误杀抽查 40 条"]
  E -.-> Y["金标准 40 篇校准权重"]
```

### 第 3 步 判据（写入脚本常量，可改）

- **硬排除（题名命中即出局，进 `excluded.csv` 并记原因）**：`methanol oxidation|electro-?oxid|electrocatalys|DMFC|direct methanol fuel|fuel cell|biodiesel|methanol crossover|pervaporation|methanol permeation|steam reforming|autothermal reforming|combustion|engine|ignition|methanol-to-olefin|MTO|formaldehyde`
- **召回闸门（须同时满足）**：① 题名或摘要含 `methanol`；② 题名或摘要含 Topic2 体系词（`syngas|syn-?gas|synthesis gas|water[- ]gas|CO2 hydrogenation|CO hydrogenation|CO/CO2|CO2-rich|coal-derived|carbon dioxide`）；③ 未命中硬排除。摘要缺失者以题名判定，并标 `confidence=uncertain`。

### 第 4 步 打分（初值；本轮用 40 篇金标准校准，权重写进脚本顶部常量）

| 维度 | 判据 | 分值 |
| :--- | :--- | ---: |
| Topic2 体系词 | 题名命中 / 仅摘要命中 | +30 / +10 |
| 甲醇合成意图 | 题名含 `methanol synthesis|production|formation|selectivity|yield|to methanol` | +25 |
| 反应路径 | 题名同时含 `CO2|CO` 与 `hydrogenation` | +20 |
| 催化剂题名 | 题名含 `catalyst` | +8 |
| 催化剂体系 | 命中图 1 词表（`Cu/ZnO|Cu-ZnO|ZnO/ZrO2|In2O3|Ga2O3|Pd/ZnO|Pd-Ga|bimetallic|Ni-Ga|Co-Cu|Pd-Cu|Au-Cu` 等），同时写入 `catalyst_family` 列 | +12 |
| 性能指标 | 摘要含 `selectivity|yield|space-time yield|GHSV` | +6 |
| 综述加分 | 题名/PT 启发式命中 | +10 |
| 时效 | `PY >= 2020` | +5 |
| 负向（非硬排除类） | 摘要命中 `methanol oxidation|fuel cell|biodiesel` 等 | −25 |
| 引用量 | `TC` 全为 0，本轮跳过；教案给在线补数方案 | 0 |

输出 `papers_scored.csv` 必须保留 `score_total` 与每一分项列 + `matched_terms` 字符串，任何人可手算复核。

### 第 5 步 LLM 复核（成本账，SOP 必含）

- 只取打分排序前 300 条（约全量的 **3%**），每条只给题名 + 摘要前 1 200 字符。
- 估算：300 × 1.5k 字符 ≈ 45 万字符 ≈ 15 万输入 token；若全量 10 078 条则约 500 万 token（约 33 倍）。这是「不能整包丢给 AI」的量化论证。
- 输出严格 JSON：`{ut, decision: include|exclude|uncertain, catalyst_family, evidence_quote, reason}`；`evidence_quote` 必须摘自原文，缺失即判 uncertain。
- 教案附 prompt 模板与「模型换了怎么办」一节：判据写死、prompt 可换，抽检 30 条算一致性。

## File Changes

**Story 证据（本仓，新增）**
- `docs/plan/202612/story_20261213_1634_methanol-literature-triage-sop/plan_20261213_163403_methanol-literature-triage-sop_v1.md`（本文件）

**教案与脚本（`ai-for-mat-science` 仓，新增，P0 后开工）**

| 路径 | 内容 |
| :--- | :--- |
| `lesson03/demos/04_literature_triage/README.md` | **SOP 教案正文**（主交付物）：适用场景、7 步操作、每步判据/命令/预期输出、质检清单、迁移到其他课题需替换的 6 个变量、8 条常见坑 |
| `lesson03/demos/04_literature_triage/prompts/screening_prompt.md` | LLM 复核 prompt + JSON schema + 抽检方法 |
| `lesson03/scripts/ciw_to_csv.py` | `.ciw` → `papers_all.csv`（标准库 `re`+`csv`，UTF-8-BOM，UT 去重，缺失留空） |
| `lesson03/scripts/screen_literature.py` | 硬排除 + 闸门 + 打分 + 生成 `excluded.csv` / `papers_scored.csv` / `top30_download_list.md` |
| `lesson03/scripts/check_triage_outputs.py` | 质检：行数守恒、UT 唯一、分数可复算、Top30 零硬排除 |
| `lesson03/demos/04_literature_triage/data/` | 样例产出：`top30_download_list.md`、`top30.csv`、`stats.json`、`papers_all.csv.gz`（全量压缩）、`sample_40_gold.csv`（人工标注校准集） |
| `lesson03/demos/04_literature_triage/原始数据说明.md` | 说明 11 个 ciw 的来源、检索式、导出日期、为何不入库（20 MB）及获取方式 |
| `lesson03/demos/README.md` | 追加 1 行入口链接（唯一改动既有文件） |

**不入库**：`ai4s/demo01-文献整理与分类/*.ciw` 原件（20 MB，学生自行从 WoS 导出）；全量 `papers_all.csv`（约 14 MB，改为 `.csv.gz` 入库 + 脚本 `--full` 可再生成）。

## 交付物字段定义（第 1 步的「一维表」，17 列）

`ut, doi, title, authors_first, authors_count, journal, year, volume, issue, pages, doc_type, wos_index, times_cited, abstract, abstract_len, source_file, row_no`

规则：多值字段用 `; ` 连接；缺失一律留空字符串（**禁止写 0 或 N/A**，避免后续误统计）；`abstract` 保留原文不截断（Excel 单元格上限 32 767 字符，实测 max 4 890，安全）。

## 验收标准（质检门，全部通过才算完成）

| 编号 | 判据 | 命令/方法 |
| :--- | :--- | :--- |
| Q1 | `papers_all.csv` 行数 = 10 078 = 唯一 UT 数 | `check_triage_outputs.py` |
| Q2 | 无空 `ut`/`title`；`doi` 空值保留（401 条） | 同上 |
| Q3 | 打分可复算：连跑两次 `sha256` 一致 | 同上 |
| Q4 | `top30` 中硬排除命中 = 0 | 同上 |
| Q5 | Top30 人工核验 ≥27 篇确属「CO2/CO 加氢制甲醇」主题（≥90%） | 人工逐条看题名+摘要首句，结果记入教案「实例核验」 |
| Q6 | 40 篇金标准上，规则分排序的 precision@30 记录在案（不达标则调权重并留 v2 记录） | `sample_40_gold.csv` 对照 |
| Q7 | `excluded.csv` 随机抽 40 条，误杀率 ≤10% | 人工抽查表 |
| Q8 | 学生视角可执行：新机器上按教案从 `ciw` 跑到 `top30`，仅用 `python3`（3.14 实测可用，无第三方依赖） | 干净目录试跑 |

## State Transition

- **Before**：学生手握 10 078 条 ciw，无结构化表、无排序依据，只能人工逐篇看；「丢给 AI」在成本与幻觉上均不可行。
- **After**：一份 7 步 SOP + 3 个可执行脚本 + 一份 Top30 下载清单；筛选过程留 `excluded.csv` 与分项得分，任何一步可复算、可抽查、可迁移到下一课题。

## Impact Radius

- `ai-for-mat-science`：新增 1 个 demos 子目录 + 3 个 scripts + 1 行 `demos/README.md` 入口；**不改**任何既有讲义正文、不改 `lesson03/data` 既有文件、不动网页演示资产。
- 本仓：新增 1 个 Story 目录（本 plan），后续附 `audit_*.md`。
- 高危区（资金/Auth/全局状态机/Infra）：**零涉及**。变更分级 Track B（文档 + 只读脚本 + 新增数据）。
- 原始数据：`ai4s/demo01-文献整理与分类/*.ciw` **只读**，不移动不改名。

## Risk Assessment

| 风险 | 影响 | 缓解 |
| :--- | :--- | :--- |
| 硬排除词误杀（如综述题名带 "fuel cell" 却讲甲醇合成） | 漏掉好文献 | `excluded.csv` 留证 + Q7 抽查；硬排除只作用于题名，不作用于摘要 |
| 无摘要 207 条被静默丢弃 | 系统性偏差 | 强制标 `uncertain`，单独列 `uncertain.csv`，不进 Top30 但提示人工看题名 |
| `TC` 全 0 导致「按影响力排序」幻觉 | 结论失真 | 教案明写「本导出无引用数据」，给出 Crossref 补数可选项，不默认启用 |
| 打分权重靠直觉 | 排序不可信 | 40 篇金标准校准 + 权重入脚本常量 + v2 记录调整理由 |
| LLM 复核编造证据 | 引入幻觉文献 | 强制 `evidence_quote` 原文摘录，缺失即 uncertain；抽检 30 条一致性 |
| 20 MB 原件进 git | 仓库膨胀 | 原件不入库，入库仅 `.csv.gz` + 说明 |
| 回滚 | — | 删除新增目录 + 回退 `demos/README.md` 1 行，`git revert` 秒级 |

## 执行阶段（P0 经审核后开始）

| 阶段 | 内容 | 预计 |
| :--- | :--- | :--- |
| P0 | 落盘本 plan，等需求方审核（含下方 3 个待确认项） | 本轮完成 |
| P1 | `ciw_to_csv.py` + Q1/Q2 质检；产出 10 078 行一维表 | 0.5 h |
| P2 | `screen_literature.py`（判据 + 打分）+ `excluded.csv` + Q7 抽查 | 1 h |
| P3 | 40 篇金标准标注 → 校准权重 → Top30 清单（Q4/Q5/Q6） | 1 h |
| P4 | SOP 教案正文 + prompt 模板 + `check_triage_outputs.py` + 干净目录试跑（Q8） | 1.5 h |
| P5 | `audit_*.md` 落盘、`demos/README.md` 加 1 行、提交 | 0.3 h |

## 待确认项（阻断后续施工，请需求方裁决）

**D1 · 教案落点**
- A（推荐）：`ai-for-mat-science/lesson03/demos/04_literature_triage/`，属第三课「文献检索」延伸，只在 `demos/README.md` 加 1 行入口。
- B：独立顶层 `ai-for-mat-science/demos/literature-triage/`，与 lesson 解耦，但破坏现有 lesson 组织。
- C：只放 `ai4s/demo01-文献整理与分类/`（不入课程仓），当下最快，但学生拿不到、不成教案。

**D2 · 是否需要网页交互表**
- A（推荐）：本轮不做，纯 SOP + CSV/Markdown，学生用 Excel 即可，交付最快、维护成本最低。
- B：加一个 `index.html`（本地无 CDN，可排序、看分项得分），与既有 demos 风格一致，但多 0.5–1 h 且要维护前端资产。

**D3 · 催化剂分类做到什么深度**
- A（推荐）：只打规则标签 `catalyst_family`（Cu-based / Pd-based / Bimetallic / Other），Top30 附标签，人工核对；不做 200 篇统计图复现。
- B：额外对全量候选做标签统计，产出「本数据集 vs 图 1（2006–2016，200 篇）」分布对照表，教学价值高但需人工核验样本量。

---

## 附录：现场证据（2026-12-13 16:28–16:34）

```text
# 记录块统计
savedrecs1..10.ciw = 1000 blocks each; savedrecs11.ciw = 78 → 10 078 唯一 UT / 10 089 块
# 字段覆盖（出现次数）
TI 10078 · AB 9882 · SO 10078 · PY 10078 · DI 9677 · UT 10078 · TC 10078（值全为 0）· PT 10078
# 关键词字段 DE/ID：不存在（导出未勾选）
# 摘要长度：min 45 / p25 1 037 / median 1 298 / p75 1 557 / max 4 890
# 年份：1987–2027
# 跑通环境：python3 3.14.3，无 pandas/duckdb（→ 脚本只能依赖标准库）
# 粗口径闸门命中 2 988 条；题名硬排除命中 121 条
```

## Ref

- 用户素材：`ai4s/demo01-文献整理与分类/文献整理问题.md`、`催化剂分类.png`（Cu 79% / Pd 11.5% / Bimetallic 9.5%，含 ZnO、ZrO2、Al2O3、Ga2O3 等二级分支）
- 课程仓既有范式：`ai-for-mat-science/lesson03/scripts/search_literature_demo.py`（仅标准库、离线优先、缺失值不写 0）、`lesson03/3.2_data_mining.md`（输入/输出拆解教学法）
- 仓内规范：`AGENTS.md`（CDCA 扩展区）、`docs/audit_traps/README.md`（台账格式）
