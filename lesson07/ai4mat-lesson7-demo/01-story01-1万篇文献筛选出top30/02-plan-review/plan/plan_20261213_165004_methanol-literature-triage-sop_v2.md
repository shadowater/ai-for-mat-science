# Plan v2 · 文献整理 SOP 教案：ciw → 一维表 → 打分 → Top30（CO2 加氢制甲醇示例）

> 历史版本：→ [v1](plan_20261213_163403_methanol-literature-triage-sop_v1.md)（2026-12-13 16:34:03）
> Supersession：**v2 全量取代 v1**，v1 仅作留档；本轮吸收 GLM 审核 R1–R11 与需求方对 D1/D2/D3 的裁决。

## First Principle

一万篇文献既不能整包丢给 AI（贵且幻觉），也不该人眼逐篇过（不可行）。可教的解法是把学生的一次性劳动拆成四级漏斗：**规则做召回 → 打分做排序 → LLM 只碰短名单 3% → 人只确认 30 篇**。SOP 的价值不在脚本，而在每一级都留下「进/出 + 理由」的证据，使结论可复算、可抽查、可迁移。**凡是没被记录的淘汰，都等于数据丢失。**

## Intent Baseline（业务基准意图，含审计锚点）

| 时间 | 来源 | 意图 |
| :--- | :--- | :--- |
| 2026-12-13 16:2x | 需求方（v1 指令） | 为 ai-for-mat-science 做 demo 样例：ciw→csv 一维表→按 `文献整理问题.md` 打分→Top30 |
| 2026-12-13 16:34:03 | `plan_..._v1.md` 落盘时间 | v1 骨架与事实勘验 |
| 2026-12-13 16:41:48 | `review_..._plan-review.md`（GLM） | 有条件放行；R1–R11 |
| 2026-12-13 16:3x（精确值缺失，以审核文件为锚） | 需求方追加 | **产出主交付物是 SOP 教案，脚本与数据是教案的可执行附件** |
| 2026-12-13 16:5x | 需求方本轮指令 | D1=放 demo01 新子文件夹；D2=xlsx 出、parquet+DuckDB 中间；D3=由我绝断；pip/uv 用国内源 |
| 导入素材 | `文献整理问题.md` | 课题＝CO2 加氢制甲醇；查全式检索引入噪声；诉求＝先剔非制甲醇、再按图 1 分催化剂类 |

## Target

一份**学生可照做的 SOP 教案**（主交付物）+ 一套 DuckDB/parquet 管道 + 一份 Top30 下载清单（xlsx）：

```
11 个 .ciw（10 078 条）
 └─10_ciw_to_csv.py         → papers_all.csv（10 078 行一维表，21 列）
 └─20_load_to_duckdb.py     → papers.parquet（带守卫断言）
 └─30_screen_score.sql      → scored.parquet + excluded.parquet（stage 全留证）
 └─(人/LLM 复核 300 条)     → llm_out/batch_*.jsonl
 └─40_export.py             → top30.xlsx + top30.md + stats.json
 └─50_check.py              → Q1–Q9 全绿
```

**非目标**：不做 PDF 全文解析；不重新检索 WoS；不做图 1 的统计图复现；不改 `ai-for-mat-science` 仓任何文件（D1 裁决后本轮零改动）。

## 三个待决项的裁决落点

- **D1 = 需求方裁决：落 `ai4s/demo01-文献整理与分类/` 下新子文件夹 `lit_triage_sop/`。** 理由：数据与教案同处一目录，学生拿到的是一整个可拷走的包；该目录不在任何 git 仓内，20 MB 原件与全量 CSV 无需做入库裁剪（v1 的 `.csv.gz` 妥协取消）。
- **D2 = 需求方裁决：中间 parquet + DuckDB，最终 xlsx（不做网页）。** 因此 R6 的「index.html 入口」本轮**作废**，改为 README 双入口 + xlsx 多 sheet；网页表留待 Phase 6 assess 再议。
- **D3 = 我的绝断（依据 `文献整理问题.md` 原文诉求）**：
  > 原文是「先筛选出不是制甲醇反应的文献，**之后按照下面这张图的分类方式，把文献按照其所使用的催化剂进行分类**」——分类是并列主需求，不是加分项。故：**候选池全覆盖打 level1+level2 标签，Top30 必须 100% 带标签**；图 1 的统计图不复现（样本口径不同：2006–2016 手工筛 200 篇 vs 本池规则筛 4 068 篇，直接对比会误导），改为输出池内 level1 分布计数表作附录并标注不可比；**新增 `In2O3` 作为图 1 之外的显式扩展类目**（图 1 无此分支，但 2020s 文献大量使用，不设会导致 Top30 大面积空标签），标 `beyond_fig1=true`。
  > 实测支撑：v0.1 词表在池内只覆盖 50.7%（2 058/4 057），Top30 有 2 条空标签 → 词表必须扩别名（CZA/CuZnAl/铜锌、元素对×分隔符生成），并保留 `unlabeled` 兜底桶抽样解释（多为 TEA/过程模拟/机理综述类，本身无催化剂名）。

