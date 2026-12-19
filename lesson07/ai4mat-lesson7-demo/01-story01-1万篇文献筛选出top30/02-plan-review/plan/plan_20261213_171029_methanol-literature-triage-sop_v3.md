# Plan v3 · 文献整理 SOP 教案：ciw → 一维表 → 打分 → Top30（CO2 加氢制甲醇示例）

> 历史版本：[v1](plan_20261213_163403_methanol-literature-triage-sop_v1.md) · [v2](plan_20261213_165004_methanol-literature-triage-sop_v2.md)
> Supersession：**v3 全量取代 v1 / v2**。本轮吸收第 2 轮审核 R12–R19、需求方 D1/D2/D3 逐字裁决、D4=A″ 协议；**所有漏斗数字改为口径探针实测值，并在 plan 内降级为参考值**（唯一基线是 `stats.json` 运行时输出）。

## First Principle

一万篇文献不能整包丢给 AI，也不能人眼逐篇过，但**更不能让「没钉死口径的规则」冒充事实**——v2 的错误不是算错，而是「同一句话可以有两种实现，而我把其中一种的结果写成了基线」。故 v3 追加一条第一性约束：

> **凡是写进文档的数字，必须由一段可被执行、可被第三方 diff 的代码产出；口径（作用字段 / 词边界 / 词表来源）不确定，数字就不许进文档。**

## Intent Baseline（需求方逐字原话 + 时间戳，R18）

| 时间 | 来源 | 逐字原话 |
| :--- | :--- | :--- |
| 2026-12-13 16:2x | 需求方 | 「对于 workspace/ai4s/demo01-文献整理与分类 我准备为 ai-for-mat-science 做一个 demo 样例，如何使用 AI 辅助学生进行科研调研，里面 ciw 其实是文本文件，我要先转为 csv, 一维表， 然后根据 文献整理问题.md 看看如何提炼出目标文档（可以采用打分制，根据标题、摘要等等信息，打分，得分靠前的排前面），然后，推荐 top30 值得下载的文章」 |
| 2026-12-13 16:3x | 需求方 | 「补充： 目前产出是一份 sop 教案, 已经利用这份sop, 如何处理导出的 ciw (根据 文献整理问题.md) 打成目标」 |
| 2026-12-13 16:5x | 需求方 | 「D1, 存放到 workspace/ai4s/demo01-文献整理与分类， 新建一个子文件夹」「D2, 最终导出为 xlsx, 中间使用 parquet & Duckdb 分析」「D3, 根据 文献整理问题.md 你做一个绝断」 |
| 2026-12-13 17:0x | 需求方（经 GLM 转述落盘，转述链：需求方→GLM→本 plan） | 「异构审核AI，这只是我的建议，也就是说你可以把它写到SOP里面，但是具体目前如何实施的话，我们你可以用GLM五点三点Flash AI。就像我们现在做的呀，我们现在是用Deepseek v4.1 Flash作为执行，然后GLM作为审核呀，不是同样的道理吗？」 |
| 2026-12-13 17:0x | 需求方 | 「pip 或者 uv 使用国内源」 |
| 2026-12-13 17:09 | 需求方（本轮指令） | 「请按照 cdca Story 分片结构，先落盘到plan v：plan命名方式 plan_yyyymmdd_hhmmss_{desc}_{ver}.md … plan 是废弃前一版, 全量更新，历史版本保留」 |

**D1/D2/D3/D4 均为需求方原话，无转述项**（D4 的转述链已标注）。D1=落 `demo01/lit_triage_sop/`，**确认**；D2=中间 parquet+DuckDB、最终 xlsx，**确认**；D3=我的绝断（见 §7）；D4=A″ 搭档制异构（DeepSeek 执行/标注者#2 + GLM 审核/标注者#1，双盲、先落盘后合并、κ≥0.6，分歧标 uncertain 不进校准集）。

## 本轮处置：R12–R19 + 我自己补的 R13b

