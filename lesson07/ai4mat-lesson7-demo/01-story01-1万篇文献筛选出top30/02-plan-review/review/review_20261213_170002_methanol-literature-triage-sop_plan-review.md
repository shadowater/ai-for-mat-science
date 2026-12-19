# Plan 审核意见（第 2 轮）· methanol-literature-triage-sop v2（P0 闸门）

> **审查者**：Claude Code（GLM-5.3-flash · 2026-12-13 会话），独立上下文；与起草者（DeepSeek V4.1）**异构家族、不同主体** → 对抗式外部审查，效力档位 A。
> **性质**：Phase 1 → 1.5 规划审核第 2 轮；不是 §9.3 边界审计（P6 另行安排，见第四节第 8 条）。
> **审核输入**：plan v2 全文；需求方 D4 指令（「我只是作为一个工程，我不是本专业的……用异构 AI 审查」）；审查者对 11 个 ciw 的**全量独立复算**（脚本见附录，规则按 v2 文本最字面实现）。
> **关联**：[plan v2](plan_20261213_165004_methanol-literature-triage-sop_v2.md) · [第 1 轮审核](review_20261213_164148_methanol-literature-triage-sop_plan-review.md) · [plan v1](plan_20261213_163403_methanol-literature-triage-sop_v1.md)

## 结论

**方向全部通过，数字基础要返工。** v2 对 R1–R11 的吸收是实质性的（四级漏斗、stage 全留证、mode 闸门 + scope 开关、D3 实测升级、批量协议、附录 B/C 质量都高）。但本轮独立复算发现：

1. **守恒方程的六个数字有五个用 v2 白纸黑字的规则复算不出来**（R12）——根因诊断指向「文件头被当成记录块」（10 089 之迷）；
2. 两个**实锤正则缺陷**（R13/R14，有受害论文标题为证，其中一篇是 In2O3 教材案例级 Top30 候选）；
3. 一个**催化剂域逻辑错位**（R15，Cu/ZnO 会被标成 ZnO-based）；
4. 交付包落在被 gitignore 的目录里，主交付物**零版本控制**（R16）。

v3 修订 R12–R17（R18/R19 顺手）+ 需求方三句话（D1 确认 / 第三家仲裁模型 / 异构审计授权）后即可开工。D4 按需求方指令给出 **A′ 异构双盲标协议**（第四节），无需需求方做领域判读。

## 一、独立复算总表（脚本见附录；规则 = v2 文本最字面实现）

| 项 | v2 声称 | 审查者复算 | 判定 |
| :--- | ---: | ---: | :-: |
| 文件 / 记录块 / 唯一 UT | 11 / 10 089 / 10 078 | 11 / **10 078** / 10 078 | ⚠️ R12 根因 |
| UT 重复 | 需去重（暗示 >0） | **重复 = 0** | ⚠️ R12 根因 |
| no_methanol | 1 804 | 1 804 | ✅ 精确命中 |
| mode | 1 152（electro 473 / photo 516 / plasma 118 / bio 45） | 1 404（754 / 497 / 113 / 40） | ❌ R12 |
| hard | 473 | 444 | ❌ R12 |
| topic2 | 2 210 | 2 201 | ❌（差 9）R12 |
| intent（淘汰数） | 371 | 1 550（题名字面）/ 73（题名+摘要） | ❌ R12 |
| included | 4 068 | 2 675（题名）/ 4 152（题名+摘要） | ❌ R12 |
| 守恒和 = 10 078 | ✅ | ✅ | ✅（但只证明分桶完备，不证明桶界正确） |
| Unicode 变体（en/em-dash、₂、U+00A0） | 0 | 0 / 0 / 0 / 0 | ✅ |
| 无摘要（唯一记录口径） | 196 | 196 | ✅（v1 的 207 是块口径，两说皆真） |
| 年份 1987–2027 / DOI 9 674（3 组重复）+401 无 / PT J 9 756·C 269·S 53 | 同 | 同 | ✅ |
| 题名含 electro* | 872 | 874（含 CO2RR） | ≈✅ |
| 题名含 CO2 reduction | 446 | 360 | ⚠️ 口径未注明（R12 同病） |
| ai-for-mat-science 未跟踪 = 7 条 | 7 | 7 | ✅ |
| uv 0.11.8（homebrew） | ✓ | ✓ | ✅ |
| duckdb 2.0.1 + openpyxl 3.1.5 venv 已装 | ✓ | **未找到 venv 痕迹，未能复核** | ➖ R19 |
| demo01 「不在任何 git 仓内」 | 声称 | **在 workspace 仓内，被 `.gitignore` 的 `ai4s/` 忽略** | ⚠️ R16 |

