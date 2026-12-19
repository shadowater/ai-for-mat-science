# Plan 审核意见 · methanol-literature-triage-sop v1（P0 闸门）

> **审查者**：Claude Code（GLM-5.3-flash · 2026-12-13 会话），独立上下文，未参与 plan v1 起草；
> 与起草者（DeepSeek V4.1）为**不同主体** → 对抗式外部审查，效力档位 A（供需求方决断参考，仍受用户授权约束）。
> **性质**：Phase 1 → 1.5 规划审核；**不是** §9.3 边界审计（后者属 P5 施工后流程）。
> **审核输入**：plan v1 全文；需求方审核指令（含 duckdb/parquet 新指引）；审查者现场独立实测（见附录）。
> **关联**：[plan v1](plan_20261213_163403_methanol-literature-triage-sop_v1.md)

## 结论

**有条件放行**：方向、骨架与事实勘验质量均达标，无推翻性缺陷。
v2 吸收 R1–R7 + 需求方对 D1/D2/D3 显式裁决后，即可进 P1（R8–R11 同批顺手改）。

## 一、独立复核结果（审查者实测，非转抄 plan）

| # | plan 声称 | 审查者实测 | 判定 |
| :-: | :--- | :--- | :-: |
| V1 | 11 个 ciw：10×1000 + 78 块 | 逐文件 `grep -c '^PT /^ER/^UT'` 全对上 | ✅ |
| V2 | 10 078 唯一 UT | `sort -u` = 10 078 | ✅ |
| V3 | TC 全 0 | 唯一值 = `10078 0` | ✅ |
| V4 | 无 DE/ID 字段 | `grep '^DE \|^ID '` 空 | ✅ |
| V5 | 系统 python3 3.14.3 无 pandas | ModuleNotFoundError 复现 | ✅ |
| V6 | Ref：`search_literature_demo.py` 纯标准库 | imports = argparse/json/re/urllib/pathlib | ✅ |
| V7 | Ref：`demos/README.md`、`3.2_data_mining.md` 存在 | 两者均在 | ✅ |
| V8 | 「只在 demos/README.md 加 1 行入口」 | **不完整**：实际导航页是 `demos/index.html`（meta refresh → 02，仅 02/03 两链接）；04 需 README + index.html **两处**各 1 行 | ⚠️ |
| V9 | 题名含 methanol 8 274 / 年份 1987–2027 / 摘要分位值 / 闸门命中 2 988 | **未独立复核**（多行字段需解析器，成本＞价值；随 P1 质检自然验证） | ➖ |

V8 牵出历史冲突：`demos/README.md` 明载「**已删除文献检索演示目录及导航入口**」（git：0bd2e83 备课含文献检索演示 → 0ba2533 重组 → 5d6d4a1 恢复 02/03 但未恢复检索演示）。04 是离线文件流水线，与当年被删的联网检索演示大概率不是一回事，但 v2 须写明这层关系，避免「复活已删功能」的观感 → R6。

## 二、总评

写得好的（v2 保留勿动）：

1. **事实先行**：数据事实勘验表是全 plan 最值钱的段落——每条事实都指向一个设计决策（TC=0 → 放弃引用排序；无 DE/ID → 打分只用题名/摘要；10 089 块 → 按 ER 分块）。审查者抽复核 4 项关键数字全部命中。
2. **成本账量化了「不能整包丢给 AI」**：300 条 ≈ 3%、33 倍差距，这是教案最有说服力的一笔。
3. **留证设计**：excluded.csv + 分项得分列 + matched_terms，符合「证据与意图双向绑定」。
4. **非目标、回滚、Track B 定级、高危区零涉及**：边界干净。
5. Q1–Q8 大部分机器可查，验收不靠感觉。

需要修的见下。**没有一条动摇三级漏斗主线**，全部是「让它真正可执行、可迁移」的补强。

## 三、发现清单

### R1 · Q8 缺样例输入，干净目录试跑无从谈起（should-fix）

- 问题：原件不入库（20 MB）+ 学生需 WoS 账号自导 → Q8「新机器按教案从 ciw 跑到 top30」没有输入可用，审查者在新机器上也复现不了。
- 修法：`data/sample_input/` 入库 `savedrecs11.ciw`（210 KB / 78 条，规模已勘验）；Q8 改为「用样例 ciw 全链试跑」；原件获取走「原始数据说明.md」。
- 依据：plan L107、L111、L130。

### R2 · 闸门淘汰 ~7 000 条无留证；行数守恒方程缺失（should-fix）

