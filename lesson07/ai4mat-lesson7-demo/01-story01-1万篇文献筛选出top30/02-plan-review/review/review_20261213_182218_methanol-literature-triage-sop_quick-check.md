# Quick-check · methanol-literature-triage-sop v3（P0 快速闸，第 3 轮）

> **审查者**：Claude Code（GLM-5.3-flash · 2026-12-13 会话）；与起草者（DeepSeek V4.1 Flash）异构、不同主体，档位 A。
> **性质**：第 2 轮审核约定的快速复审——四点（Q1 重写 / R13 / R14 / R15），非全文再审。
> **输入**：plan v3 + `probe_20261213_170721_funnel-spec-v0.2.py` + 探针输出 + 环境证据 addendum；审查者按 v3 §5「冻结口径 v0.2」**逐字独立复现**全部规则并跑全量 10 078 条。
> **关联**：[plan v3](plan_20261213_171029_methanol-literature-triage-sop_v3.md) · [第 2 轮审核](review_20261213_170002_methanol-literature-triage-sop_plan-review.md)

## 结论

**四点全过；v0.2 六数字 + 全部子分类逐项精确复现（Q10 已由第三方实证）；P1/P2 放行开工。**
新发现 R20（should-fix，非阻断，随 P2 落实）；残留 nit 2 条不阻断。

## 一、四点判定

| 点 | 判定 | 审查者复算证据 |
| :--- | :-: | :--- |
| Q1 重写 | ✅ | 运行时断言 `blocks == n_unique_ut == 10 078` 且 `sum(stages) == n_unique_ut`，无 stage 常数；文件头 22 行（11×FN+VR）单独报告——与实测一致 |
| R13 | ✅ | `direct methanol fuel` 修回后，4 条受害者 `hard_hit = '-'` 全部恢复（含 In2O3 案例级候选） |
| R14 | ✅ | `\bengine\b` 后 153 条 `engineer*` 题名 `hard_hit = '-'` 全部恢复 |
| R15 | ✅ | 特异性降序 + 9 条回归用例，审查者最小实现 **9/9 通过** |

## 二、v0.2 口径复现对账（Q10 第三方实证）

| stage | v3/探针声称 | 审查者逐字复现 | 判定 |
| :--- | ---: | ---: | :-: |
| no_methanol | 1 804 | 1 804 | ✅ |
| mode | 1 223（electro 553 / photo 512 / plasma 113 / bio 45） | 同（四个子类全中） | ✅ |
| hard | 345（combustion 102 / reforming 90 / mto 51 / biodiesel 44 / fuel_cell 43 / oxidation 8 / separation 6 / solvent 1） | 同（八个子类全中） | ✅ |
| topic2 | 2 205 | 2 205 | ✅ |
| intent | 376 | 376 | ✅ |
| included | 4 125 | 4 125 | ✅ |
| SUM | 10 078 | 10 078 | ✅ |
| 字段域敏感性 topic2（题名独淘汰 3 983 / ti+ab 2 205） | 同 | 同 | ✅ |
| 字段域敏感性 intent（题名独淘汰 1 944 / ti+ab 376） | 同 | 同 | ✅ |

R12 正式关闭：口径三要素钉死后，同一份规则两个独立实现得出同一组数字。

## 三、R20 · mode 摘要泄漏：「0 条」声称口径不成立（should-fix，非阻断）

- v3 §5 字段域表声称：「mode 仅摘要命中 mode 的条目 **0 条** → 题名判定无损」。
- 审查者复算：**included 池（4 125 条）内，题名 thermal 但摘要命中 mode 词 = 417 条（10.1%）**：electro 332 / photo 47 / plasma 27 / bio 11。例：
  - "new and revisited insights into the promotion of methanol synthesis catalysts by …"（摘要提及 electro）
  - "the state of zinc in methanol synthesis over a Zn/ZnO/Cu(211) model catalyst"
  - "industrial ultra-low-carbon methanol synthesis routes: techno-economic analysis …"
- 定性：例证多为「背景 / 比较引用」型——**「mode 只判题名」这个决策本身仍然正确**（以电催化为主题、题名却只字不提的极少）；错的是「0 条 / 无损」这句的口径，它至多在 mode 淘汰桶上构造性成立（1 223 条全为题名命中）。按 v3 自己的第一性约束（口径不确定的数字不许进文档），此句必须改。
- 修法（随 P2，无需单独 v4 全量）：
  1. `stats.json` 输出 `mode_leak_pool` 计数与分模式分布（预期 ≈417/332/47/27/11），excluded 侧对照为 0；
  2. scored 表加标志列 `mode_mentioned_in_abstract`，Top30 导出可见；
  3. 教案写明：「题名判定的已知残余风险：约 10% 池内记录摘要提及电/光催化，多为比较或背景引用；抽 10 条双盲判读确认主题归属」；
  4. plan §5 该句改为上述真实口径（P2 收口时随 v4 顺手勘误，或先行附记）。

## 四、残留 nit（不阻断）

- **R18 残留**：Intent Baseline 前两行时间戳仍是「16:2x / 16:3x」模糊值（逐字原话已达标）；建议后续从会话记录补齐分钟级。
- **unlabeled 通路**：unlabeled 桶（1 635 条，39.6%）在配额 Top30 中无席位——取舍已被 `top30_pure_score.csv` 对照 + unlabeled 抽 20 条说明覆盖；教案记得写一句「unlabeled 高分条目在对照表里看」。

## 五、R19 关闭确认

环境证据合格：`pyvenv.cfg` / `uv pip freeze` / parquet+xlsx 冒烟 / 直连 7.7 KB/s vs 清华源 269 KB/s 对照，全部落盘。审查者此前「未找到 venv」的原因已明：探针 venv 建于 `/tmp/envprobe`，晚于审查者的搜索时点。R19 关闭。

## 六、放行

1. **P1 即刻开工**；P2 把探针口径移植进 `30_screen_score.py` 时落实 R20 第 1–3 项；
2. P3 照 D4=A″：DeepSeek 产出 `gold_40_candidates.csv`（盲标文件）→ 需求方说「开始盲标」→ GLM 本会话盲标（先落盘后合并，κ ≥ 0.6）；
3. P6 边界审计：GLM 独立会话执行（档位 A），ciw sha256 前后比对 + mirror 归档随行。

## 附录 · 审查者复算环境

```text
# 解析：11 文件，PT/ER 门控 → 10 078 块 = 10 078 唯一 UT；FN/VR 头 = 每文件 2 行 × 11 = 22
# v0.2 六数字 + mode 四子类 + hard 八子类 + 字段域敏感性：全部精确复现
# R13/R14/R15 回归：4/153 恢复、9/9 用例通过
# R20：池内 mode 泄漏 417（e332/p47/pl27/b11）
```