口径声明：本表复算不是指 v2 造假，而是证明 **v2 文本不足以复现 v2 报告的数字**——分叉点从 mode 开始（no_methanol 精确命中说明解析、去重、归一化完全对齐），差异全部来自「规则文本没钉死口径」。

## 二、根因诊断：10 089 之迷（高置信推断）

- 审查者解析器以 `PT ` 行起、`ER` 行止切分，得 **10 078 块 = 10 078 唯一 UT，真实重复 = 0**；`grep -c '^PT '` 亦为 10 078。
- v1/v2 的 10 089 = 10 078 + 11，恰为每文件一个：**11 个文件的 `FN/VR` 文件头被当成了「空记录块」**。v1 所称「头部 11 个空块」实为 11 个文件头。
- 连锁推论：UT 去重实际删除的是 **11 个 UT 为空的伪记录**，不是真实重复；「4068 vs 4057 的 11 条差」疑同源；全数据集唯一真实重复是 3 组重复 DOI（我复核 9 677 有 DOI / 9 674 唯一，✅ 与 v2 一致）。
- 影响：结论方向不变（10 078 条、UT 主键、去重作防御措施），但教案事实段必须改写——把「去重修数据」改成「去重是防御，本例 0 重复」，**否则教案教给学生一个错误事实**。

## 三、发现清单（R12–R19，接第 1 轮编号）

### R12 · 「实测基线」不可复算 + Q1 硬编码常数（blocker for Q1 as written）

- 证据：第一节复算表。intent 字段域三种可能给出 1 550 / 73 / 371 三个答案；mode 的 electro 字面子串 754 vs 473（疑只匹配复合词）；hard 444 vs 473。另：v2 的 `mode.electro=473` 与 `hard=473` 同值，两个不同桶同数值，提示实现可能存在混叠，diff 时顺带核查。
- 处置：
  1. **terms.json + `30_screen_score.py` 提前为 P2 第一步**；每条规则钉死三要素：**作用字段**（title / title+abstract）、**词边界策略**（子串 or `\b`）、**词表来源**（terms.json 唯一真源）；
  2. 漏斗数字由脚本实测写出 `stats.json`，plan 内数字**降级为「原型参考值」**；
  3. **Q1 重写为运行时断言 `sum(stages) == n_unique_ut`（去重前块数、文件头数分开报告），字面常数只作文档基线**——否则 P2 存在「脚本被魔法数字倒逼」的风险；
  4. 审查者复算脚本已存 Story（附录），DeepSeek 可直接 diff 定位口径差。

### R13 · `direct methanol` 硬排除回归（v1 正确，v2 改宽；实锤）

v1 写的是 `direct methanol fuel`；v2 缩成 `direct methanol`。实测题名含 `direct methanol` 且不含 `fuel` 的 **4 条全部是制甲醇相关，全部会被误杀**：

```text
a preliminary attempt of direct methanol synthesis from biomass pyrolysis syngas over Cu/ZnO/Al…
improving biomethanol synthesis via the addition of extra hydrogen to biohydrogen…
indirect methanol synthesis from CO2 through high-efficient dimethyl carbonate hydrogenation…（子串陷阱：indirect 也命中）
additively manufactured zirconia-supported indium oxide catalysts and their performance in direct…（In2O3 教材案例级，Top30 候选）
```