| # | 审核发现 | v3 处置 | 证据 |
| :-- | :--- | :--- | :--- |
| R12 | 六个漏斗数字复算不出；Q1 硬编码常数 | ①**冻结口径 v0.2 规格**（§5，三要素逐条钉死）②漏斗数字全部由探针产出、plan 内标「参考值」③**Q1 改为运行时断言** ④新增 `probe_*.py` 供第三方 diff | `probe_20261213_170721_funnel-spec-v0.2.py` + 输出落盘 `addendum_20261213_170721_funnel-probe-output.txt` |
| R13 | `direct methanol` 误杀 4 条（v1 原本正确） | 改回 `direct methanol fuel` + `\bDMFC\b`；`indirect` 子串陷阱随之消失 | 4 条受害者全部回到 `hard_hit=-`（附录 A） |
| **R13b（我补）** | v2 硬排除词 `solvent` 会误杀**液相甲醇合成**（它们研究的正是溶剂效应） | 收紧为 `as (a )?solvent|solvent for|mobile phase` | 实测池内**26 条**题名含 solvent 的制甲醇论文（如「liquid-phase CO2 hydrogenation: solvent screening」） |
| R14 | `engine` 子串吃 `engineer*`（153 题/132 甲醇相关） | 单词型排除词全部 `\b`：`\bengine\b|\bengines\b`、`\bmto\b|\bmth\b` | 132 条 engineer* 受害者回到 `hard_hit=-`（附录 A） |
| R15 | 催化优先级把 CZA 标成 ZnO-based | 改**词表特异性降序** + 复合体系优先；`ln2O3` 等 9 条回归用例入 terms.json | 9/9 用例通过（附录 A 实测） |
| R16 | demo01 被 `.gitignore` 的 `ai4s/` 忽略 → 主交付物零版本控制 | 承认并修：P6 把**文本件镜像归档进 Story 目录**（README×2 / SOP / prompts / terms.json / scripts / requirements.txt + `sha256` 清单）；大二进制留 demo01 | `grep -n ai4s .gitignore` → `2:ai4s/` 实测 |
| R17 | 三处 nit | ①统一 `.py` ②Q3 哈希对象改为固定排序+定点格式导出的 `scored_for_hash.csv` ③Q9 六个 sheet 名逐条列出 | §12 / §13 |
| R18 | 裁决行是转述 | 补逐字原话 + 精确时间 + 转述链标注 | 上表 |
| R19 | duckdb 安装无痕迹 | 重跑安装并**落盘证据**：`pyvenv.cfg` + `uv pip freeze` + parquet/xlsx 冒烟 + 直连/镜像速度对照 | `addendum_20261213_170930_env-probe-duckdb.md` |

## 10 089 之迷：根因确认（我认错）

| 说法 | 事实 |
| :--- | :--- |
| v1/v2：「10 089 个记录块，需按 UT 去重」 | 错。**记录块 = 10 078 = 唯一 UT = 10 078，真实重复 = 0** |
| 10 089 从哪来 | 10 078 + **11**：按 `\nER\n` 切分时，每个文件的 `FN/VR` 文件头成为一个「空块」；11 个文件 × 1 = 11。实测文件头行 22 行 = 11 × (FN + VR) |
| 4068 vs 4057 的 11 差 | 与「文件头」无关，是 **HARD 词表松紧漂移**（v2 用过 bare `solvent`）。v0.2 实测 included = **4 125**，与前两者都不同——恰好证明这两个数都是口径漂移产物，谁也不能当基线 |
| 教案必须怎么写 | 「UT 去重是**防御性措施**，本例 0 真实重复；去重真正删掉的是 11 个 UT 为空的伪记录」——不能教给学生「重复很多需要去重」这个错误事实 |

## 冻结口径 v0.2（三要素逐条钉死，R12 核心）

**判定顺序（不可交换）**：`no_methanol → mode → hard → topic2 → intent → included`。顺序即优先级：先剔「根本不是甲醇」再剔「不是热催化」，避免 mode/hard 抢同一批。

