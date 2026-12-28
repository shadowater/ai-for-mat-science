# 初始 Prompt · 生成 Plan V1（CO2 加氢制甲醇：1 万篇文献 → Top30 精读）

> 用法：在 `05-demo-0到1最小启动包/` 根目录启动 **Claude Code（执行窗口，DeepSeek V4.1 Flash）**（已读取 `AGENTS.md` / `CLAUDE.md` 与 `Skills/`）后，把下面代码块整段粘贴发送。**本轮只让它产出 Plan V1，不执行施工。** 审核窗口用 **OpenCode + GLM 5.3 Flash** 独立 Review。

```text
我的科研需求见文件：01-input/科研需求/文献整理问题.md

本轮目标：从 01-input/原始数据集/ 中约 1 万篇 WoS 文献（savedrecs1-11.ciw.gz，gzip 压缩的 .ciw 文本，只读原件）里，先剔除与 CO2 加氢制甲醇无关的文献，再建立可解释的打分机制对候选文献排序，最终筛选出 Top30 作为精读清单。结果以 xlsx 输出，且必须写明每一篇入选 Top30 的依据（筛选与打分过程、理由）；中间过程可以使用 csv 供人阅读使用。

数据处理要求：
1. .ciw 是文本文件，请先转为一维表（一行一篇，表头为字段缩写）；
2. 使用 DuckDB + Parquet 加速分析；
3. 请加载并使用 Skills/duckdb-json-parse-simplified 与 Skills/cdc-rules-simplified 两个 Skill；
4. 01-input/ 为只读原始输入，不得修改或删除；本轮不执行数据清洗与脚本施工。

本轮请按 CDCA 的 Story 分片结构，只落盘 Plan V1（先不要执行）：
- 落盘路径：docs/plan/YYYYMM/story_YYYYMMDD_HHMM_{desc}/plan_YYYYMMDD_HHMMSS_{desc}_v1.md
- 时间戳必须用 `date +%Y%m%d_%H%M%S` 实取，禁止编造
- Plan 需写清：意图与边界、数据事实、筛选与排除规则、打分维度与权重、Top30 产出格式、验收门禁、待我确认的决策点
- Plan 需要经过我的审核确认，你才能进行下一步；本轮请停机等待审核
- Plan 只增不改：新版全量取代旧版并保留历史版本（v1 为新建）
```

---

## 后续追加 Prompt 模板（短指令，让 AI 更稳定按意图执行）

> 在初始 Prompt 之外，每一步再追加明确的文本指令，相当于运行时刹车：**预装宪章建立默认重力场，但模型仍有概率漂移；每一步追加明确的文本指令，能让 AI 更稳定地按我的意图执行动作。**

### 1) Plan 落盘约束（每轮 Plan 更新 / 复审时追加）

```text
请按照 cdca Story 分片结构，先落盘到 plan：
- plan 命名方式 plan_yyyymmdd_hhmmss_{desc}_{ver}.md
- plan 需要具体到时间（date +%Y%m%d_%H%M%S）
- plan 需要经过我们审核你才能进行下一步
- plan 是废弃前一版，全量更新，历史版本保留（如果是 v1 则新增即可）
```

### 2) 请求第二 AI 审核并落盘（在 OpenCode / GLM 审核窗口使用）

```text
请审核 并对 DeepSeek 老弟给出审核意见 并将审核意见落盘
```

### 3) 把审核意见返还给执行 AI（在 Claude Code / DeepSeek 窗口使用）

```text
来自 GLM 的审核 请查收
（后接审核意见 / review 文件路径，请按意见更新 Plan v2 / 修订）
```
