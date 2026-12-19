# SOP：从 Web of Science 导出到 30 篇待下载文献（AI 辅助文献调研）

> 适用对象：不会编程、但需要从几千到上万条检索结果里挑出「值得下载精读」的研究生。
> 本目录以「CO2/CO 加氢制甲醇」为实例，**换课题只改 6 个变量**（见第 8 节）。
> 全部数字均为本机实测（2026-12-13），重跑会打印各自的真实数字。

---

## 0. 你会得到什么

| 产物 | 位置 | 用途 |
| :--- | :--- | :--- |
| 一维表 | `out/papers_all.csv`（10 078 行 × 21 列） | Excel 直接打开，一篇一行 |
| 全量判定结果 | `out/scored.parquet` | 每条记录的去向（纳入/淘汰 + 原因） |
| 淘汰留证 | `out/excluded.parquet` | 抽查「是不是错杀了好文献」 |
| **Top30 下载清单** | `out/top30.xlsx` / `top30.md` | 拿去下载、精读、写综述 |
| 漏斗统计 | `out/stats.json` | 每一步淘汰多少，可写进方法学章节 |
| 可复算哈希 | `out/scored_for_hash.sha256` | 证明「同一规则跑出同一结果」 |

## 1. 先弄清你的数据长什么样（5 分钟，别跳过）

| 事实 | 本例数值 | 为什么重要 |
| :--- | :--- | :--- |
| `.ciw` 是纯文本，不是二进制 | 11 个文件 | 记事本能打开；`PT ` 起、单独一行 `ER` 止 |
| 记录块 = 唯一 UT | 10 078 = 10 078，**真实重复 0** | 去重是**防御性措施**，不是「重复很多」 |
| 文件头不是记录 | 11 文件 × 2 行 = 22 行 | 按 `ER` 切分时文件头会变成空块，必须排除 |
| 无摘要 | 196 条 | 标 `uncertain`，**不许当作「不相关」** |
| 被引次数 `TC` | **全部为 0** | 导出没勾 Times Cited → 不能按影响力排序 |
| 作者关键词 `DE/ID` | 不存在 | 导出没勾 Keywords → 打分只能用题名+摘要+期刊+年份 |
| 摘要长度 | 中位 1 298 字符，最长 4 890 | Excel 单元格上限 32 767，安全 |

一条命令自检：

```bash
.venv/bin/python scripts/10_ciw_to_csv.py --src ..     # 会打印块数/唯一 UT/无摘要数
```

## 2. 环境（国内网络必须走镜像源）

```bash
bash scripts/00_setup_env.sh          # 建 .venv + 用清华源装 duckdb/openpyxl + 写 ENV_EVIDENCE.txt
```

- 本机实测：直连 PyPI **7.7 KB/s（8 秒超时）**，清华源 **269 KB/s**；`duckdb 2.0.1 + openpyxl 3.1.5` 约 1 秒装完。
- 为什么不「零依赖」：中间要 parquet + SQL 才能对 1 万条做可审计的规则判定；换来的是每一步都能复核。
  只想看结果、不想装环境 → 直接读 `out/top30.md`。

## 3. 七步流程

```
ciw → ①一维表 → ②判据漏斗 → ③打分排序 → ④配额选片 → ⑤AI 复核 → ⑥人工确认 → ⑦质检归档
```

### 第 1 步 · 转成一维表

```bash
.venv/bin/python scripts/10_ciw_to_csv.py --src ..
.venv/bin/python scripts/20_load_to_duckdb.py
```

判据：输出的 `记录块` = `唯一 UT` = `输出行数`。**三者不等就停下查文件头/重复**。
字段规则：多值用 `; ` 连接；缺失一律留空，**禁止写 0 或 N/A**（否则后面统计全错）。

### 第 2 步 · 把「检索意图」写成可执行判据

`rules/terms.json` 是唯一真源，每条规则必须写清三件事，缺一即校验失败：