| 规则 | 作用字段 | 词边界 | 词表（terms.json 唯一真源） | 字段域依据（实测） |
| :--- | :--- | :--- | :--- | :--- |
| `no_methanol` | title+abstract | SUB | `methanol` | — |
| `mode` | **title** | WORD | `electrochem\w*|electrocatal\w*|electroreduction|electrolys\w*|\bco2rr\b|photoelectro\w*` / `photocatal\w*|photoreduction|solar-driven|photochemical` / `\bplasma\b|plasma-` / `enzymatic|biocatal\w*|microbial|whole-cell` | 仅摘要命中 mode 的条目 **0 条** → 题名判定无损 |
| `hard` | **title** | WORD | `methanol oxidation`；`fuel cell|\bdmfc\b|\bpemfc\b|\bsofc\b|direct methanol fuel`；`biodiesel`；`steam reforming|autothermal reforming|dry reforming`；`combustion|\bengine\b|\bengines\b|ignition|\bflame\b`；`pervaporation|membrane separation|cross-?over|permeation`；`methanol-to-olefin|\bmto\b|\bmth\b|formaldehyde|methyl formate`；`as (a )?solvent|solvent for|mobile phase` | 只查题名，摘要命中也**不淘汰**（淘汰不可逆，摘要偶提不作判据） |
| `topic2` | title+abstract | SUB | `syngas|syn-?gas|synthesis gas|synthetic gas|water[- ]gas|co2 hydrogenation|co hydrogenation|co/co2|co2-co|co2-rich|coal[- ]derived|carbon dioxide hydrogenation|hydrogenation of co2|co2 conversion|hydrogenation to methanol` | 只看题名会多淘汰 **1 778 条**（3 983 vs 2 205）→ 必须 ti+ab |
| `intent` | title+abstract | SUB | `methanol synthesis|methanol production|methanol formation|methanol selectivity|methanol yield|production of methanol|to methanol|into methanol|methanol from` | 只看题名会多淘汰 **1 568 条**（1 944 vs 376）→ 必须 ti+ab |
| 归一化 | 全部 | — | `NFKC` + `–—‑‐→-` + `₂→2` + `U+00A0→空格` + 空白折叠 + `casefold` | 本数据集受影响 **0 条**（防御性措施，跨源才生效） |

**为什么 `\b` 只给短词**：`engine/mto/mth/dmfc/pd/cu` 这类 ≤5 字符或易嵌入词必须 `\b`（R14 实证：`engine` 吃掉 153 条 `engineering`）；`methanol synthesis`、`space-time yield` 这类多词技术短语用子串更稳（避免 `methanol-synthesis`、`methanol  synthesis` 变体漏配）。

## 口径对账表（v2 报数 / 审核复算 / v0.2 实测 / 差异归因）

| stage | v2 报 | 审核复算（字面） | **v0.2 实测** | 差异归因（逐条已核） |
| :--- | ---: | ---: | ---: | :--- |
| no_methanol | 1 804 | 1 804 | **1 804** | 三次全中 → 解析层早已对齐 |
| mode | 1 152 | 1 404 | **1 223** | v2 口径含 `electro` 裸词（吃 electron/electrode/electrolyte/electrostatic）；审核用裸子串 → 754；v0.2 只认复合词 → 553 + photo 512 + plasma 113 + bio 45 |
| hard | 473 | 444 | **345** | v2 的 bare `solvent`（误杀 26 条液相合成）、`direct methanol`（误杀 4）、`engine` 子串（误杀 132）三重过杀；v0.2 修完后 hard 总数 345（combustion 102 / reforming 90 / mto 51 / biodiesel 44 / fuel_cell 43 / oxidation 8 / separation 6 / solvent 1） |
| topic2 | 2 210 | 2 201 | **2 205** | `water[- ]gas` vs `water-gas`、`hydrogenation to methanol` 是否计入 |
| intent | 371 | 1 550 / 73 | **376** | 审核词表漏 `methanol selectivity|methanol yield`（+298）；审核把字段限制到题名（1 550/73）；v0.2 用 ti+ab + 完整词表 |
| included | 4 068 | 2 675 / 4 152 | **4 125** | 上游全部差异累积；**v0.2 是唯一附带可执行规格与逐条归因的数** |
| SUM | 10 078 | 10 078 | **10 078** ✅ | 三次守恒都成立——分桶完备 ≠ 桶界正确，这正是 R12 的教训 |

> **v3 纪律**：上表数字在 P2 由 `stats.json` 重算并覆盖；文档内一律标注「参考值」。Q1 断言的是 `sum(stages) == n_unique_ut` 与 `blocks == n_unique_ut == 10078`，**不**断言任何 stage 的字面常数。