## 数据事实勘验 v2（2026-12-13 16:28–16:50 实测）

| 事实 | 数值 | 方案影响 |
| :--- | :--- | :--- |
| 文件 / 记录块 / 唯一 UT | 11 / 10 089 / **10 078** | 头部 11 个空块 → 按 `UT` 去重，去重数必须入 Q1 |
| 唯一 DOI | 9 674（3 组重复，401 条无 DOI） | 主键用 UT；DOI 只作展示与外链 |
| 字段 | TI/AB/SO/PY/DI/AU/UT 齐；**无 DE/ID 关键词、无 LA** | 打分只用题名+摘要+期刊+年份（局限写进教案） |
| 摘要缺失 | **196** 条（唯一记录口径）；<200 字符 9 条 | 「无摘要」≠「不相关」，走 `confidence=uncertain` |
| 摘要长度 | min 45 / 中位 1 298 / p75 1 557 / max 4 890 | Excel 单元格上限 32 767，安全 |
| `TC` 被引 | **10 078 条全为 0** | 导出未勾选引用次数 → 放弃按引用排序，教案给 Crossref 补数选项（不默认启用） |
| `PT` | J 9 756 / C 269 / S 53，**无 R** | 综述只能题名启发式；有误判风险，写进风险表 |
| 年份 | 1987–2027 | 时效加权按**导出日锚定**，不用 `today()` |
| 题名含 methanol | 8 274 | 单话题词≈没筛，必须双 Topic 合取 + 模式闸门 |
| Unicode 变体（en-dash `Cu–ZnO` / `CO₂` / U+00A0） | **0 条**（实测） | 归一化仍要写（R7），但对本数据集**零影响**，须如实标注「防御性措施、本例不改变结果」 |
| 环境 | python3 3.14.3（homebrew，PEP 668 外部管理）/ 3.12.13（conda）；**均无 duckdb/pandas/pyarrow/openpyxl** | 必须先建 venv（见技术栈实测） |

## Mirror Check 回应：电催化 CO2RR 制甲醇怎么办

审核的设问命中一个真实缺陷：v1 闸门②要求「CO2 hydrogenation / syngas」语境，**电化学 CO2 还原制甲醇的论文会被静默扫进 gate 淘汰桶，无任何痕迹**。实测：题名含 electro\* 872 条、题名含 CO2 reduction 446 条，量级足以影响结论。

处置（教案级内容，非边角料）：

1. 新增 `reaction_mode` 维度，题名命中 `electro*/photocatal*/plasma/enzymatic|biocatal|microbial` 者标为 `electro|photo|plasma|bio`，**先于** topic 闸门判定，淘汰原因写 `hard_mode:<mode>`，全量入 `excluded.parquet`。
2. 单列 `excluded_mode_summary`（实测：electro 473 / photo 516 / plasma 118 / bio 45 = 1 152 条），学生一眼看到「我主动排除了 1 152 篇非热催化文献」。
3. 边界写成**一行可改的 scope 开关** `SCOPE_MODE = ["thermal"]`；学生课题若是电催化，改成 `["thermal","electro"]` 即整族召回——**范围是决策，必须显式且可逆**。
4. 教案设「反例练习」：从 excluded 里抽 3 篇电催化论文，让学生判断该不该进——把「检索式没写热催化，但课题是热催化」这个隐性假设摆到台面上。

## 四级漏斗与守恒方程（实测基线，Q1 即断言此式）

