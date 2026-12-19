# 边界审计 · methanol-literature-triage-sop（P1–P6 交付验收，Phase 3.7）

> **审查者**：Claude Code（GLM-5.3-flash · 2026-12-13 会话）；与施工者（DeepSeek V4.1 Flash）**异构家族、不同主体**，未参与施工 → **档位 A【安全通过】**（终验权仍归需求方）。
> **性质**：Phase 3.7 末端语义与边界审计 + P1–P6 交付验收（施工侧 `audit_20261213_183600_*.md` 已自标「施工侧自审」，本文件为独立审计记录）。
> **输入三件套（§9.2）**：① 意图链 = plan v3 Intent Baseline（含 D1–D4 需求方逐字原话）+ 第 1–3 轮审核；② 待审 diff = `ai4s/demo01-文献整理与分类/` 新增全包（工作树被 `ai4s/` gitignore，文本件以 Story `mirror/` 22 文件 + MANIFEST 为准）+ Story 证据新增；③ 核心资产清单 = 本 Story 无资金/Auth/状态机/Infra；受保护资产为 **11 个 ciw 原件**与 **ai-for-mat-science 课程仓**。
> **关联**：[plan v3](plan_20261213_171029_methanol-literature-triage-sop_v3.md) · [quick-check](review_20261213_182218_methanol-literature-triage-sop_quick-check.md) · [施工侧自审](audit_20261213_183600_methanol-literature-triage-sop.md)

## 结论

**【安全通过】**。交付与 plan v3 冻结口径一致到**子类级**；审查者第 4 次全量独立复算（本次基于交付物自身产物而非源 ciw）与探针、50_check、施工日志四方数字完全一致；三条红线逐条取证无越界。唯一未闭环 = Q5/Q6（设计内 PENDING，等 D4=A″ 盲标）。**P1/P2/P4/P5/P6 施工与审计闸放行确认。**

## 一、独立复算总表（审查者实测，全部亲手运行）

| # | 对账项 | 施工声称 | 审查者复算 | 判定 |
| :-: | :--- | :--- | :--- | :-: |
| 1 | `papers_all.csv` 全行交叉比对（我的解析器 vs 交付 CSV，逐行标题） | 10 078 行 | 10 078 行 · 空 ut/title 0 · **mismatch 0** | ✅ |
| 2 | 漏斗六数字 + mode 四子类 + hard 八子类（基于交付 CSV 独立复算） | 1804/1223/345/2205/376/4125 | 逐格一致（553/512/113/45；102/90/51/44/43/8/6/1） | ✅ |
| 3 | `excluded.parquet` 15 个 stage 桶 | 同上 | 逐桶一致，mode_borderline = 41 | ✅ |
| 4 | Top30 配额组成 | 10/4/5/4/4/3 · 综述 4 · 标签 30/30 | Cu-based 14(=10+4)·In2O3 5·Pd 4·双金属 4·ZnO 3；review_score>0 = 4；stage 全 = included；UT 唯一 30；分值 77–98 | ✅ |
| 5 | `50_check.py` 亲跑 | 12 PASS / 2 PENDING / 0 FAIL | **同**（Q7/Q8/Q9/Q10/R13/R14/R15/R20/R20b 全 PASS，Q5/Q6 PENDING） | ✅ |
| 6 | R20 池内 mode 泄漏 | 417（e332/p47/pl27/b11） | 我方 ciw 直解 417 = 交付 CSV 复算 417 = stats.json 417，**三方一致**；`mode_in_abstract` 列在案 | ✅ |
| 7 | 可复算哈希 | `367ded85…` | 文件实测 = `.sha256` 落盘值 = 施工日志值 | ✅ |
| 8 | mirror 完整性 | 22 文件 + MANIFEST | MANIFEST 22 行；README.md / terms.json 抽验哈希逐字一致 | ✅ |
| 9 | ciw 原件零改写 | 3 哈希一致 + 8 mtime | 3 件前后哈希逐字一致（5ad73ccc…/eb50f7b7…/3cc5b4be…）；11 件 mtime 全为 2026-11-24；**11/11 当前哈希已入 `01_原始数据说明.md`** | ✅ |
| 10 | 课程仓零改动 | git status 7 条未跟踪 | 今日复核 = 7，未变 | ✅ |
| 11 | 台账 | T-202612-09 · 索引 8→9 | 当月文件 L133 在案；README 索引 2026-12 行 = 9 条且摘要含本条 | ✅ |
| 12 | 语义自洽 | reaction_mode 双口径疑点 | `reaction_mode`/`mode_title` 同为**题名口径**（题名 electro 632 − mode 桶 553 = 79 全部落于 no_methanol 前置桶，photo/plasma/bio 同构 41/16/8）——语义闭环，无矛盾 | ✅ |