## 打分 v0.3（分项可手算） + 配额选片

| 维度 | 判据（作用字段） | 分值 |
| :--- | :--- | ---: |
| 反应路径 | 题名 CO2 加氢 / CO2→甲醇 | +25 |
| | 题名 CO 加氢 | +18 |
| | 仅摘要 CO2/CO 加氢 | +12 |
| 原料 | 题名 syngas / synthesis gas / water-gas | +8 |
| 甲醇合成意图 | 题名 synthesis/production/formation | +20；仅摘要 +10 |
| 催化剂 | 题名含 `catalyst` | +8 |
| 催化剂体系（特异性） | Bimetallic 14 · Cu/ZnO 14 · In2O3 13 · Pd 13 · Cu/其他载体 12 · ZnO/ZrO2 12 · 其他氧化物 8 | +8~14 |
| 性能证据 | 摘要 selectivity +6；yield/STY +4；GHSV/MPa/H2-CO2 比 +4 | +6~14 |
| 工程相关性 | 题名或摘要 industrial / techno-economic / scale-up / pilot | +6 |
| 综述 | 题名 review/advances/progress/perspective | +10 |
| 时效 | PY≥2024 +6；2020–2023 +4 | +4~6 |
| 软负向 | 摘要命中 oxidation/fuel cell/biodiesel（不淘汰，只降权） | −25 |

**同分规则（写死，保 Q3 可复算）**：`score DESC → 路径命中数 DESC → 有催化剂标签优先 → year DESC → ut ASC`。

**配额选片（本轮新增的决定，理由来自实测）**：纯排序 Top30 = Cu/ZnO **19** + In2O3 5 + 双金属 4 + Pd 1 + ZnO 1 → 一页纸 19 篇近重复，对「按催化剂分类调研」毫无信息增量。故改为**排序 + 类目配额 + 综述保底**：

```text
QUOTA = Cu/ZnO 10 · Cu/其他载体 4 · In2O3 5 · Pd 4 · 双金属 4 · ZnO/ZrO2 3 = 30
REVIEW_FLOOR = 2（不足时用最高分综述替换尾位）
```
实测：配额版 Top30 = 10/4/5/4/4/3，综述 3 篇，标签覆盖 **30/30**；纯排序版作为对照另存 `top30_pure_score.csv`（教案里对比两版，教「为什么下载清单要配额」）。

## 催化剂标签体系（D3 绝断的落地）

- **level1**：`Cu-based | Pd-based | Bimetallic | In2O3-based（beyond_fig1） | ZnO-based | Other-metal-oxide | unlabeled`
- **level2**：`Cu/ZnO, Cu/ZrO2, Cu/Al2O3, Cu/CeO2, Cu/Ga2O3, Cu/SiO2, ZnO/ZrO2, ZnO/Cr2O3`；`Pd/Ga2O3, Pd/CeO2, Pd/SiO2, Pd/ZnO`；`Ni-Ga, Co-Cu, Pd-Cu, Au-Cu, Au-Ag, Pd-In, Pd-Zn`
- **特异性降序（R15）**：`双金属 > Pd > In2O3 > Cu+Zn 同现 > Cu+其他载体 > ZnO/ZrO2 > 其他氧化物 > unlabeled`。复合体系（CZA / CuZnAl / Cu-Zn）一律 Cu-based，**不再**因出现 ZnO 而降级为 ZnO-based。
- **回归用例（terms.json 内固化为断言，实测 9/9 通过）**：`Cu/ZnO/Al2O3→Cu-based`、`ZnO/ZrO2→ZnO-based`、`Pd/Ga2O3→Pd-based`、`Ni-Ga→Bimetallic`、`In2O3→In2O3-based`、`Cu/ZnO→Cu-based`、`ZnO→ZnO-based`、`CeO2-supported copper→Cu-based`、`无催化剂名→unlabeled`。
- **池覆盖率实测 60.4%**（1 635/4 125 unlabeled）：不作 ≥85% 的假指标；改为「Top30 必须 30/30 + unlabeled 桶抽 20 条说明类型（TEA/过程模拟/机理综述居多）」——教案里把「为什么有些论文没有催化剂名」讲清楚，比伪造覆盖率诚实。
- 图 1 统计图**不复现**，只输出池内 level1 分布计数 + 三条不可比口径（年份窗口 / 样本量 / 人工筛 vs 规则）。