| stage | 判定 | 实测条数 | 去向 |
| :--- | :--- | ---: | :--- |
| `excluded:no_methanol` | 题名+摘要均不含 methanol | 1 804 | excluded.parquet |
| `excluded:mode` | `reaction_mode≠thermal` | 1 152 | excluded.parquet（另出 mode 汇总） |
| `excluded:hard` | 题名命中硬排除词 | 473 | excluded.parquet |
| `excluded:topic2` | 无 Topic2 体系词（syngas/CO2 加氢/合成气…） | 2 210 | excluded.parquet |
| `excluded:intent` | 无「甲醇合成意图」短语 | 371 | excluded.parquet |
| **`included`** | 通过全部闸门 | **4 068** | scored.parquet → Top30 |

`1 804 + 1 152 + 473 + 2 210 + 371 + 4 068 = 10 078` ✅（R2：不再有「~7 000 条无留证」的黑洞；`uncertain` 不用独立文件，统一为 `confidence` 列——二选一取此，消除 v1 自相矛盾）

## 判据常量（`rules/terms.json` 为单一真源，脚本据此生成 SQL）

- **scope 开关**：`SCOPE_MODE=["thermal"]`、`SCOPE_FEEDSTOCK=["CO2","CO","syngas"]`、`YEAR_ANCHOR=2026`。
- **mode 词**：`electro|electrochemical|electrocatal|electroreduction|CO2RR|photoelectro` / `photocatal|photoreduction|solar-driven|photochemical` / `plasma` / `enzymatic|biocatal|microbial|whole-cell`。
- **硬排除（仅题名，摘要不参与，防误杀）**：`methanol oxidation`、`fuel cell|DMFC|PEMFC|SOFC|direct methanol`、`biodiesel`、`steam reforming|autothermal|dry reforming`、`combustion|engine|ignition|flame`、`pervaporation|membrane separation|crossover|permeation`、`methanol-to-olefin|MTO|MTH|formaldehyde|methyl formate`、`as (a )?solvent|solvent for|mobile phase`。
- **Topic2**：`syngas|syn-gas|synthesis gas|synthetic gas|water-gas|CO2 hydrogenation|CO hydrogenation|CO/CO2|CO2-rich|coal-derived|carbon dioxide hydrogenation|hydrogenation of CO2|CO2 conversion`。
- **意图**：`methanol synthesis|production|formation|selectivity|yield|production of methanol|to methanol|into methanol|methanol from`。
- **归一化（R7）**：判定前统一 `NFKC` + `–/—/‑/‐ → -` + `₂→2` + `U+00A0→空格` + 小写；词表由「元素对 × 分隔符变体」生成：`Cu,Zn,O` × `[-/ ]?` → `Cu/ZnO|Cu-ZnO|CuZnO|CuZnAl|CZA`；每类另挂别名表（`CZA`、`铜锌`、`zinc chromite`…）。**实测本数据集 0 条受此影响**，故设 Q-附加项：输出 `normalization_hits` 计数，若>0 则在教案中给出受影响样例。

## 打分 v0.1（权重入 `rules/terms.json`，P3 用 40 篇金标准校准后锁版）

| 维度 | 判据 | 分值 |
| :--- | :--- | ---: |
| 反应路径 | 题名含 `CO2 hydrogenation / CO2 to methanol / methanol from CO2` | +25 |
| | 否则摘要含 `CO2/CO hydrogenation` | +12 |
| 原料路径 | 题名含 `syngas / synthesis gas / water-gas` | +8 |
| 甲醇合成意图 | 题名含 synthesis/production/formation | +20 |
| 催化剂 | 题名含 `catalyst` | +8 |
| 催化剂体系 | 命中 level2 词表（同时写 `catalyst_family/level2`） | +12 |
| 性能证据 | 摘要含 `selectivity / space-time yield / yield / GHSV` | +6 |
| 综述 | 题名含 `review / advances / progress / perspective` | +10 |
| 时效 | `PY ≥ YEAR_ANCHOR-6` | +5 |
| 负向（软） | 摘要命中 oxidation/fuel cell/biodiesel 等 | −25 |
| 引用量 | `TC` 恒 0，跳过 | 0 |