- 修法：改回 `direct methanol fuel`（+ `\bDMFC\b`）；`indirect` 子串陷阱顺带消失。

### R14 · `engine` 子串误杀（正则边界；实锤）

题名含 `engineer*` 共 **153 条，其中 132 条甲醇相关**，会被 `engine` 子串硬排除。例：

```text
methanol synthesis chemistry and process engineering aspects — a review…
engineering oxygen-vacancy functionality in MOF-derived CuO-ZnO catalysts for low-temperature CO2…（核心 Cu-ZnO 论文）
impact of LA engineered stable phase mixed precursors on physico-chemical features of Cu-based…
```

- 修法：单词型排除词全部加 `\b`（`\bengine\b|\bengines\b`；`\bmto\b|\bmth\b`——题名嵌入式 mto/mth 实测仅 1 条，一并解决）；词边界策略写进 R12 的三要素。

### R15 · 催化剂优先级域逻辑错位（Cu/ZnO → ZnO-based）

v2 优先序「双金属 > **单金属载体** > 泛 Cu 基」会让 `Cu/ZnO/Al2O3` 命中「ZnO-based（载体）」并压过「泛 Cu 基」——领域惯例与图 1 都把 CZA 归 **Cu 基**。

- 修法：复合体系命中（Cu 与 ZnO 同现、`CZA`、`CuZnAl`）→ Cu-based；`ZnO-based` 仅当 ZnO/ZrO2 出现且无 Cu/Pd/In/Ga 等活性金属同现；优先级改「词表特异性降序」；terms.json 内放 **8 条回归用例**：`CZA→Cu-based`；`ZnO/ZrO2→ZnO-based`；`Pd/Ga2O3→Pd-based`；`Ni-Ga→Bimetallic`；`In2O3→In2O3-based(beyond_fig1)`；`Cu/ZnO→Cu-based`；`ZnO 单独→ZnO-based`；`无命中→unlabeled`。

### R16 · 交付包 VCS 空洞（「不在任何 git 仓内」说法不准）

实测：demo01 位于 workspace git 仓工作树内，被 `.gitignore` 的 `ai4s/` 忽略——原件不进 git 没错，但**主交付物（SOP 教案 + 脚本 + terms.json）同样零版本控制**。

- 修法：P6 时把文本件（README ×2 / SOP / prompts / terms.json / scripts / requirements.txt）**镜像归档进 Story 目录**（本仓有版本控制）；大二进制（ciw / parquet / xlsx / out/）留 demo01。`01_原始数据说明.md` 的 sha256 清单照旧。

### R17 · 口径小修（nit ×3）

1. Target 图 `30_screen_score.sql` vs File Changes `30_screen_score.py`：统一为 `.py`（读 terms.json 生成 SQL）；
2. Q3 对 `scored.csv` 做 sha256，但管道产物是 `scored.parquet`——建议 30 脚本固定参数额外导出 `scored_for_hash.csv` 供哈希，或注明 parquet 固定压缩参数下字节稳定；
3. Q9 的 6 个 sheet 名在 v3 列出。

### R18 · Intent Baseline 纪律（延续第 1 轮 R8）

D1/D2/D3 裁决行是转述不是原话；v3 补需求方**逐字原话 + 精确时间戳**（含「主交付物是 SOP 教案」锚点句），并新增本轮 D4 节点（原话见第四节引文）。

### R19 · duckdb 环境证据落盘

审查者在 ai4s / docs / tmp（maxdepth 4）未找到 `pyvenv.cfg`，`duckdb 2.0.1 + openpyxl 3.1.5` 安装声称**未能复核**。P1 的 `00_setup_env.sh` 跑完把 `uv pip freeze` + 版本断言输出存 Story 附件；`50_check.py --env` 覆盖之。

## 四、D4 = A′ · 异构双盲标协议（回应需求方指令）

