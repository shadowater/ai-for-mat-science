---
name: cdc-rules-simplified
description: 教学简化版 CDCA（Code / Document / Commit / Audit）研发流程。用于把“与 AI 协作”的过程固化为可审计文本：无文本不交互、Story/Plan/Review/Audit、Track A/B、验收门禁与语义化提交。当用户提到“CDCA”“开发宪章”“落 Story”“写 Plan”“代码审计”“无文本不交互”时触发。
---

# CDCA 研发流程（教学简化版）

> 说明：本文件是面向课程与个人项目的**简化教学版**，只保留方法论主干，不是任何组织的正式规范。
> 理念先行：**无文本不交互**——没有写入文本的意图、计划与证据，不进入代码施工。

## 1. 三条铁律

1. **单一事实源**：规则、计划、验收数字必须来自唯一文本文件（如 `rules/terms.json`、`plan_*.md`），不要在聊天记录里维护第二份。
2. **证据先于结论**：写到结论里的每个数字，都要能被脚本或原始数据复算；算不出来就标 `TODO` / `uncertain`，不许猜。
3. **只读边界**：原始数据、上游产物与历史证据默认只读；下游只消费、不改写；需要改动先写 Plan 并取得授权。

## 2. 工作区结构

```text
project/
├── AGENTS.md                 # 给 AI Agent 的入口约定（项目红线）
├── docs/
│   ├── plan/YYYYMM/
│   │   └── story_YYYYMMDD_HHMM_{desc}/
│   │       ├── plan_YYYYMMDD_HHMMSS_{desc}_v1.md
│   │       ├── plan_YYYYMMDD_HHMMSS_{desc}_v2.md
│   │       ├── review_YYYYMMDD_HHMMSS_{desc}_plan-review.md
│   │       ├── audit_YYYYMMDD_HHMMSS_{desc}.md
│   │       └── addendum_* / evidence logs
│   └── audit_traps/YYYYMM.md # 踩坑与审计台账（按月份分片）
└── src/ or scripts/          # 实际代码/数据脚本
```

- 时间戳必须由 `date +%Y%m%d_%H%M%S` 实取，禁止编造。
- **Plan 只增不改**：历史版本永远保留；新版本必须链接全部旧版本，并声明全量取代（Supersession）。
- 不做“隐形改版”：旧 Plan 不删除、不改写，只通过新 Plan 上链。
- 原始数据（如导出文件）设置只读；处理前后记录 sha256。

## 3. 变更分级（Track A / Track B）

| 轨 | 判据 | 动作 | 提交 |
| :--- | :--- | :--- | :--- |
| **Track A** | 纯机械替换；≤3 文件且无新增；不改变运行行为；秒级可回滚 | 豁免完整 Story，声明理由 | `chore(scope): ... [CDCA:trivial]` |
| **Track B** | 其余情况（含脚本行为、SQL、数据、规则、多文件、>100 行） | 完整 Story → Plan → 授权 → 执行 → 自检 → 审计 | 见 §6 |

**高危区**（资金/权限/全局状态机/生产基础设施）必须：显式人工批准 + 审计台账留痕（含高危区与回滚）+ 提交标记 `[Critical]`。

## 4. Plan（意图蓝图）必备字段

| 字段 | 要求 |
| :--- | :--- |
| First Principle | 本次变更遵循的最高决策公理（为什么这么做） |
| Intent Baseline | 用户原话逐字引用 + 时间戳；禁 AI 改写/摘要 |
| Target | 可验收的目标陈述 + 非目标（Scope Guard） |
| Impact Radius | 受影响文件/服务/风险等级 |
| File Changes | 精确路径清单（新增/修改/只读） |
| Data Flow | 状态流转与调用链 |
| State Transition | Before → After |
| Risk Assessment | 边界情况 + 缓解 + 回滚策略 |
| Acceptance Criteria | 机器可查的验收门禁（尽量写成脚本） |
| Ref | 素材、上游 Story、审计锚点 |

**Phase 1.5 用户授权**：展示「为什么这么做 / 不这么做代价 / 影响范围」后**停机**，等待用户回复「执行 / Proceed」，禁止规划后直接编码。

**Plan 全量作废（Supersession）**：新 Plan 首部写 `old Plan vN is fully superseded by this Plan`，并用「接棒登记」表列出字段旧值→新值。

参考模板见 [reference/plan-template.md](reference/plan-template.md) 与 [reference/checklist.md](reference/checklist.md)。

## 5. 执行与自检

- 严格按 Plan 变更点施工；偏离必须登记。
- 每个验收门禁打印实际数字（PASS/FAIL/PENDING），预期失败的历史项保留 FAIL，**不许静默改绿**。
- 对可复算任务：固定排序 + 定点格式导出 → 运行两次比对哈希（`sha256`）。
- 治理同步：施工是否使 `README / SOP / AGENTS` 过期？结项同批修正或登记承接。

## 6. 审计与语义化提交

施工结束写 `audit_{timestamp}_{desc}.md`：
- 变更清单 / git diff 摘要；变更前后哈希比对（原始数据/只读产物）。
- `[Phase 2.5 自检确认]`：每条 Acceptance 的实测结果。
- 边界检查：是否超出用户意图（范围蔓延）？是否偷偷改了只读资产？

提交格式：

```text
<type>(<scope>): <subject> [标签1] [标签2]

[Decision]: 本次架构选择的第一性原理。
[Legacy]: 技术债/逻辑陷阱根源（如适用）。
[Anti-Fragile]: 如何增强健壮性。
[Ref]: docs/plan/YYYYMM/story_.../
[Critical]: 高危区变更（如适用）
```

- type：`feat / fix / refactor / chore / docs / audit / plan / sql`
- 至少 2 个语义标签；Story 证据族（plan/review/audit/addendum）同批提交。
- 禁止 `git add -A`、`git reset`、`git stash`、`--no-verify` 等粗暴操作；提交前核对暂存区清单。

## 7. 十条简化红线

1. 不猜数字、不编造用户原话；
2. 不在只读资产上顺手改；
3. 不跳过写 Plan 直接大改；
4. 不把聊天当唯一证据；
5. 不在未授权时调用外部付费服务/外部 AI 审核；
6. 不提交无信息量的 message；
7. 不删改历史 Plan/审计；
8. 不让失败的门禁静默变绿；
9. 不在未批准下触碰高危区；
10. 不隐瞒执行中的偏差与局限。