**同分排序必须写死**（否则破坏可复算）：`score DESC → pathway_score DESC → catalyst_level2 IS NOT NULL DESC → year DESC → ut ASC`。
v0.1 原型实测：池 4 057 条，Top30 全部为 CO2/CO 加氢制甲醇且 28/30 带催化剂标签（扩词表后目标 30/30），Top1 = “Industrial methanol synthesis via CO2 hydrogenation: Recent advances…”。

## 催化剂标签体系（D3 绝断的执行细节）

- **level1**：`Cu-based | Pd-based | Bimetallic | ZnO-based | In2O3-based（beyond_fig1） | Other-metal-oxide | unlabeled`
- **level2**（对齐图 1 分支）：`ZnO, ZrO2, Al2O3, CeO2, Ga2O3, SiO2, TiO2, Zeolite`（Cu-based 载体）；`Pd/Ga2O3, Pd/CeO2, Pd/SiO2`；`Ni-Ga, Co-Cu, Pd-Cu, Au-Cu, Au-Ag`（双金属）
- **优先规则**：双金属 > 单金属载体 > 泛 Cu 基 > Other；一条命中多类时保留全部到 `catalyst_all` 字段，`catalyst_family` 取优先级最高者。
- **产出**：`stats.json` 内 `pool_by_level1`（描述性计数，附「不可与图 1 直接比较」三条口径差异：年份窗口／样本量／人工筛选 vs 规则）；Top30 内 100% 有标签。

## LLM 复核批量协议（R4，教案必含可复制参数）

- **取量**：打分前 300 条（全量 3%）；每条只给 `ut + 题名 + 摘要前 1 200 字符`。
- **批量**：**每批 15 条 → 20 批**；提示词固定写在 `prompts/screening_prompt.md`，输出严格 JSONL，一行一文献：
  `{"ut":"WOS:...","decision":"include|exclude|uncertain","catalyst_family":"...","evidence_quote":"原文摘录","reason":"一句"}`
- **失败处理**：JSON 解析失败或 `evidence_quote` 不在原文 → 重试 1 次 → 仍失败落 `decision=uncertain, reason=parse_fail`（**不允许猜**）。
- **落盘**：`llm_out/batch_01..20.jsonl` 原样保留 + `llm_merged.parquet`；`50_check.py` 校验 300 条全覆盖、无重复 UT。
- **一致性**：抽 30 条双跑（或换模型），算简单一致率与 Cohen's κ，教案给「κ<0.6 就回去改判据而不是改模型」的判读规则。
- **成本账**：300 × ~1.5k 字符 ≈ 45 万字符 ≈ 15 万输入 token；全量 10 078 条约 500 万 token（≈33 倍）——这是「不能整包丢给 AI」的量化论证。

## 技术栈与环境（实测，2026-12-13 16:47）

| 项 | 实测结果 |
| :--- | :--- |
| 直连 PyPI | ~9.7 KB/s，超时（不可用） |
| 清华源 / 阿里源 | 254 KB/s / 377 KB/s（可用，**默认用清华**） |
| uv | 0.11.8（homebrew，可用） |
| 安装验证 | `uv venv --python 3.14.3` + `uv pip install --index-url https://pypi.tuna.tsinghua.edu.cn/simple duckdb openpyxl` → **duckdb 2.0.1 + openpyxl 3.1.5，954 ms 完成**（cp314 wheel 存在） |
| PEP 668 | homebrew python 为「外部管理」，**必须 venv**，禁止 `--break-system-packages` |
| parquet | DuckDB 原生 `COPY ... (FORMAT parquet)` 实测通过（无需 pyarrow） |
| xlsx | 主路径 **openpyxl**（冻结窗格/筛选/DOI 超链接/条件色可控）；备路径 DuckDB `INSTALL excel` 实测亦通（3726 B 样例）；**扩展源不可达时 openpyxl 不受影响** |

教案开局第一步即 `scripts/00_setup_env.sh`：`uv venv .venv` → 清华源装 2 个包 → `50_check.py --env` 自检；并把「为什么不用 pip 直连」写成一行教学注释（国内网络现实）。

## File Changes（路径基线：2026-12-13 16:50，均为绝对锚点）

**A. Story 证据（本仓 `workspace/docs/`，新增）**
- `docs/plan/202612/story_20261213_1634_methanol-literature-triage-sop/plan_20261213_165004_methanol-literature-triage-sop_v2.md`（本文件）
- 后续：`audit_20261213_HHMMSS_methanol-literature-triage-sop.md`、`changelog.md`