| 规则 | 作用字段 | 词边界 | 例子 |
| :--- | :--- | :--- | :--- |
| `mode`（反应模式） | 题名 | `\b` 短词 | `electrochem* / electrocatal* / photocatal* / plasma` |
| `hard`（硬排除） | 题名 | `\b` 短词 | `fuel cell / biodiesel / \bengine\b / direct methanol fuel` |
| `topic2`（体系） | 题名+摘要 | 子串 | `syngas / CO2 hydrogenation / coal-derived` |
| `intent`（意图） | 题名+摘要 | 子串 | `methanol synthesis / to methanol / methanol from` |

**为什么字段域不同**（实测，不是拍脑袋）：
- `mode` 只查题名 → 仅摘要命中 mode 的条目 **0 条**，无损；
- `topic2` 若只查题名 → 多淘汰 **1 778 条**；`intent` → 多淘汰 **1 568 条**，会永久丢好文献。

**为什么短词必须加 `\b`**：`engine` 会吃掉 `engineering`（本例 153 条题名，132 条与甲醇相关，含
「engineering oxygen-vacancy … CuO-ZnO catalysts」这类核心论文）。

### 第 3 步 · 打分排序

```bash
.venv/bin/python scripts/30_screen_score.py     # 同时生成 out/screen_score.sql（口径即代码）
```

得分 = 路径 + 原料 + 意图 + 催化剂 + 性能证据 + 工程相关性 + 综述 + 时效 − 软负向，**每一项都单独成列**，
在 `02_已打分全池` 页可手算复核。同分排序写死：`得分 → 路径命中 → 有催化剂标签 → 年份 → UT`。

### 第 4 步 · 配额选片（Top30 不是「分数前 30」）

纯按分数取 30 篇 → Cu/ZnO 占 12~15 篇，一页纸全是近重复，对「按催化剂分类调研」没有信息增量。
故 Top30 = 排序 + 类目配额 + 综述保底：

```text
Cu/ZnO 10 · Cu/其他载体 4 · In2O3 5 · Pd 4 · 双金属 4 · ZnO/ZrO2 3 = 30（综述 ≥4 篇）
```

两版都保留：`top30.parquet`（配额版）与 `top30_pure_score.parquet`（纯分数版），教案里对照讲取舍。

### 第 5 步 · AI 复核（只碰 3%）

```bash
.venv/bin/python scripts/35_gold_candidates.py   # 40 篇盲标候选（只有题名+摘要）
```

- 300 条短名单：**15 条/批 × 20 批**，输出 JSONL；`evidence_quote` 必须逐字摘自原文，找不到就 `uncertain`。
- Prompt 见 `prompts/screening_prompt.md`；成本账：300 条 ≈ 15 万 token，全量 10 078 条 ≈ 500 万 token（33 倍）。
- 金标准：40 篇**双盲**（两位标注者各自先落盘、再合并），κ ≥ 0.6 才可用于校准；κ < 0.6 回去改判据，不改模型。

**文件与命令（谁标谁落盘，不许先看对方）**

| 文件 | 谁写 | 内容 |
| :--- | :--- | :--- |
| `data/gold_40_candidates.csv` | 脚本 | 40 条盲标输入：只有 `seq/ut/title/abstract_1200` |
| `data/gold_40_sampling_key.csv` | 脚本 | 层别 + 分数，**标注者不得先看** |
| `data/gold_40_labels_deepseek.csv` | 标注者 #2 | 40 条判定 + 引文 |
| `data/gold_40_labels_glm.csv` | 标注者 #1 | 同上（独立完成） |
| `data/gold_40.csv` | 合并脚本 | 一致→该标签；分歧→`uncertain`；含 `agreement` 列 |
| `data/top30_candidates_blind.csv` | 脚本 | Q5 用的 30 条盲标输入（无序） |
| `data/top30_labels_*.csv` → `top30_labels_merged.csv` | 同 | Top30 一致 include 数（门槛 ≥27） |

```bash
.venv/bin/python scripts/36_blind_merge.py emit-top30        # 生成 Top30 盲标输入
.venv/bin/python scripts/36_blind_merge.py merge --task gold # 两份齐了才算 κ
.venv/bin/python scripts/36_blind_merge.py merge --task top30
```