## LLM 复核：双盲标 + 批量协议（D4=A″ 落地）

1. **盲标文件**：P3 产出 `gold_40_candidates.csv`，仅 `ut / title / abstract_1200 / shuffle_seq`，**无分数、无标签、无规则命中**；分层抽样 Top30 邻域 15 / 中段 15 / 边界带 10（含无摘要与 excluded 邻近）。
2. **双盲**：标注者#1 = GLM（本会话）、#2 = DeepSeek；两份先各自落盘（`gold_40_labels_glm.csv` / `..._deepseek.csv`），**后**合并。
3. **一致性**：一致率 + Cohen's κ，门槛 **κ ≥ 0.6**；<0.6 回改判据不改模型。
4. **分歧**：本轮不引第三家 → 直接 `uncertain`，不进校准集，计数入教案；SOP 正文教完整 2+1 版（第三家仲裁）作为升级路径。
5. **如实声明（原样写进教案）**：两位标注者都接触过规则设计，κ 证明的是「两个知情者的一致」，金标准独立性有限。
6. **需求方角色**：可选 5 分钟端点抽检（10 条只看题名答「有没有离谱」）+ 终裁放行。
7. **300 条批量复核**：每批 15 条 → 20 批，JSONL 一行一文献；解析失败或 `evidence_quote` 不在原文 → 重试 1 次 → 仍失败标 `uncertain(parse_fail)`，不允许猜。

## 技术栈与环境（R19 证据已落盘）

| 项 | 实测 |
| :--- | :--- |
| PyPI 直连 | **200 但 7.7 KB/s，8s 超时**（不可用） |
| 清华源 / 阿里源 | 269 KB/s / 377 KB/s（默认清华） |
| uv | 0.11.8 |
| 安装 | `uv venv --python 3.14.3` + `uv pip install -i 清华源 duckdb openpyxl` → **duckdb 2.0.1 + openpyxl 3.1.5**，954 ms |
| parquet | DuckDB 原生 `COPY ... (FORMAT parquet)` 通过（无需 pyarrow） |
| xlsx | 主 openpyxl（冻结窗格/筛选/超链接/条件色）；备 DuckDB `INSTALL excel`（亦通过） |
| PEP 668 | homebrew python 外部管理 → **必须 venv**，禁 `--break-system-packages` |
| 证据 | `addendum_20261213_170930_env-probe-duckdb.md`（含 `pyvenv.cfg` / `freeze` / 冒烟输出） |

## File Changes（路径基线：2026-12-13 17:10，绝对锚点）

**A. Story 证据（本仓 `workspace/docs/plan/202612/story_20261213_1634_methanol-literature-triage-sop/`，新增）**
- `plan_20261213_171029_methanol-literature-triage-sop_v3.md`（本文件）
- `probe_20261213_170721_funnel-spec-v0.2.py`（口径探针，供第三方 diff）
- `addendum_20261213_170721_funnel-probe-output.txt`（探针完整输出）
- `addendum_20261213_170930_env-probe-duckdb.md`（环境证据）
- P6 追加：`audit_20261213_HHMMSS_methanol-literature-triage-sop.md`、`changelog.md`、`mirror/`（文本件镜像，R16）

**B. Demo 交付包（`workspace/ai4s/demo01-文献整理与分类/lit_triage_sop/`，新增；`.gitignore` 有 `ai4s/`，故靠 P6 镜像进 Story 取得版本控制）**

