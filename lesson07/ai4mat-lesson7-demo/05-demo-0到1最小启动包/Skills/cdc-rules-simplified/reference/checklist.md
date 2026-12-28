# Story 执行前/提交前检查表

## Plan 阶段
- [ ] 已实取时间戳 `date +%Y%m%d_%H%M%S` 命名
- [ ] 新 Plan 首行链接全部历史版本（如有）并声明 Supersession
- [ ] Intent Baseline 为逐字原话 + 时间戳
- [ ] Target / 非目标 / Impact Radius / File Changes 精确到路径
- [ ] Acceptance 可机器验证
- [ ] Risk 含回滚策略
- [ ] 停机等待用户「执行 / Proceed」

## 执行前
- [ ] 开工前取证：原始数据/只读资产 sha256、环境版本
- [ ] 只读资产零改写承诺
- [ ] 输出目录/文件名与 Plan 一致

## 执行后 / 提交前
- [ ] 每条 Acceptance 有实测输出（PASS/FAIL/PENDING 与数字）
- [ ] 可复算产物执行双跑哈希（如适用）
- [ ] 原始数据/只读资产前后 sha256 一致
- [ ] audit 落盘（含 Phase 2.5 自检确认）
- [ ] 暂存区仅本次 Story 文件（禁止 `git add -A`）
- [ ] 提交信息含 `[Ref]` + ≥2 语义标签
- [ ] 高危区才加 `[Critical]` + 人工批准 + 台账