合并脚本会先校验每条 `evidence_quote` 是否**逐字出现在题名/摘要里**，不符即判 `uncertain(quote_mismatch)`——
这一步专门拦「AI 编一句看起来像原文的话」。

**交接纪律（本项目踩过坑，写成硬规则）**

- 交付盲标文件时，消息里**只允许**出现：路径、条数、列名、格式约定。
- **禁止**出现：任何一条的判定、理由、分布统计（「34 include / 4 exclude」也不行）、Top30 是否全 include。
- 违反的后果不是「多知道一点」：它让 κ 从「两个独立读者一致」退化成「两个知情者复述一致」，
  而后者正是本教案反复强调不能当金标准用的东西。
- 复核兜底：另一方可要求**换种子重抽 + 零披露重标**（本项目 v2 复盲即此流程），成本约 20 分钟。

**两轮标注文件**（v1 披露态 / v2 干净态，勿混用）

| 轮次 | 候选文件 | 标注文件 | 合并产物 | 用途 |
| :--- | :--- | :--- | :--- | :--- |
| v1 | `gold_40_candidates.csv` | `gold_40_labels_*.csv` | `gold_40.csv`（含 `provenance=disclosed_state_P3-INC-1`） | 仅过程证据 |
| **v2** | `gold_40_v2_candidates.csv` | `gold_40_v2_labels_*.csv` | `gold_40_v2.csv` | **Q6 放行依据** |
| v1 | `top30_candidates_blind.csv` | `top30_labels_*.csv` | `top30_labels_merged.csv` | 仅过程证据 |
| **v2** | `top30_candidates_blind_v2.csv` | `top30_labels_*_v2.csv` | `top30_labels_merged_v2.csv` | **Q5 放行依据** |

### 第 5.1 步 · κ 门与流行率（本项目最值钱的一课）

**四幕剧，每幕都有据可查**

| 幕 | 发生了什么 | 一致率 | κ | 门 |
| :-: | :--- | ---: | ---: | :-: |
| ① | v1 标注，但交接消息披露了对方结论（P3-INC-1） | 1.000 | 1.000 | **无效**（知情者复述） |
| ② | v2 换种子重抽、零披露，干净轮 | 0.925 | **0.469** | **FAIL**（<0.6）→ 触发「回改判据」 |
| ③ | prompt p2 补三条边界 + 边界加密集 24 条 | — | — | 判据修订（不动模型） |
| ④ | v3 边界复测，流行率 0.542（均衡） | 1.000 | **1.000** | **PASS**（Q6b） |

**②为什么不是「标注质量崩坏」，而是 κ 悖论**

v2 样本里 36/40 都是 include（流行率 0.925）。随机一致的期望本来就高，κ 会把「高流行率 + 高原始一致」
压成低分。同一份数据并列三个指标：

| 指标 | v1 | v2 | v3 | 读法 |
| :--- | ---: | ---: | ---: | :--- |
| 一致率 | 1.000 | 0.925 | 1.000 | 最直观，但不校正运气 |
| Cohen's κ | 1.000 | **0.469** | **1.000** | **门用它**（协议 ≥0.6） |
| PABAK | 1.000 | 0.850 | 1.000 | 用 2p−1 校正流行率 |
| Gwet's AC1 | 1.000 | 0.919 | 1.000 | 对偏斜最稳健 |
| 流行率 | 0.850 | 0.925 | 0.542 | κ 的可信区间依赖它 |

**怎么用**：κ 是门，PABAK/AC1 是解释（告诉你「没过门是判据空白，还是真吵架」）。
**不要拿 AC1 去绕门**——那是「换个指标直到通过」，比 κ 低更糟。

**②的分歧是结构化的**：3 处**全部落在 include↔uncertain**，零 include↔exclude 硬冲突。
两人对「在不在甲醇这条线上」没有根本冲突，只是三种情况判据没写：

