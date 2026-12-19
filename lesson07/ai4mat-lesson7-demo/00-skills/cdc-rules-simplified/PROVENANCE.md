# Provenance · cdc-rules-simplified

- 来源参考：本机 `~/.claude/skills/cdc-rules/`（`SKILL.md` 与 `cdc.md`，CDCA 7.6.0；读取日期 2026-12-19）
- 原始 skill 未被修改；本目录为教学简化重写版。

## 保留的方法论主干

- 无文本不交互 / 单一事实源 / 证据先于结论
- Story → Plan → Review → Audit 目录结构与命名规则（实取时间戳、Plan append-only、Supersession）
- Track A/B 分级、Plan 必备字段、Phase 1.5 用户授权停机
- 验收门禁、双跑哈希、语义化提交与标签、十条简化红线

## 已剥离内容（面向课程去标记化）

- 批量仓库白名单（部署脚本只认固定仓库名清单）
- 内部治理根目录、个人绝对路径与全局镜像同步路径
- 特定内部仓库名、个人回溯性业务规则、历史归档索引与内部脚本清单
- 仓库专属扩展区（§15.7）部署细节与内部审计陷阱编号

## 新增内容

- `reference/plan-template.md`：通用教学 Plan 模板
- `reference/checklist.md`：执行前/提交前检查表

- `../AGENTS.md` 与 `../CLAUDE.md`：教学版 CDCA Agent 入口（两份字节一致；仅保留 CDCA，不含组织内部 10 条安全红线清单）
- `../README.md`：`00-skills/` 学生使用导航
- `../development-workflow.html`：学生版 AI 辅助开发流程图（整合 CDC v6 与 8/25 工作流分享两份历史文档，离线 HTML）