**B. Demo 交付包（`workspace/ai4s/demo01-文献整理与分类/`，新增，非 git 仓）**

| 路径 | 内容 |
| :--- | :--- |
| `README.md` | 目录索引（入口①，R6）：原材料说明 + 指向 SOP |
| `lit_triage_sop/README.md` | **SOP 教案正文（主交付物，入口②）**：7 步、每步判据/命令/预期输出、质检清单、8 条坑、迁移清单 |
| `lit_triage_sop/01_原始数据说明.md` | 11 个 ciw 的来源、检索式、导出日期、**与 lesson03 已删文献演示的差异（离线、无密钥、无网页）**、sha256 清单 |
| `lit_triage_sop/requirements.txt` | `duckdb==2.0.1` / `openpyxl==3.1.5`（锁定实测版本） |
| `lit_triage_sop/scripts/00_setup_env.sh` | uv + 清华源 + venv + 自检 |
| `lit_triage_sop/scripts/10_ciw_to_csv.py` | 仅标准库解析 ciw → 一维 CSV（UT 去重、缺失留空、`row_no`/`source_file` 溯源） |
| `lit_triage_sop/scripts/20_load_to_duckdb.py` | CSV → parquet，含守卫断言（行数=唯一 UT） |
| `lit_triage_sop/scripts/30_screen_score.py` | 读 `rules/terms.json` 生成 SQL → `scored.parquet` / `excluded.parquet` / `stats.json` |
| `lit_triage_sop/scripts/40_export.py` | → `top30.xlsx`（6 sheet）/ `top30.md` / `top30.csv` |
| `lit_triage_sop/scripts/50_check.py` | Q1–Q9 一键质检 |
| `lit_triage_sop/rules/terms.json` | 词表 + 权重 + scope 开关（单一真源） |
| `lit_triage_sop/prompts/screening_prompt.md` | LLM 复核 prompt + JSONL schema + 判读规则 |
| `lit_triage_sop/data/sample_input/savedrecs11.ciw` | **R1：78 条/210 KB 样例输入**，学生试跑起点 |
| `lit_triage_sop/data/gold_40.csv` | 40 篇人工标注校准集（真值列 + 标注人 + 标注时间） |
| `lit_triage_sop/out/` | `papers_all.csv`、`papers.parquet`、`scored.parquet`、`excluded.parquet`、`top30.xlsx/md/csv`、`stats.json` |

**不入包**：`.venv/`、`llm_out/` 原始会话日志。**只读**：11 个 `.ciw` 原件（施工前后 sha256 比对，见边界审计）。

## 一维表 schema（21 列，第 1 步产物）

`ut, doi, title, authors_first, authors_count, journal, year, volume, issue, pages, doc_type, wos_index, times_cited, abstract, abstract_len, language_guess, source_file, row_no` + 派生 3 列 `reaction_mode, feedstock, confidence`。

规则：多值 `; ` 连接；缺失一律 `''`（**禁止 0/N/A**，与 lesson03 既有脚本约定一致）；`abstract` 不截断。

## 验收（Q1–Q9，`50_check.py` 一键出表）

| # | 判据 | 说明 |
| :--- | :--- | :--- |
| Q1 | **守恒方程成立**：`10 078 = 1 804+1 152+473+2 210+371+4 068` | 且 `去重前块数 - 重复 = 10 078` |
| Q2 | 无空 `ut`/`title`；`doi` 空 401 条如实保留 | — |
| Q3 | 可复算：连跑两次 `scored.csv` 的 `sha256` 一致 | 含同分排序规则 |
| Q4 | Top30 零硬排除、零非 thermal、零重复 UT | — |
| Q5 | Top30 人工核验 ≥27/30（≥90%）确属 CO2/CO 加氢制甲醇 | 判读记录写进教案「实例核验」 |
| Q6 | **precision@10**（R9 改名，40 篇金标准内取前 10）+ 金标准一致率；**如实标注统计效力不足**（n=40，95% CI 宽，仅作权重调整参考，不作对外结论） | — |
| Q7 | `excluded.parquet` 随机抽 40 条，误杀率 ≤10%；**并标注该抽检对 1 152 条 mode 淘汰的覆盖有限** | 分层抽样：mode/hard/topic2/intent 各 10 |
| Q8 | 干净目录按教案从头跑到 `top30.xlsx`（联网装依赖） | 同时验离线：venv 就绪后断网可跑 |
| Q9 | `top30.xlsx` 可被 openpyxl 回读：6 sheet、Top30 行数=31、DOI 超链接数=30 | 学生 Excel 打开无警告 |

