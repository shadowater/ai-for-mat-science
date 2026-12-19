# Plan 模板（教学简化版）

```markdown
# Plan vN · <标题>

> 历史版本：[v1](plan_..._v1.md) · [v2](plan_..._v2.md)
> Supersession：vN 全量取代 v1…v(N-1)。
> 状态：**待审核 · 停机中（未获「执行」前不施工）**

## First Principle
<最高决策公理>

## Intent Baseline（用户逐字原话 + 时间戳）
| 时间 | 来源 | 逐字原话 |
| :--- | :--- | :--- |
| YYYY-MM-DD HH:MM | 用户 | 「……」 |

## Target
<可验收目标 + 非目标>

## Impact Radius
<文件/服务/风险等级/Track>

## File Changes
- 新增：
- 修改：
- 只读不改：

## Data Flow
<数据从哪来、经过什么脚本、产出什么>

## 执行阶段
| 阶段 | 内容 | 预计 | 闸门/产出 |

## Acceptance Criteria
| # | 判据 | 验证命令 |

## State Transition
<Before → After>

## Risk Assessment
| 风险 | 缓解 | 回滚 |

## Ref
<素材、上游 Story、审计锚点>
```

命名：`plan_YYYYMMDD_HHMMSS_{desc}_vN.md`；时间戳实取 `date +%Y%m%d_%H%M%S`。