1. 光催化 CO₂ 制甲醇算不算 → p2 规则①：主题即非热催化 → exclude；
2. CAMERE 的 RWGS 环节算不算 → p2 规则②：甲醇生产链工艺环节 → include；
3. Ag/In₂O₃ 调选择性算不算 → p2 规则③：甲醇选择性为核心量 → include。

**④为什么必须换题重测**：拿原 40 条再标一次只测「记忆」；v3 用 24 条边界题（非热催化 / 工艺链 /
选择性各 8 条，排除 v1+v2 已用 UT），才测「判据」。结果三类题全部由「判断分歧」变成「规则应用」。

**两条必须原样保留的诚实口径**

1. **v3 的 κ=1.000 是知情者一致的上限值**：两位标注者都读过 p2 判据，它证明的是「规则写得够清楚，
   两个人照同一条规则会走到同一个答案」，**不是**「两批独立读者天然一致」。
2. **n=24，CI 宽**：v3 是内部证据，用于回答「判据修订有没有效」，不用于对外宣称标注质量。

> **教学结论**：一个「失败」的 κ（0.469）比一个漂亮的 κ（1.000）信息量大得多。
> 前者告诉你判据缺三条，后者只说明两个人说过同一句话。

### 第 6 步 · 人工确认 30 篇

打开 `out/top30.xlsx` 的 `01_Top30` 页：每篇都给「入选理由」（如「题名点明 CO2 加氢；催化剂 Cu/ZnO；2026 年」）。
低分可疑项去 `03_淘汰留证` 页反查。**决定下载哪些，是你的判断，不是脚本的判断。**

### 第 7 步 · 质检与归档

```bash
.venv/bin/python scripts/50_check.py            # Q1–Q10 一键质检
.venv/bin/python scripts/50_check.py --rerun    # 连跑两次比对哈希（证明可复算）
```

## 4. 本例实测漏斗（可直接写进论文方法学）

| 阶段 | 条数 | 含义 |
| :--- | ---: | :--- |
| 记录总数 | 10 078 | 11 个 ciw 解析后 |
| 不含 methanol | 1 804 | 连话题词都不含 |
| 非热催化（电/光/等离子/生物） | 1 223 | electro 553 / photo 512 / plasma 113 / bio 45 |
| 硬排除（题名） | 345 | 燃烧/发动机 102、重整 90、MTO 51、生物柴油 44、燃料电池 43、氧化 8、膜分离 6、溶剂 1 |
| 无体系词（topic2） | 2 205 | 不是 syngas/CO2 加氢语境 |
| 无合成意图（intent） | 376 | 提到甲醇但不是「合成/制备」 |
| **候选池** | **4 125** | 进入打分 |
| Top30 | 30 | 六类目覆盖，标签 30/30，综述 4 篇 |

守恒校验：`1804 + 1223 + 345 + 2205 + 376 + 4125 = 10 078` ✅

## 5. 已知局限（必须在报告里如实写）

1. **无引用量**：导出未勾 Times Cited，`TC` 全 0，未按影响力加权；需要时可用 Crossref 在线补数（脚本未默认启用）。
2. **无作者关键词**：`DE/ID` 字段不存在，语义线索只有题名+摘要。
3. **模式只判题名**：池内 **417 条**摘要提到电/光/等离子体（electro 332 / photo 47 / plasma 27 / bio 11），
   多为背景或对比引用。已用 `mode_in_abstract` 列标出，抽 10 条判读即可确认无误伤。
   **另有 41 条**被模式淘汰、但题名属「过程/系统分析」（TEA、工艺设计、㶲分析、LCA）——
   它们常是「绿电/等离子体供氢 + 常规合成甲醇」，对催化剂调研不是首选但**不是无关**。
   `03_淘汰留证` 页第 3 列 `mode_borderline=1` 即这批，建议人工扫一眼再决定要不要人工补回。