| 路径 | 内容 |
| :--- | :--- |
| `README.md`（demo01 根，新增） | 目录索引：原材料（ciw / 问题 md / 图）+ 指向 SOP |
| `lit_triage_sop/README.md` | **SOP 教案正文（主交付物）**：7 步、每步判据/命令/预期输出、质检清单、8 条坑、迁移 6 变量、《无领域专家时的可信标注法》 |
| `lit_triage_sop/01_原始数据说明.md` | ciw 来源/检索式/导出日期/sha256 清单 + **与 lesson03 已删文献演示的差异（离线、无密钥、无网页）** |
| `lit_triage_sop/requirements.txt` | `duckdb==2.0.1`、`openpyxl==3.1.5` |
| `lit_triage_sop/scripts/00_setup_env.sh` | uv + 清华源 + venv + 自检，输出 `.venv/ENV_EVIDENCE.txt` |
| `lit_triage_sop/scripts/10_ciw_to_csv.py` | 标准库解析 ciw → 一维 CSV（PT/ER 门控、UT 去重、缺失留空、`row_no`/`source_file`） |
| `lit_triage_sop/scripts/20_load_to_duckdb.py` | CSV → parquet + 守卫断言（`blocks == unique_ut`） |
| `lit_triage_sop/scripts/30_screen_score.py` | 读 `rules/terms.json` 生成 SQL → `scored.parquet` / `excluded.parquet` / `stats.json` |
| `lit_triage_sop/scripts/40_export.py` | → `top30.xlsx`（6 sheet）/ `top30.md` / `top30.csv` / `top30_pure_score.csv` |
| `lit_triage_sop/scripts/50_check.py` | Q1–Q10 一键质检（含 9 条催化剂回归断言） |
| `lit_triage_sop/rules/terms.json` | 规则三要素 + 权重 + 配额 + scope 开关 + 9 条回归用例 |
| `lit_triage_sop/prompts/screening_prompt.md` | LLM 复核 prompt + JSONL schema + 判读规则 |
| `lit_triage_sop/data/sample_input/savedrecs11.ciw` | 78 条/210 KB 样例（学生试跑起点，R1） |
| `lit_triage_sop/data/gold_40_candidates.csv` + `gold_40.csv` | 盲标输入 + 合并后金标准（含 labeler/model_version/prompt_version/timestamp/agreement） |
| `lit_triage_sop/out/` | `papers_all.csv`、`papers.parquet`、`scored.parquet`、`excluded.parquet`、`top30.*`、`stats.json`、`scored_for_hash.csv` |

**不入包**：`.venv/`、`llm_out/` 原始会话日志。**只读**：11 个 `.ciw`（施工前后 sha256 比对）。

## 一维表 schema（21 列）

`ut, doi, title, authors_first, authors_count, journal, year, volume, issue, pages, doc_type, wos_index, times_cited, abstract, abstract_len, language_guess, source_file, row_no` + 派生 `reaction_mode, feedstock, confidence`。
多值 `; ` 连接；缺失一律 `''`（禁 0/N/A）；`abstract` 不截断。

## 验收（Q1–Q10）

| # | 判据 |
| :--- | :--- |
| Q1 | **运行时断言**：`blocks == n_unique_ut == 10 078` 且 `sum(stages) == n_unique_ut`；文件头数（22 行）单独报告。**不得**断言任何 stage 常数字面值 |
| Q2 | 无空 `ut`/`title`；`doi` 空 401 条如实保留 |
| Q3 | 可复算：`scored_for_hash.csv`（固定排序 + 定点 float）两次 sha256 一致 |
| Q4 | Top30 零硬排除、零非 thermal、零重复 UT、标签覆盖 30/30 |
| Q5 | 异构双 AI 独立判 Top30，一致 include ≥27/30；分歧条目 uncertain 并计数 |
| Q6 | 40 篇金标准上 `precision@10` + κ（≥0.6）；**如实标注 n=40、CI 约 ±0.2、纯 AI 金标无人工监督** |
| Q7 | `excluded.parquet` 分层抽 40（mode/hard/topic2/intent 各 10），误杀率 ≤10%；并标注对 1 223 条 mode 淘汰覆盖有限 |
| Q8 | 干净目录按教案从 `ciw` 跑到 `top30.xlsx`；venv 就绪后断网可跑 |
| Q9 | `top30.xlsx` 六 sheet 可回读：`00_说明 / 01_Top30 / 02_已打分全池 / 03_淘汰留证 / 04_统计 / 05_金标准`；Top30 行数 31（含表头）、DOI 超链接 30 |
| Q10 | **口径探针可复现**：第三方跑 `probe_*.py` 得到与本 plan 附录 A 一致的漏斗；不一致即视为口径未冻结，返工 |

## State Transition