> 需求方原话（2026-12-13 16:5x）：「D4, 因为我只是作为一个工程，我不是本专业的，所以我其实只是处理个工程问题。至于如何验证，可能你可以提出一个用异构AI审查吧。」

需求方的角色重新定义：**不做领域判读，只做（可选）端点抽检 + 终裁放行。**

1. **采样**：DeepSeek 从 included 池分层抽 40（Top30 邻域 15 / 中分段 15 / 边界带 10——边界带含 excluded 邻近与无摘要条目），产出 `gold_40_candidates.csv`：仅 `ut / title / abstract_1200 / shuffle_seq`，**无分数、无规则命中、无标签**。
2. **双盲标**：标注者 #1 = GLM（本会话，异构家族）；#2 = DeepSeek（独立标，不得先看 #1 结果）。schema 沿用 `screening_prompt.md`（include/exclude/uncertain + evidence_quote + reason）。**顺序纪律：两份标注文件先各自落盘，后合并。**
3. **一致性**：一致率 + Cohen's κ ≥ 0.6（v2 L127 规则沿用）；κ < 0.6 → 回改判据，不改模型。
4. **仲裁**：分歧条目 → 第三家异构模型，**未读过 plan 的全新上下文**（候选 Gemini / GPT / Kimi，需求方指定一个可用者）；仲裁后仍分歧 → `uncertain`，不进校准集，计数入教案。
5. **需求方端点抽检（可选，5–10 分钟）**：10 条（5 个双 AI 一致 include + 5 个一致 exclude）只看题名回答「有没有明显离谱」——工程常识闸，不是领域复核。不做也行，Q6 如实标「纯 AI 金标、无人工监督」。
6. **留痕**：gold_40.csv 含 `labeler / model_version / prompt_version / timestamp / agreement / arbitration` 列；教案如实写「金标准 = 异构 AI 双盲标 + 第三家仲裁」，并把整套流程写成教案一节**《无领域专家时的可信标注法》**——需求方的约束变成课程资产。
7. **Q5 同步改写**：「人工核验 ≥27/30」→「异构双 AI 独立判 Top30，一致 include ≥27/30，分歧条目第三家仲裁」。
8. **§9.3 边界审计（P6）**：由异构模型执行（档位 A），输入三件套（意图链 + 完整 diff + 核心资产清单）；工具与动作由需求方一句话授权。**金标准标注 ≠ 边界审计**：标注是数据任务（AI 承担合规），审计是审查者角色（须异构外审、禁子 Agent）——两次调用分开，职责不混。

## 五、D1 / D2 / D3 状态意见

- **D2**（parquet + DuckDB 中间、xlsx 出、不做网页）：与需求方 duckdb 指令一致，**通过**。学生层引入 duckdb + openpyxl 后 v1「零依赖」卖点消失——已被 `00_setup_env.sh` + 锁版本 + CSV/MD 降级吸收，教案把「为什么不再零依赖」写成一行 trade-off 即可。
- **D3 绝断**（池内 level1+level2 全覆盖标签、图 1 不复现改分布表 + 三条口径差异、In2O3 显式扩展）：依据 `文献整理问题.md` 原文成立（分类是并列主需求），50.7% 覆盖率实测支撑充分——**通过，R15 优先级修正随行**。
- **D1**（落 `demo01/lit_triage_sop/`）：方向支持（第 1 轮 R6 自动消解、git 膨胀风险消失、学生拿整包），**但这是 v2 声称的需求方裁决，审查者会话记录中没有这句话**——请需求方一句话确认；确认则 v3 按宪章补逐字原话，否决则回 lesson03 方案（R6 重开）。

## 六、放行条件（P1 启动 checklist）

