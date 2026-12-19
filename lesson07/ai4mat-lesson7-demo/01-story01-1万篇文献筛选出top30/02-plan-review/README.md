# 02 · Plan / Review / Audit（历史 Story 证据归档）

本目录只读归档自历史课程案例 Story（文献整理 SOP）：
源文件未做任何修改；仅用于展示 Plan / Review / Audit 证据链模板。

## 目录映射

| 本目录 | 原始文件 |
| :--- | :--- |
| `plan/plan_20261213_163403_..._v1.md` | 初版 Plan（CO2 加氢制甲醇文献整理 SOP） |
| `plan/plan_20261213_165004_..._v2.md` | 第 2 版 Plan（吸收审核 R1–R11） |
| `plan/plan_20261213_171029_..._v3.md` | 第 3 版 Plan（冻结口径 v0.2 + 探针，最终施工依据） |
| `review/review_20261213_164148_..._plan-review.md` | 第 1 轮外部审核意见（R1–R7） |
| `review/review_20261213_170002_..._plan-review.md` | 第 2 轮外部审核意见（R12–R19） |
| `review/review_20261213_170002_..._reverify.py` | 第 2 轮审核复算脚本 |
| `review/review_20261213_182218_..._quick-check.md` | 施工前 quick-check（R20 等） |
| `review/review_20261213_184234_..._boundary-audit.md` | Phase 3.7 边界审计（档位 A） |
| `review/review_20261213_185606_..._blind-label-record.md` | 双盲标注执行记录（含 P3-INC-1 事故） |
| `review/review_20261213_190530_..._v2-reblind-record.md` | v2 干净轮复盲记录（κ=0.469 触发判据修订） |
| `review/review_20261213_191336_..._v3-reblind-record.md` | v3 边界加密复测记录（κ=1.000） |
| `audit/audit_20261213_183600_...md` | 施工侧自审（Q1–Q10 实测） |
| `audit/addendum_20261213_170721_funnel-probe-output.txt` | 口径探针 v0.2 实测输出 |
| `audit/addendum_20261213_170930_env-probe-duckdb.md` | 环境探针证据（国内源 / duckdb） |
| `audit/probe_20261213_170721_funnel-spec-v0.2.py` | 口径探针脚本（可独立复算） |

## 使用提示

- `03-output/lit_triage_sop/` 内的 `README.md` 是面向学生的可执行 SOP 教案；本目录是给教师/评审看的决策与审计链。
- `03-output/` 的输出已于 2026-12-19 由 mirror 脚本 + 原始 ciw 重新构建，`scored_for_hash.csv` sha256 与历史一致：
  `367ded855ccbacce81280a8c337c6bbc5aaadec9023da33dbb5d2cae7143cc1c`。
- 诚实记录：mirror 中未包含 v1 披露态合并文件 `data/gold_40.csv`，因此重建 `stats.json` 的 `gold` 块仅含 `v2_main` 与 `v3_boundary`（v1 过程证据仍见 review 记录与文档描述）。