4. **196 条无摘要**：走 `uncertain`，不进 Top30；请人工扫题名。
5. **催化剂标签覆盖率 60.4%**：其余 `unlabeled` 实测 **1 634 条**（以 `out/stats.json` 的
   `pool_unlabeled_1634` 为准；plan 阶段的参考值 1 635 是分类改为「题名优先」前的旧数，差 1 条）；
   这些多为 TEA/过程模拟/机理综述，本身不点催化剂名；
   **不强行贴标签**，Top30 内保证 100% 有标签。
6. **金标准是 AI 双盲标，不是人工金标准**：两位标注者都接触过规则设计，κ 只证明「两个知情者一致」。
7. **分数不是绝对质量**：它衡量「与本课题检索意图的匹配度」，综述与经典老文献也会高分。

## 6. 六个坑（都踩过）

| 坑 | 后果 | 正确做法 |
| :--- | :--- | :--- |
| 把 ciw 文件头当归档记录 | 多出 11 条空记录 | 按 `PT` 起 / `ER` 止切分 |
| 用裸 `solvent` 做硬排除 | 误杀 26 条**液相甲醇合成**（研究溶剂效应） | 只排除 `as a solvent / solvent for / mobile phase` |
| 用 `direct methanol` 排除 DMFC | 误杀 4 条制甲醇论文（含 In2O3 案例） | `direct methanol fuel` + `\bDMFC\b` |
| 用 `engine` 排除燃烧 | 吃掉 153 条 `engineering` | 单词型排除词一律 `\b` |
| 把 Cu/ZnO 标成 ZnO-based | 分类结论整体错位 | 复合体系优先：Cu+Zn 同现 → Cu-based |
| 直接取分数前 30 | 30 篇 12~15 篇同质 | 类目配额 + 综述保底 |
| **交接消息里报了逐项标注结果** | 对方在**已知你结论**的状态下标注，双盲失效，κ 只剩过程意义 | **双盲的盲，盲到交付为止**：交接只说「文件在哪、有多少条、什么格式」，一个字都不许提哪条判了什么 |

## 7. 换到别的课题怎么改（6 个变量）

| 变量 | 位置 | 本例 | 换课时改什么 |
| :--- | :--- | :--- | :--- |
| `rules.topic2.patterns.topic2` | terms.json | syngas / CO2 hydrogenation | 你的体系词 |
| `rules.intent.patterns.intent` | terms.json | methanol synthesis… | 你的目标产物/过程词 |
| `rules.hard.patterns.*` | terms.json | fuel cell / biodiesel… | 你的排除域（请务必只看题名） |
| `scope.modes` | terms.json | `["thermal"]` | 若做电催化改成 `["thermal","electro"]` |
| `catalyst.order` | terms.json | Cu/Pd/In2O3/双金属 | 你的材料体系分级 |
| `quota.by_catalyst` | terms.json | 10/4/5/4/4/3 | 你的类目配额 |

改完跑 `50_check.py`：9 条催化剂回归 + SQL/Python 交叉校验会自动告诉你哪里改坏了。

## 8. 与本课程第三课的关系

`ai-for-mat-science/lesson03` 的文献页曾在一次改版中被删除（离线、无密钥的教学演示）。
本目录是**另一件事**：不联网、不需要 API key、不依赖任何网页，纯本地脚本 + DuckDB；
教案只教「怎么把 1 万条压到 30 条」这一件可迁移的工程动作。
若要把本目录并入课程仓，整目录拷到 `lesson03/demos/04_literature_triage/`，
只需把 `scripts/lit_rules.py` 里的 `SRC_DIR` 指向数据目录。

## 9. 复算命令（结项时逐条贴输出）

```bash
bash scripts/00_setup_env.sh
.venv/bin/python scripts/10_ciw_to_csv.py --src ..
.venv/bin/python scripts/20_load_to_duckdb.py
.venv/bin/python scripts/30_screen_score.py
.venv/bin/python scripts/40_export.py
.venv/bin/python scripts/35_gold_candidates.py
.venv/bin/python scripts/50_check.py --rerun
```

预期：`Q1–Q4、Q7–Q10 PASS`；`Q5/Q6 PENDING` 直到 40 篇双盲标注合并完成。