- [ ] v3 落盘：修订 R12–R17，R18/R19 顺手；首行链接 v1 + v2（迭代链）
- [ ] Q1 重写为运行时断言；漏斗数字标注「以 P2 脚本实测为准」
- [ ] R13 / R14 / R15 修入 terms.json 设计（含 8 条回归用例）
- [ ] 需求方三句话：① D1 确认与否；② 指定第三家仲裁模型；③ 授权 P6 异构边界审计工具
- [ ] P3 启动前 DeepSeek 产出 `gold_40_candidates.csv`（盲标文件），需求方在本会话说「开始盲标」即可
- [ ] v3 走快速复审：quick-check 四点（Q1 重写 / R13 / R14 / R15），10 分钟级，不必全文再审

## 附录 · 复算现场证据（2026-12-13 16:5x–17:00，审查者全量实测）

```text
# 解析：11 文件，PT/ER 门控切分 → 10 078 块；UT 唯一 10 078；重复 0；10 089 = 10 078 + 11 文件头（FN/VR）
# 勘验全中：Unicode 变体 0/0/0/0 · 无摘要 196 · 年份 1987–2027 · DOI 9677 记录/9674 唯一 · PT J9756/C269/S53
# 漏斗（v2 字面口径）：no_methanol 1804（精确命中）| mode 1404(e754/p497/pl113/b40) | hard 444 | topic2 2201 | intent 1550 | included 2675
# 漏斗（intent 改题名+摘要）：included 4152 → intent 淘汰 73
# 实锤受害：direct methanol 误杀 4/4 全相关（含 indirect 子串陷阱、In2O3 案例）；engine 子串 153 题中 132 篇甲醇相关
# electro* 题名 874（v2 报 872）；题名 CO2 reduction 360（v2 报 446，口径未注明）
# git：demo01 toplevel = ~/workspace，.gitignore L2 = ai4s/（v2「不在任何 git 仓内」不准确）
# ai-for-mat-science 未跟踪 = 7 条（与 v2 一致）；uv 0.11.8 ✓；pyvenv.cfg 未找到（duckdb 安装未复核）
# conda python 版本号 3.12.13 未复核；复算脚本：review_20261213_170002_methanol-literature-triage-sop_reverify.py
```

## 附记 · 需求方裁决补记（2026-12-13 17:05:10，追加于第 2 轮审核落盘之后）

需求方原话（逐字）：「异构审核AI，这只是我的建议，也就是说你可以把它写到SOP里面，但是具体目前如何实施的话，我们你可以用GLM五点三点Flash AI。就像我们现在做的呀，我们现在是用Deepseek v4.1 Flash作为执行，然后GLM作为审核呀，不是同样的道理吗？」

裁决内容：

- **D4 终版 = A″（搭档制即异构）**：DeepSeek V4.1 Flash（执行 / 标注者 #2）+ GLM-5.3-flash（审核 / 标注者 #1）。本轮**不引入第三家模型**——第 2 轮审核第四节第 4 条的「第三家仲裁」降级为 SOP 升级路径；分歧条目直接标 `uncertain`、不进校准集、计数入教案。κ ≥ 0.6 门槛不变，双盲标纪律不变（先各自落盘，后合并）。
- **SOP 写法**：《无领域专家时的可信标注法》一节教完整 2+1 版（双盲标 + 第三家仲裁），并如实注明本例实施为双标注者版、两位标注者均接触过规则设计——金标准独立性有限，κ 证明的是「两个知情者一致」，这句话原样写进教案。
- **P6 §9.3 边界审计 = GLM 独立会话执行**（与 DeepSeek 异构，档位 A）；需求方本条消息即为授权记录。
- **Q5** 按第 2 轮审核第四节第 7 条改写（异构双 AI 一致 include ≥27/30，分歧条目标 uncertain 并计数）。
- **D1**：按 v2 声称执行（落 `demo01/lit_triage_sop/`）；开工前需求方可一句话否决，未否决视为确认。
- 剩余放行条件：DeepSeek 出 v3（修 R12–R17）→ GLM quick-check 四点（Q1 重写 / R13 / R14 / R15）→ P1 开工；P3 盲标由 GLM 在本会话执行。