## State Transition

- **Before**：10 078 条 ciw，无结构化表、无排序依据；v1 方案会让 7 000 条淘汰无痕迹、电催化论文被静默吞掉。
- **After**：一条可复算的 DuckDB 管道 + SOP 教案 + Top30 xlsx；每一篇的去向（included/excluded+stage+理由）都可查，`reaction_mode` 与 `catalyst_family` 全池标注，磨合成本从「不可行」降到「一下午」。

## Impact Radius

- `ai4s/demo01-文献整理与分类/`：新增 1 个 README + 1 个子目录（教案/脚本/规则/样例/产出）；**11 个 ciw 只读**。
- `ai-for-mat-science`：**零改动**（D1 裁决后本轮不碰课程仓；教案 README 内附「整目录拷入 `lesson03/demos/04_literature_triage/` 只需改 1 个常量」的迁移段）。
- 本仓 `docs/`：新增 Story 目录（plan v2 + 后续 audit/changelog）；`docs/audit_traps/audit_traps_202612.md` 追加 1 条。
- 变更分级：**Track B**（文档 + 新增脚本 + 教学数据）。高危区（资金/Auth/全局状态机/Infra）：**零涉及**。
- **边界审计项（R5）**：`sha256sum` 11 个 ciw 施工前/后比对 → 证明原件零改写；确认未触碰 `ai-for-mat-science` 的 `git status`（应仍为原 7 条未跟踪项）。

## Risk Assessment

| 风险 | 缓解 |
| :--- | :--- |
| 硬排除词误杀（综述题名带 fuel cell 却讲甲醇合成） | 只作用于题名 + Q7 分层抽查 + excluded 全留证 |
| 196 条无摘要被静默丢弃 | `confidence=uncertain` 列 + 教案单列练习「这 196 条怎么办」 |
| `TC` 全 0 导致「按影响力」幻觉 | 教案明写本导出无引用数据；Crossref 补数为可选项，不默认 |
| 权重靠直觉 / Top30 饱和同分 | 40 篇金标准校准 + 同分排序写死 + v2→v3 记录调整理由 |
| LLM 编造 `evidence_quote` | 原文子串校验 + 失败即 uncertain + 30 条双跑 κ |
| xlsx 中文列宽/超链接兼容 | openpyxl 显式设列宽与 `=HYPERLINK()`，Q9 回读校验 |
| 依赖装不上（国内网络） | 清华源实测可用 + `requirements.txt` 锁版本 + 保留纯 CSV/MD 降级路径（不看 xlsx 也能干活） |
| 回滚 | 整目录删除 + 台账条目标记作废 + Story 目录保留；无跨仓副作用 |

## 执行阶段（P0 经审核后开工）

| 阶段 | 内容 | 预计 |
| :--- | :--- | :--- |
| P0 | 落盘本 v2，等需求方审核 | 本轮完成 |
| P1 | `00_setup_env.sh` + `10_ciw_to_csv.py` + `20_load_to_duckdb.py`；过 Q1/Q2 | 0.7 h |
| P2 | `rules/terms.json` + `30_screen_score.py`（含 mode 闸门与 stage 留证）；过 Q1 全式 | 1.2 h |
| P3 | `gold_40.csv` 标注 → 校准权重 → 同分规则锁版；过 Q4/Q5/Q6 | 1.2 h |
| P4 | `40_export.py`（6 sheet xlsx + md）；过 Q9 | 0.7 h |
| P5 | SOP 教案正文 + prompt + `50_check.py`；干净目录试跑过 Q8 | 1.5 h |
| P6 | 边界审计（ciw sha256 前后比对）+ 台账 `T-202612-08` + `audit_*.md` + 提交（`[Ref]` 用绝对路径） | 0.4 h |

合计约 5.7 h。P3 的金标准标注需我逐篇判读 40 条题名+摘要，是本轮最不可压缩的人工环节。

## 待确认（仅 1 项，其余已由裁决关闭）