- 问题：第 3 步只写「硬排除 → excluded.csv」（L66）；闸门未过者（10 078 − 2 988 − 121 ≈ 7 000 条）连去哪都没写。Q7 只能抽查硬排除，**抽查不到「闸门误杀」——而闸门才是最大淘汰面**。
- 修法：
  1. excluded.csv 加 `stage` 列（`hard` | `gate`）+ 原因列，两个阶段的淘汰统一留证；
  2. Q1 升级为守恒方程：`10 078 = papers_scored + excluded(hard) + excluded(gate)`，`check_triage_outputs.py` 断言之；
  3. uncertain 是 papers_scored / excluded 内的**标志列**，不是独立文件桶——L149 的 `uncertain.csv` 与 L67 的「标 confidence=uncertain」自相矛盾，二选一（建议前者删除，用标志列）；
  4. 教案给「会被正确淘汰的邻近领域」对照示例：电催化 CO2RR 制甲醇论文写 "CO2 reduction" 而非 "CO2 hydrogenation"，会败于闸门②——这是**正确行为**（课题是热催化加氢），但要在 excluded.csv 里可见并写明理由，否则学生以为是 bug。

### R3 · duckdb/parquet 指引落点：分三层 + 环境前置（should-fix，需求方 2026-12-13 审核指令）

- 需求方原话：「数量大的话可以使用 ~/.claude/skills/duckdb-json-parse/ skill，转为 parquet & duckdb 解析」。
- **实测前置：skill 规范环境当前不可用**——`/usr/bin/python3`、`/opt/homebrew/bin/python3`、`miniconda3/bin/python3` 三处 `import duckdb` 全失败，miniconda pip 亦无 duckdb/polars。使用前需先补装（一次性），或本轮降级 stdlib 并登记。
- 分层落法（v2 写进 File Changes / 教案附录）：

| 层 | 引擎 | 理由 |
| :--- | :--- | :--- |
| 学生交付层（教案 3 脚本） | **保持 stdlib-only**（Q8 不变） | 10 078 条 / 20 MB < 1GB，属 skill 的内存段位；「无第三方依赖」是可移植性核心卖点 |
| 作者审计/校准层（Q5/Q6/Q7 抽查、金标准标注、分布统计、勘验交叉验证） | **DuckDB + parquet**（skill 范式：JSON 字段 text、DISTINCT ON 去重、summarize 摸列） | 矢量化 + SQL 可审计；产出 evidence parquet/csv 存 Story 附件 |
| 教案附录 | 「数据量大时的 DuckDB 通道」1 节，指向 skill SOP，不复制正文 | 触发条件写明（未来学生 50+ 文件导出再启用） |

- 另：数据事实勘验表建议用 DuckDB **复跑一遍**做两引擎交叉验证（grep/Python 一次 + SQL 一次，一致才写进教案）——skill 的「先探结构再写 SQL」套路正适合。

### R4 · 第 5 步缺 LLM 批量投喂/回收协议（should-fix）

- 问题：300 条怎么给 LLM 没写；学生用网页版逐条粘贴不现实。
- 修法：教案定死协议——每批 10–20 条（固定分隔符包 JSON 块）、回收为 JSONL、解析失败重试 1 次仍失败标 uncertain；300 条 ≈ 15–30 次调用；成本账顺带修正（批间共享 system prompt 省 token）。
- 依据：plan L86–91。

### R5 · P5 缺两件流程件（should-fix，宪章合规）

1. 台账登记：本仓约定 `docs/audit_traps/audit_traps_202612.md` + `README.md` 索引（File Changes 未列）；
2. §9.3 边界审计排期：本 Story **含脚本**，不属「纯文档豁免」，P5 应含 `review_*_boundary-audit.md`（档位 A 外审或 B 存疑待检，工具与动作由需求方指定）；
3. ai-for-mat-science 侧提交的 `[Ref]` 按宪章 §10 填母仓 plan **绝对路径**。
- 依据：plan L160–165。

### R6 · demos 入口两处 + 历史删除确认（should-fix）

- index.html 是实际导航页（V8 实测）；「已删除文献检索演示」历史须在 04 的 README 里写清差异（离线 / 无密钥 / 文件流水线），避免与既有决策隐性冲突。
- 依据：plan L102、L109；demos/README.md；git 0bd2e83→0ba2533→5d6d4a1。

### R7 · 所有 regex 前必须加 unicode 归一化（should-fix，正确性）

