# 05 · Demo 0→1 最小启动包（空白文件夹初始状态）

> 对应 PPT v9 Demo 01（上）与预演 `2026-12-20` 现场演示：把输入数据、内联 CDC 的启动入口和简化 Skill 拷进一个空白文件夹，再启动 AI 从 0 跑完「需求 → Story / Plan → Review → 人工过闸 → 执行 → Audit」。
> 本目录就是**开跑前的初始快照**，不包含运行后生成的 `docs/plan/`、脚本与 `out/` 产物——那些产物保存在 `01-story01-.../` 与 `02-story02-.../` 作为参考结果。

## 目录内容（与预演现场拷贝一致）

```text
05-demo-0到1最小启动包/
├── AGENTS.md                  ← 内联 CDC 的 Agent 入口（从 00-skills 拷入）
├── CLAUDE.md                  ← 与 AGENTS.md 字节一致
├── 01-input/
│   ├── 科研需求/
│   │   ├── 文献整理问题.md     ← 学生原始需求与检索式
│   │   └── 催化剂分类.png      ← 分类参考图
│   └── 原始数据集/
│       ├── savedrecs1–11.ciw.gz  ← 11 个文件 / 10 078 条记录（只读原件）
│       ├── sample_10_annotated.txt ← 10 条样例，第 1 条逐字段中文标注（其余保持原始格式）
│       ├── SHA256SUMS.txt
│       └── README.md
├── Skills/
│   ├── cdc-rules-simplified/          ← CDCA 工作流 Skill
│   └── duckdb-json-parse-simplified/  ← DuckDB 本地清洗 Skill
├── PROMPT_plan_v1.md           ← 初始 Prompt（复制即用：让 AI 只落盘 Plan V1）+ 后续追加 Prompt 模板（5 行小尾巴 + 2 段审核 Prompt）
└── README.md                  ← 本文件
```

## 现场怎么跑

1. **启动第一个 AI（执行）**：在文件夹内启动 **Claude Code**（`Claude Code + DeepSeek V4.1 Flash`），确认它读取了根目录的 `AGENTS.md` / `CLAUDE.md` 与 `Skills/`（也可在 VS Code 中打开该文件夹操作）。
2. **粘贴初始 Prompt**：把 [`PROMPT_plan_v1.md`](PROMPT_plan_v1.md) 的代码块整段发给 AI（路径已按本包相对路径写好；后续追加的小尾巴 Prompt——5 行落盘约束 + 2 段审核 Prompt——也在同一文件下半部分）。
3. **第一轮只让它出 Plan**：DeepSeek 按 CDCA Story 结构在 `docs/plan/YYYYMM/story_.../plan_..._v1.md` 落盘 Plan V1，**本轮停机、先不施工**。
4. **第二个 AI 独立 Review**：启动 **OpenCode**（`OpenCode + GLM 5.3 Flash`），让它按 Plan 独立审查并落盘审核意见（两个 Agent 在同一工作目录打开，但上下文各管各的，审核只看最终落盘文件）。
5. **人工过闸**：自己从头读一遍 Plan，把意见和 Review 一起返还给 DeepSeek → V2 / V3 收敛（通常 2–3 轮，经验上限 ≤ 7 轮；超 3 轮有分歧就由人拍板）。
6. **执行与验收**：执行后让第二个 AI 做实施后 Review；自审并 Commit。AI 打分只是初筛，专业证伪与证否由人拍板。

## 与预演转录的对应

- 预演中现场拷贝的内容：`01-input` 的需求文档 + 数据集、`AGENTS.md` 与 `CLAUDE.md`（两个 Engine 入口）、`Skill` 文件夹（简化 CDC / DuckDB 技能）。
- 后续追加 Prompt（小尾巴：5 行落盘约束 + 2 段审核 Prompt / 返还执行 Prompt）已统一收在 [`PROMPT_plan_v1.md`](PROMPT_plan_v1.md) 下半部分，不再单独维护重复文件。
- 初始 Prompt 已按 2026-12-20 实测 `promt-20261220.md` 优化并改为包内相对路径，集中放在 `PROMPT_plan_v1.md`，用于第一轮生成 Plan V1。

## 边界说明

- `01-input/` 为只读原始输入，请勿修改或删除。
- 元数据与校验清单：`01-input/` 原始数据集由 Story01 的 `01-input/原始数据集/` `git mv` 迁入（原 Story01 仅保留 `sample_10_annotated.txt` 样例）；哈希清单 `01-input/原始数据集/SHA256SUMS.txt` 随包保留。
- 完整参考结果：见 `01-story01-1万篇文献筛选出top30/`（Plan v1–v3、Review / Audit、SOP、Top30）。