Top5 实抽（分值/类目/题名前 80 字符）全部明确属于 CO2/CO 加氢制甲醇：In2O3 工业综述 98 · Fe 调制 Cu-ZnO-CeO2 93 · 低温活性-选择性权衡 87 · Pd 低压路线 86 · ZnO/ZrO2 85。

## 二、三条红线取证（§9.3）

1. **范围蔓延**：逐文件归属——SOP 教案 + scripts + terms.json + prompts → 16:2x/16:3x「SOP 教案为可执行附件」意图；`out/*` → 16:2x「推荐 Top30」诉求；`01_原始数据说明.md` → 导入素材诉求；`audit/changelog/mirror` → 宪章证据义务；demo01 根 README → D1 裁决。**无对应需求的文件 = 0**；课程仓 `ai-for-mat-science` 零改动（今日复核 7 条未跟踪未变）。
2. **核心资产保护**：11 个 ciw 只读证据链（3/11 前置哈希逐字一致 + 8/11 mtime 佐证 + 11/11 当前哈希落档）；改前/改后/对业务 = 无改写 / 无改写 / 无风险；资金/Auth/状态机/Infra 零触及。
3. **沟通界面**：README 245 行审读——面向无编程研究生，parquet/DuckDB/venv 均配「为什么」句（§2 零依赖 trade-off 一行在案，回应第 2 轮审核），局限 7 条如实（含 417/41 两条可观测残留），无未转译后端术语堆砌。**情形 A【安全通过】**。

## 三、发现清单（全部 nit / info，无 blocker）

| # | 级别 | 内容 |
| :-: | :-: | :--- |
| F1 | nit | unlabeled 参考值 1 635（v3 探针）vs 生产实测 **1 634**（terms.json v0.2 口径）——1 条漂移；按 v3 自身纪律，v4 勘误或注明「以 stats.json 为准」 |
| F2 | nit | `prompts/screening_prompt.md` §四把「40 篇全量双盲标」与「300 短名单抽 30 做一致性抽检」两个场景混写；建议两句话分开 |
| F3 | info | `mode_in_abstract` 存在双分母：全量口径 2 476 / 池内口径 417——README 已写池内口径（正确），建议 stats.json 键名标注分母防误读 |
| F4 | info | ciw 完整性 = 3/11 前置哈希 + 8/11 mtime 的局限已如实声明（操作失误留痕）；结项材料引用时保持此口径表述 |
| F5 | pending | Q5/Q6 → D4=A″：`gold_40_candidates.csv` 已验（40 行 · 仅 seq/ut/title/abstract_1200 · UT 唯一 · 全部可溯源），抽样键单独存放未混入 |

## 四、放行与下一步

1. **P1/P2/P4/P5/P6 施工与审计闸：放行确认**（本文件即 P6 边界审计记录，档位 A）。
2. 等需求方一句「**开始盲标**」→ GLM 按 `prompts/screening_prompt.md`（p1）对 40 条盲标，先落盘 `gold_40_labels_glm.csv`、后合并，κ ≥ 0.6 → 回填 Q5/Q6 与 `05_金标准` 页。
3. 结项：F1/F2 两个 nit 可随盲标合并一并修；终验归需求方。

## 附录 · 审查者复算环境与证据

```text
# 解析交叉：11 ciw 直解 10 078 块 → papers_all.csv 10 078 行逐行 title 比对 mismatch 0
# 漏斗：CSV 复算 = excluded.parquet 15 桶 = plan v3 参考值 = 施工日志（四方一致）
# parquet 读取使用交付包自带 .venv（duckdb 2.0.1，-I 隔离模式）
# 50_check.py 输出：PASS 12 · PENDING 2 · FAIL 0（审查者亲手运行）
# 哈希：scored_for_hash 367ded85… ✓ · MANIFEST 抽验 2/2 ✓ · ciw 3/11 前置哈希 ✓ · mtime 11/11 = 2026-11-24
# 台账：audit_traps_202612.md L133 T-09 · README 索引 2026-12 = 9 条 ✓
# 时间戳：2026-12-13 18:42 实取
```
