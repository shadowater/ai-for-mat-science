# 00-skills · 给学生的简化技能与 CDCA 入口

本目录是 Lesson 7 Demo 的 `00-skills/`，面向不会编程或刚接触 AI Agent 的同学：把常用的工程流程与数据清洗套路压缩成可读、可复制、可离线使用的最小材料。

## 目录内容

| 文件 / 目录 | 作用 | 说明 |
| :--- | :--- | :--- |
| [`AGENTS.md`](AGENTS.md) | 给 Codex / 通用 AI Agent 的 CDCA 入口 | **教学简化版**：只保留 CDCA 工作流，已去除组织内部专属安全红线清单 |
| [`CLAUDE.md`](CLAUDE.md) | 给 Claude Code 的 CDCA 入口 | 与 `AGENTS.md` 字节一致，保证不同 Agent 读到同一约定 |
| [`development-workflow.html`](development-workflow.html) | **学生版 AI 辅助开发流程图（离线 HTML reference）** | 把 Slide 5 提到的两份历史参考（《CDC 7.0 多 Agent Story 驱动引擎 v6》与《我的 AI 辅助开发工作流·分享版》）浓缩成一页可共享的开发流程：角色分工、文件协议、三道人工闸门、迭代熔断、三个起手 Prompt 与最小实践。双击浏览器打开，无外部依赖 |
| [`cdc-rules-simplified/`](cdc-rules-simplified/SKILL.md) | 完整版教学 CDCA Skill | 含 Story/Plan/Review/Audit 规则、`reference/plan-template.md`、`reference/checklist.md`、`PROVENANCE.md` |
| [`duckdb-json-parse-simplified/`](duckdb-json-parse-simplified/SKILL.md) | 教学简化 DuckDB 本地 ETL Skill | JSON 即 text、先探结构、`unnest`、parquet；含可独立运行的 `scripts/demo_etl.py` 与 `PROVENANCE.md` |

## 先读哪一份？

- **想了解“研究/项目开发到底应该怎么组织”** → 先双击打开 [`development-workflow.html`](development-workflow.html)：它用一张流程图讲清“需求 → Story 文件沙箱 → Plan 迭代 → 人确认 → Code 迭代 → 独立审核 → 审计提交 → 人验收”，并解释为什么主控/执行/审核要分开、为什么文件只追加不覆盖、为什么最后必须由人验收。
- **想立刻在自己的项目里启用** → 把 `AGENTS.md` / `CLAUDE.md` 复制到项目根目录，配合 `development-workflow.html` 的“最小实践”步骤执行。

## 怎么用（给同学）

1. **想在自己的项目里启用 CDCA**：把本目录的 `AGENTS.md` 与 `CLAUDE.md` 复制到你的项目根目录（两份内容一致），再让 AI Agent 先读你的 `docs/plan/`。
2. **想理解整套流程**：读 [`cdc-rules-simplified/SKILL.md`](cdc-rules-simplified/SKILL.md)，并按 [`reference/plan-template.md`](cdc-rules-simplified/reference/plan-template.md) 写第一份 Plan。
3. **想清洗本地 CSV / JSON / Excel 数据**：读 [`duckdb-json-parse-simplified/SKILL.md`](duckdb-json-parse-simplified/SKILL.md)，运行 `duckdb-json-parse-simplified/scripts/demo_etl.py` 体验最小示例。

## 边界说明

- 以上均为**教学简化版**，只传递可迁移的方法论，不代表任何组织内部正式规范；不包含组织内部接口、内部路径或内部安全红线清单。
- 本目录与主机上的原始 `~/.claude/skills/` 完全隔离，原技能文件未被修改；来源与删改记录见各子目录的 `PROVENANCE.md`。
- 全部文件为纯文本、可离线阅读。