**D4 · 40 篇金标准由谁标**
- A（推荐）：我按「题名+摘要首句」先标 40 条，需求方抽 10 条复核，冲突处讨论后定版（成本：你 10 分钟）。
- B：需求方全量标 40 条（最准，但你需 40 分钟以上）。
- C：跳过金标准，权重按 v0.1 直觉锁版（最快，但 Q6 失效，Top30 质量无校准依据）。

---

## 附录 A · 现场证据（2026-12-13 16:28–16:50）

```text
# 记录/唯一性
11 文件 → 10 089 块 → 10 078 唯一 UT；唯一 DOI 9 674（3 组重复，401 条无 DOI）
# 字段（次数）
TI 10078 · AB 9882 · SO 10078 · PY 10078 · DI 9677 · UT 10078 · TC 10078（值全 0）· PT 10078；DE/ID 不存在
# 摘要长度 min 45 / p25 1037 / median 1298 / p75 1557 / max 4890；无摘要 196（唯一口径）
# 漏斗实测（stage 合计 = 10 078）
no_methanol 1804 · mode 1152(electro473/photo516/plasma118/bio45) · hard 473 · topic2 2210 · intent 371 · included 4068
# 环境
python3 3.14.3（PEP668）/ 3.12.13；均无 duckdb/pandas/pyarrow/openpyxl
uv 0.11.8；清华源 254 KB/s；duckdb 2.0.1 + openpyxl 3.1.5 安装 954 ms；parquet COPY 通过；excel 扩展 INSTALL 通过
# Unicode 变体（en-dash/em-dash/CO₂/U+00A0）在 TI+AB 中出现 0 次
```

## 附录 B · ciw 格式速查（R11，撑「可迁移」承诺）

| 要点 | 说明 |
| :--- | :--- |
| 结构 | `FN Clarivate Analytics Web of Science` / `VR 1.0` 头部，每记录以 `PT ` 起、`ER` 单独一行止 |
| 续行 | 以 **3 个空格** 开头，接续上一字段（作者多行必须合并，否则作者数错） |
| 字段 | 2 字符标签 + 单空格（`TI `/`AB `/`AU `/`AF `/`SO `/`PY `/`DI `/`UT `/`TC `/`PT `/`WE `/`DA `） |
| 陷阱 | 值内可出现单空格但**不会出现行首 2 字符+空格**的行，故 `^[A-Z][A-Z0-9] ` 可安全切分；仍建议先断 `ER` 再解析 |
| 导出选项差异 | 勾选 **Times Cited** 才有引用量（本数据集未勾 → 全 0）；勾选 **Keywords** 才有 DE/ID（本数据集未勾）；**Abstract** 未勾则 196 条以外会更多缺失；格式选 *Plain Text* 而非 *Tab-delimited* 才是本文件形态 |
| 编码 | 本数据集为 ASCII 化文本（`degrees C` 而非 `°C`），跨源导出可能含 Unicode，故先归一化 |

## 附录 C · 统计效力说明（R9）

40 篇金标准是**校准集不是测试集**：它是从池内分层抽 40 条由人标注，用于调权重与发现系统性误判，`precision@10` 的 95% 置信区间约 ±0.2，**不足以支撑对外结论**。教案会把这句话原样写给老师：想得到可信指标，需要 ≥200 条分层标注与双人复核（Phase 6 assess 再议，含 D3 的图 1 对照表）。

## Ref（跨仓一律绝对路径）

- 素材：`workspace/ai4s/demo01-文献整理与分类/文献整理问题.md`、`workspace/ai4s/demo01-文献整理与分类/催化剂分类.png`
- 审核：`workspace/docs/plan/202612/story_20261213_1634_methanol-literature-triage-sop/review_20261213_164148_methanol-literature-triage-sop_plan-review.md`
- v1：`workspace/docs/plan/202612/story_20261213_1634_methanol-literature-triage-sop/plan_20261213_163403_methanol-literature-triage-sop_v1.md`
- 课程仓范式（只读参考，不修改）：`workspace/ai4s/ai-for-mat-science/lesson03/scripts/search_literature_demo.py`、`workspace/ai4s/ai-for-mat-science/lesson03/3.2_data_mining.md`、`workspace/ai4s/ai-for-mat-science/lesson03/demos/README.md`
- 仓内规范：`workspace/AGENTS.md`、`workspace/docs/audit_traps/README.md`
