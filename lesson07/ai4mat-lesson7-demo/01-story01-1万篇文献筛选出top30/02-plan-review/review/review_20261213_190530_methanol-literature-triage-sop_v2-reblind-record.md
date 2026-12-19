# v2 复盲记录 · methanol-literature-triage-sop（P3 · D4=A″ 干净轮）

> **标注者 #1**：GLM-5.3-flash（Claude Code）；**标注者 #2**：DeepSeek V4.1 Flash（本轮零披露交接，我未读其 v2 标签内容）。
> **性质**：P3-INC-1 事故处置验证 + v2 复盲执行 + **干净 κ 结果与门槛触发分析**。
> **关联**：[盲标执行记录（含事故）](review_20261213_185606_methanol-literature-triage-sop_blind-label-record.md) · [边界审计](review_20261213_184234_methanol-literature-triage-sop_boundary-audit.md)

## 一、事故处置验证（全部落地）

| 项 | 验证 |
| :--- | :--- |
| v1 产物标记 | `gold_40.csv` 新增 `provenance` 列 ✅；`data/gold_40_STATUS.md` 明写「含 P3-INC-1 披露态标注，不得作为独立金标准引用」✅ |
| F4 κ 退化 | `36_blind_merge.py` L166 显式输出「κ 不适用（恒定标注，双方全同类别）」，不再拿 nan 比门槛 ✅ |
| SOP 坑表第 7 条 | README L204「双盲的盲，盲到交付为止」+ 交接消息白名单 ✅ |
| 台账 | `T-202612-10`（audit_traps_202612.md L160）✅ |
| 50_check 修复 | v2 硬绑（L97/107 只认 `*_v2`），PENDING 文案直写「v1 为披露态，不可作放行依据」；亲跑 12 PASS / 2 PENDING / 0 FAIL ✅ |
| 提交 | 55209bd / 99fa384 在案 ✅ |
| **MIRROR_NOTES.md** | **未找到**（story mirror/ 与 lit_triage_sop 均无）——「镜像暂不含 v2 标签之说明文件」的声称**未验证**，见 F7 |

## 二、v2 复盲执行

- 我方落盘：`data/gold_40_v2_labels_glm.csv`（40 行，38 include / 0 exclude / 2 uncertain）、`data/top30_labels_glm_v2.csv`（30 行，全 include）；引文子串预检全过；timestamp 2026-12-13 19:05:29。
- 抽样设计验证：v2 gold 与 v1 gold **UT 交叠 = 0**（全新阅读）✅；v2 top30 与 v1 为**同一 Top30 重洗牌**（重标语义，见四-3）。
- 合并：gold_v2 双方就绪 → **一致率 0.925 · Cohen's κ = 0.469（门槛 0.6）**；合并分布 36 include / 4 uncertain，可用（去 uncertain）= 36。
- top30_v2：我方已落盘，`data/top30_labels_deepseek_v2.csv` 尚未出现 → 合并 PENDING（协议门正常工作）。

## 三、核心发现：干净 κ = 0.469 < 0.6，门按设计触发「回改判据」分支

**这正是 κ 门存在的意义**——v1 的 1.000 被干净轮如实揭穿；同时失败模式高度结构化，可直接改判据：

1. **分歧结构（3 处，全部在 include↔uncertain 边界，零 include↔exclude 硬冲突）**：
   - `Ni-MOF-74/Bi2MoO6`（光催化 CO2 制甲醇）：DeepSeek=exclude / GLM=uncertain —— prompt 把「电催化」列为边界，未列「光催化」，两人外推不一致；
   - `Co-Mo/Al2O3 CAMERE`（RWGS 工艺环节）：DeepSeek=uncertain / GLM=include —— 甲醇生产链工艺步骤算不算「制甲醇研究」，判据未定义；
   - `Ag/In2O3`（压力调控选择性）：DeepSeek=uncertain / GLM=include —— 「选择性调控研究（甲醇为核心量之一）」归属未定义。
2. **κ 悖论（流行率压低）**：36/40 全 include 的类不平衡下，92.5% 原始一致率的 κ 期望就在 0.5 附近——0.469 与「两个相当可靠的读者 + 一条模糊边界」自洽，**不是标注质量崩坏**。
3. **处置建议（回改判据，不改模型）**——prompt §一 三条收窄：
   - 主题即非热催化（光/电/等离子/生物为主要手段）→ **exclude**（不再 uncertain）；仅摘要背景提及、题名属热催化 → include；
   - 甲醇生产链**工艺环节**研究（RWGS/膜反应器/吸附强化/反应器设计，且服务制甲醇）→ **include**；
   - 甲醇选择性/产率为**核心研究量**之一 → include；甲醇仅为背景提及 → uncertain。
   改完用 v3 小复盲（20–40 条，边界带加密）重测 κ；或与需求方商定 prevalence 感知门槛（如「κ≥0.6 **或** 一致率≥0.9 且零 include↔exclude 冲突」）——二选一，留痕即可。
4. **Q6 当前状态：不达标（κ=0.469）**——按协议卡在判据修订，不放行。**Q5 当前状态：等 `top30_labels_deepseek_v2.csv`。**

## 四、其余记录事项

1. **F6（DeepSeek 自捕，已闭合）**：50_check 曾在 v2 缺失时回退 v1 合并文件并把 Q5/Q6 点绿（用披露态数据放行）——已改 v2 硬绑并亲跑验证。此漏洞比交接消息更危险（质检工具静默放行），建议台账 T-202612-10 补一句或新增 T-11。
2. **F7（nit）**：MIRROR_NOTES.md 未找到——「镜像暂不含 v2 标签文件之说明」声称未验证；找到后本条关闭。
3. **top30_v2 重标语义**：同一 Top30 两次标注，κ 解释力 = 重测一致性（我的判定受自己 v1 记忆锚定不可豁免）；**gold_v2（40 条全新、双方零披露）才是本轮干净 κ 的主证据**——建议教案与 `05_金标准` 页按此口径表述。
4. 我方 v2 gold 判读要点（供判据修订参考）：38 include 含 3 个从宽判断（S15 PtL 综述 / S24 尖晶石前驱体 / S36 ZnZrO 甲醇路径），2 uncertain = 光催化 S16、太阳能综述 S30。

## 五、下一步

1. DeepSeek：按第三节收窄 prompt 判据 → v3 边界加密小复盲 → κ 重测；同时落 `top30_labels_deepseek_v2.csv`；
2. Q5/Q6 达标后 `50_check` 全绿 → 交需求方终验；
3. 教案新增一节《κ 门与流行率》：记录 v1 1.000（披露态）→ v2 0.469（干净轮）的完整链条——这是全项目最有教学价值的一组数字。