- 摘要中常见 `Cu–ZnO`（en-dash U+2013）、`CO₂`（下标 2）、不换行空格——ASCII 词表逐字匹配会**静默漏配**，直接打击闸门与打分的召回。
- 修法：匹配前统一 `–—− → -`、`₂ → 2`、多空白 → 单空格、casefold；催化剂词表写成「元素对 × 分隔符变体 `[ /-]`」生成规则，不手枚举（`CuZn|Cu-Zn|Cu/Zn`）。
- 依据：plan L66–67、L77；摘要中位 1 298 字符说明正文匹配面大。

### R8 · 意图链时间戳模糊 + 缺本轮新节点（nit，宪章 §4.2）

- `16:2x/16:3x` 不满足「时间戳列表」要求；v2 从会话记录补精确 HH:MM。
- 「主交付物是 SOP 教案」是**范围锚点**，必须逐字 + 精确时间。
- v2 追加本轮节点：需求方「数量大的话可以使用 duckdb-json-parse skill，转为 parquet & duckdb 解析」（2026-12-13 审核指令）。

### R9 · Q6 指标名实偏移（nit）

- 40 篇金标准上叫 precision@30 别扭；建议 precision@10（金标准内 Top10 相关率），全量 Top30 质量由 Q5 承担。
- 顺带如实写明：40 条抽查对「误杀率 ≤10%」统计效力有限（二项分布），它是启发式闸门不是统计证明。

### R10 · File Changes 路径基线注记（nit）

- `ai-for-mat-science/...` 在 workspace 根视角缺 `ai4s/` 前缀（实际 `~/workspace/ai4s/ai-for-mat-science`）。v2 表头加一句「路径基线：ai-for-mat-science 仓根，实际位于 ~/workspace/ai4s/」。

### R11 · 教案附 ciw 格式速查（nit，支撑「可迁移」承诺）

- 第 1 步附格式 spec：`PT` 开 / `ER` 结、字段 2 字母前缀 + 空格、续行 3 空格缩进；附「勾选不同导出项（DE/ID/CR/TC）后字段差异」小表——学生换一次导出就知道发生了什么。

## 四、对 D1/D2/D3 的审核意见（终裁权在需求方）

- **D1 = A**，附两条修正：路径写全（R10）、入口两处（R6）。B 破坏 lesson 组织、C 学生拿不到，均不推荐。
- **D2 = A**。CSV 分项列已是可审计形态，网页表是纯加法维护负担；未来若做，按 demos 既有「本地无 CDN」风格另立 Story。
- **D3 = A**。规则标签 + Top30 人工核对够用；B 的「vs 图 1 分布对照表」有教学价值但需全量标签核验，建议放 Phase 6 assess 回检时作为增值项再议，不进本轮 scope。

## 五、放行条件（P1 启动 checklist）

- [ ] v2 落盘：吸收 R1–R7，R8–R11 同批顺手；首行链接 v1（迭代模式，非 Supersession）
- [ ] v2 Intent Baseline 补精确时间戳 + 需求方 duckdb 指令节点（R8）
- [ ] 需求方对 D1/D2/D3 显式裁决（plan L167 阻断项仍然有效）
- [ ] duckdb 环境确认：先补装 or 本轮作者审计层降级 stdlib，二选一记录在 v2（R3）
- [ ] P1 启动后按 plan 执行阶段推进；P5 补齐 R5 两件流程件

## 附录 · 审核现场证据（2026-12-13，审查者实测）

```text
# 逐文件块计数：savedrecs1..10 PT/ER/UT=1000，savedrecs11=78 → 合计 10 078（与 plan 一致）
# grep -h '^UT ' | sort -u | wc -l → 10078（唯一 UT，与 plan 一致）
# grep '^TC ' 唯一值 → "10078 0"（TC 全 0，与 plan 一致）
# grep '^DE |^ID ' → 空（无关键词字段，与 plan 一致）
# python3 -V → 3.14.3；import pandas → ModuleNotFoundError（与 plan 一致）
# duckdb 探测：/usr/bin/python3 ✗ / /opt/homebrew/bin/python3 ✗ / miniconda3/bin/python3 ✗（skill 规范环境当前不可用）
# ai-for-mat-science 实际路径：workspace/ai4s/ai-for-mat-science（plan 相对路径缺 ai4s/ 锚点）
# demos/index.html：meta refresh → 02_molecular_smiles；导航链接仅 02/03 两处
# git log lesson03/demos/README.md：0bd2e83 备课含文献检索演示 → 0ba2533 重组 → 5d6d4a1 恢复 02/03（检索演示未恢复）
# 未独立复核项：题名 methanol 8 274 / 年份跨度 / 摘要分位值 / 闸门命中 2 988（多行字段解析成本＞价值，随 P1 质检验证）
```