- **Before（v2 结束态）**：架构被认可但数字不可复算；`direct methanol` / `engine` / `solvent` 三类误杀在案；主交付物零版本控制；duckdb 安装是口头声明。
- **After（v3）**：口径三要素钉死 + 可执行探针 + 逐条差异归因；三类误杀修复并有受害者回归；Q1 改成运行时断言；配额选片让 Top30 覆盖 6 个催化剂类目；证据（环境/探针输出）全部落盘。

## Impact Radius

- `ai4s/demo01-文献整理与分类/`：新增 1 个根 README + `lit_triage_sop/` 全包；11 个 ciw **只读**（sha256 前后比对）。
- `ai-for-mat-science`：**零改动**（教案 README 内附迁移段：整目录拷入 `lesson03/demos/04_literature_triage/` 只需改 1 个 `DATA_DIR` 常量）。
- 本仓 `docs/`：Story 目录新增 plan v3 + 探针 + 2 份 addendum；P6 追加 audit/changelog/mirror；`docs/audit_traps/audit_traps_202612.md` 追加 1 条（**T-202612-08「WoS ciw 未勾选 Times Cited → TC 全 0；口径未钉死 → 漏斗数字不可复算」**）。
- 变更分级：Track B；高危区零涉及；§9.3 边界审计由 GLM 独立会话执行（档位 A，需求方本条消息即授权）。

## Risk Assessment

| 风险 | 缓解 |
| :--- | :--- |
| 口径再次漂移（R12 复发） | terms.json 单一真源 + Q10 探针对账 + 三要素字段强制填写（缺一即校验失败） |
| 误杀（R13/R13b/R14 类似） | 只查题名 + 受害者回归用例固化 + Q7 分层抽查 |
| 配额主观性「为什么不选那篇」 | 纯排序版 `top30_pure_score.csv` 并列输出，教案讲清取舍；配额入 terms.json 可调 |
| 金标准独立性不足（两位标注者都懂规则） | 教案原样声明；κ 只作一致性证据；分歧进 uncertain 不硬凑 |
| 196 条无摘要 | `confidence=uncertain` + 教案单列练习 |
| xlsx 兼容 | openpyxl 显式列宽 + `=HYPERLINK()` + Q9 回读 |
| 国内网络 | 清华源 + 锁版本 + CSV/MD 降级路径（不看 xlsx 也能干活） |
| 回滚 | 删 `lit_triage_sop/` + 回退 Story 新增文件；ciw 零改写，无跨仓副作用 |

## 执行阶段

| 阶段 | 内容 | 预计 |
| :--- | :--- | :--- |
| P0 | 落盘 v3，等 GLM quick-check（Q1 重写 / R13 / R14 / R15 四点） | 本轮完成 |
| P1 | `00_setup_env.sh`（含 ENV_EVIDENCE）+ `10_ciw_to_csv.py` + `20_load_to_duckdb.py`；过 Q1/Q2 | 0.7 h |
| P2 | `rules/terms.json`（三要素 + 9 回归）+ `30_screen_score.py`；把探针口径移植进正式脚本；过 Q1/Q4 | 1.2 h |
| P3 | `gold_40_candidates.csv` 盲标文件 → **等需求方说「开始盲标」** → 双盲标注 + κ + 校准权重；过 Q5/Q6 | 1.3 h（含等待） |
| P4 | `40_export.py`（6 sheet + 纯排序对照）；过 Q9 | 0.7 h |
| P5 | SOP 教案正文 + prompt + `50_check.py`；干净目录试跑过 Q8/Q10 | 1.5 h |
| P6 | 边界审计（GLM 独立会话）+ ciw sha256 前后比对 + 台账 T-202612-08 + mirror 归档 + 提交 | 0.5 h |

合计约 5.9 h。**P3 需需求方一句「开始盲标」**，其余无需人工。

## 待确认（0 项阻断）

D1/D2/D3/D4 均已由需求方原话关闭。v3 提交审核即可；GLM 若有 quick-check 意见，我按 R 编号出 v4（同样全量取代、历史保留）。

---

## 附录 A · 探针实测输出（`addendum_20261213_170721_funnel-probe-output.txt` 摘录）

```text
== 解析守恒 ==
文件头 FN/VR 行 22 · 记录块 10078 · 唯一 UT 10078 · 真实重复 0

== 冻结口径 v0.2 漏斗（stage 全覆盖，运行时断言）==
included 4125 | topic2 2205 | no_methanol 1804 | mode:electro 553 | mode:photo 512
intent 376 | mode:plasma 113 | hard:combustion 102 | hard:reforming 90 | hard:mto 51
mode:bio 45 | hard:biodiesel 44 | hard:fuel_cell 43 | hard:oxidation 8 | hard:separation 6 | hard:solvent 1
SUM 10078 (== 10078? True)

== 字段域敏感性 ==
mode 仅摘要命中 0 条 → 题名判定无损
topic2 只看题名 淘汰 3983 vs 题名+摘要 2205（多丢 1778）
intent 只看题名 淘汰 1944 vs 题名+摘要 376（多丢 1568）

== 受害者回归（R13/R13b/R14）==
direct methanol 4 条：hard_hit 全为 '-'（全部恢复，含 In2O3 案例级候选）
engineer* 132 条：hard_hit 全为 '-'（含 MOF-derived CuO-ZnO、Cu/ZnAl2O4 等核心论文）
题名含 solvent 的液相合成 26 条：v0.2 不再误杀

== 催化剂 8+1 用例（R15）==  9/9 通过
Cu/ZnO/Al2O3→Cu-based · ZnO/ZrO2→ZnO-based · Pd/Ga2O3→Pd-based · Ni-Ga→Bimetallic
In2O3→In2O3-based · Cu/ZnO→Cu-based · ZnO→ZnO-based · CeO2-supported copper→Cu-based · 无→unlabeled

== 池 & Top30 ==
pool 4125 · unlabeled 1635 (39.6%)
纯排序 Top30 类目：CuZn 19 / In2O3 5 / 双金属 4 / Pd 1 / ZnO 1  ← 需要配额
配额 Top30 类目：CuZn 10 / Cu 其他 4 / In2O3 5 / Pd 4 / 双金属 4 / ZnO 3 · 综述 3 · 标签 30/30
```

## 附录 B · ciw 格式速查（撑「可迁移」承诺）

| 要点 | 说明 |
| :--- | :--- |
| 结构 | `FN Clarivate Analytics Web of Science` + `VR 1.0` 文件头（**不是记录**），每记录 `PT ` 起、单独一行 `ER` 止 |
| 续行 | 3 个空格开头，接续上一字段；作者多行必须合并，否则作者数错 |
| 字段 | 2 字符标签 + 单空格（TI/AB/AU/AF/SO/PY/DI/UT/TC/PT/WE/DA） |
| 切分 | 先断 `ER` 再解析；`^[A-Z][A-Z0-9] ` 可安全切字段行 |
| 导出选项 | 勾 Times Cited 才有引用量（本例未勾 → 全 0）；勾 Keywords 才有 DE/ID（本例无）；格式需选 *Plain Text* |
| 编码 | 本例已 ASCII 化（`degrees C` 而非 `°C`），跨源可能含 Unicode → 先归一化 |

## 附录 C · 统计效力（R9 延续）

40 篇是**校准集不是测试集**：分层抽样、双 AI 盲标、κ 只证明两个知情者一致；`precision@10` 的 95% CI 约 ±0.2，**不足以对外下结论**。想得到可信指标需 ≥200 条分层标注 + 双人复核（Phase 6 assess 再议，含图 1 对照表）。

## Ref

- 素材：`workspace/ai4s/demo01-文献整理与分类/文献整理问题.md`、`.../催化剂分类.png`
- 审核 2 轮：`.../review_20261213_164148_..._plan-review.md`、`.../review_20261213_170002_..._plan-review.md`（附 `..._reverify.py`）
- 口径探针：`.../probe_20261213_170721_funnel-spec-v0.2.py`、`.../addendum_20261213_170721_funnel-probe-output.txt`
- 环境证据：`.../addendum_20261213_170930_env-probe-duckdb.md`
- 课程仓范式（只读）：`workspace/ai4s/ai-for-mat-science/lesson03/scripts/search_literature_demo.py`、`.../lesson03/3.2_data_mining.md`
- 仓内规范：`workspace/AGENTS.md`、`workspace/docs/audit_traps/README.md`
