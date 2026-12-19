# Audit · 文献整理 SOP 施工审计（P1–P6 施工侧自审）

> 施工日期：2026-12-13 18:26–18:35 · 执行：DeepSeek V4.1 Flash
> 审查基线：[plan v3](plan_20261213_171029_methanol-literature-triage-sop_v3.md) · [第 2 轮审核](review_20261213_170002_methanol-literature-triage-sop_plan-review.md) · [quick-check](review_20261213_182218_methanol-literature-triage-sop_quick-check.md)
> 说明：本文件是**施工侧**自审证据；§9.3 独立边界审计由 GLM 独立会话执行，结果另落 `review_*_boundary-audit.md`。

## 1. 交付物清单（实测）

包位置：`workspace/ai4s/demo01-文献整理与分类/lit_triage_sop/`（**该目录被 workspace 仓 `.gitignore` 的 `ai4s/` 忽略**，故文本件镜像入本 Story：`mirror/`，22 个文件 + `MANIFEST.sha256`）

| 文件 | 行数/大小 | 作用 |
| :--- | ---: | :--- |
| `README.md`（包内） | 245 行 | **SOP 教案正文**（7 步 + 判据 + 6 坑 + 迁移 6 变量） |
| `../README.md`（demo01 根） | 39 行 | 目录索引（入口①） |
| `01_原始数据说明.md` | 66 行 | 检索式、字段、11 个 sha256、导出选项差异 |
| `requirements.txt` | 2 行 | duckdb 2.0.1 / openpyxl 3.1.5 |
| `rules/terms.json` | 137 行 | 规则三要素 + 权重 + 配额 + 9 条回归用例 |
| `prompts/screening_prompt.md` | 76 行 | 双盲标注 prompt + JSONL schema + κ 判读 |
| `scripts/00_setup_env.sh` | 43 行 | uv + 清华源 + `ENV_EVIDENCE.txt` |
| `scripts/lit_rules.py` | 130 行 | 归一化 / 解析 / Python 参考实现 |
| `scripts/10_ciw_to_csv.py` | 108 行 | ciw → 一维表（21 列） |
| `scripts/20_load_to_duckdb.py` | 51 行 | CSV → parquet + 守卫断言 |
| `scripts/30_screen_score.py` | 210 行 | 生成 SQL → 判定/打分/配额 → parquet + stats.json |
| `scripts/35_gold_candidates.py` | 74 行 | 40 篇盲标候选（无分数无标签） |
| `scripts/40_export.py` | 208 行 | 六 sheet xlsx + md + csv + 哈希 CSV |
| `scripts/50_check.py` | 205 行 | Q1–Q10 + 9 条回归 + 误杀回归 |
| `data/sample_input/savedrecs11.ciw` | 208 KB / 78 条 | 样例输入（sha256 与原件一致） |
| `out/*` | parquet 30 MB + csv 16 MB | 全量产物（不入库） |

## 2. Q1–Q10 实测（`50_check.py` 输出摘要）

```text
Q1  PASS  blocks 10078 / unique 10078 / rows 10078 / sum(stages) 10078 / 文件头 22 行
Q2  PASS  空 ut/title 0 条 · 无 DOI 401 条（预期 401）
Q3  PASS  sha256 367ded855ccbacce… == 落盘值
Q4  PASS  淘汰混入 0 · 非 thermal 0 · 唯一 True · 标签 30/30
Q5  PENDING  gold_40 未合并（P3 待需求方「开始盲标」）
Q6  PENDING  同上
Q7  PASS  15 个 stage 均可分层抽样（每层 10 条）
Q8  PASS  duckdb 2.0.1 · openpyxl 3.1.5
Q9  PASS  6 sheet · Top30 31 行 · 30 个 DOI 超链接
Q10 PASS  SQL vs Python 200 条抽样，不一致 0 条
R15 PASS  催化剂 9/9 用例
R13/R14 PASS direct methanol 4 条（被杀 0）· engineer* 153 条（被杀 0）
R20 PASS  池内 mode 摘要泄漏 417 条（e332/p47/pl27/b11）
------------------------------------------------
PASS 12 · PENDING 2 · FAIL 0（含 18:42 追加的 R20b）
```

## 3. 干净目录复跑（Q8 硬证据）

在 `/tmp/q8/` 重建最小包（脚本/规则/prompt/样例，ciw 用符号链接指向原件），从 `00_setup_env.sh` 跑到 `40_export.py`：

```text
块数 10078 == 唯一 UT 10078 == 输出行 10078 ✅（文件头 22 行已排除）
配额 Top30 mix: {CuZn 10, In2O3 5, Pd 4, CuOther 4, Bimetallic 4, ZnO 3} · 综述 4 · 标签 30/30
sha256(scored_for_hash.csv) = 367ded855ccbacce81280a8c337c6bbc5aaadec9023da33dbb5d2cae7143cc1c  ← 与生产目录逐字节一致
PASS 12 · PENDING 2 · FAIL 0（含 18:42 追加的 R20b）
```

结论：**同一份 terms.json → 同一组数字 → 同一个哈希**，跨目录可复现（Q3 + Q8 + Q10 联合证据）。

## 4. 漏斗实测（与 plan v3 参考值对照）

| stage | plan v3 参考值 | 施工实测 | 一致 |
| :--- | ---: | ---: | :-: |
| no_methanol | 1 804 | 1 804 | ✅ |
| mode:electro | 553 | 553 | ✅ |
| mode:photo | 512 | 512 | ✅ |
| mode:plasma | 113 | 113 | ✅ |
| mode:bio | 45 | 45 | ✅ |
| hard:combustion | 102 | 102 | ✅ |
| hard:reforming | 90 | 90 | ✅ |
| hard:mto | 51 | 51 | ✅ |
| hard:biodiesel | 44 | 44 | ✅ |
| hard:fuel_cell | 43 | 43 | ✅ |
| hard:oxidation | 8 | 8 | ✅ |
| hard:separation | 6 | 6 | ✅ |
| hard:solvent | 1 | 1 | ✅ |
| topic2 | 2 205 | 2 205 | ✅ |
| intent | 376 | 376 | ✅ |
| **included** | 4 125 | 4 125 | ✅ |
| SUM | 10 078 | 10 078 | ✅ |

## 5. R20 落实（quick-check 新增项）

| 项 | 落实 |
| :--- | :--- |
| ① `stats.json` 输出 `mode_leak_pool` | ✅ 417 条 + `mode_leak_pool_by_mode`（e332/p47/pl27/b11） |
| ② `scored` 表加 `mode_in_abstract` 标志列 | ✅ `02_已打分全池` 页第 16 列可见 |
| ③ 教案写明残余风险 + 抽 10 条判读 | ✅ README §5 第 3 条；抽查命令见 §7 |
| ④ 修正 v3「仅摘要命中 0 条」的错误口径 | ✅ 口径改为：**淘汰判定只看题名**（仅摘要命中仍可能被淘汰的为 0），**池内泄漏 417 条**另行标注 |
| ⑤ 追加 R20b（自查发现） | ✅ mode 淘汰中 41 条属过程/系统分析（TEA/工艺设计/㶲/LCA）→ `mode_borderline` 标志 + 淘汰页排序置顶 + 计数 |

## 6. 边界审计（施工侧）

| 审计项 | 结果 | 证据 |
| :--- | :--- | :--- |
| 11 个 ciw 零改写 | ✅ | 3 个文件有施工前哈希（5ad73c…/1a2134…/ae9db7…），施工后完全一致；其余 8 个 mtime 均为 **2026-11-24**（早于施工日），且全链路只读打开 |
| 样例副本无损 | ✅ | `data/sample_input/savedrecs11.ciw` sha256 = `ae9db75a…` 与原件一致 |
| 课程仓零改动 | ✅ | `ai-for-mat-science` `git status --short` 仍为原 7 条未跟踪项，无新增/无修改 |
| 高危区 | ✅ 零涉及 | 无资金/Auth/全局状态机/Infra 变更 |
| 依赖来源 | ✅ 国内镜像 | 清华源；`.venv/ENV_EVIDENCE.txt` 记录 freezeg 与冒烟输出 |
| 台账登记 | ✅ | `docs/audit_traps/audit_traps_202612.md` 新增 **T-202612-09**（规则未钉死口径 → 数字不可复算），索引 8→9 |

**审计方法学的诚实记录**：施工前的 ciw 哈希清单因 `shasum | tee | head` 管道被 SIGPIPE 截断，只留 3 个哈希；
其余 8 个以「mtime 不变 + 代码路径只读 + 样例副本哈希一致」三重佐证。这条偏差本身也说明
**证据要整份落盘，不要经会截断的管道**。

## 7. 留给下一轮的两条命令

```bash
# R20 抽查：池内 mode 泄漏 10 条判读
.venv/bin/python - <<'PY'
import duckdb
c = duckdb.connect()
for r in c.execute("""SELECT title_norm FROM read_parquet('out/scored.parquet')
                      WHERE stage='included' AND mode_in_abstract=1 ORDER BY hash(ut) LIMIT 10""").fetchall():
    print('-', r[0][:120])
PY

# P3 双盲：先给候选，再看键
head -3 data/gold_40_candidates.csv        # 只含 seq/ut/title/abstract_1200
head -3 data/gold_40_sampling_key.csv      # 含层别与分数，标注者不得先看
```

## 8. 边界审 nits 与 P3 进展（18:52 追加）

| 项 | 处理 |
| :--- | :--- |
| F1 `unlabeled` 1 635 vs 1 634 | 实测 1 634；`stats.json.pool_unlabeled_1634` 为准，README 已注明差异来源（分类改题名优先） |
| F2 prompt 两场景混写 | `screening_prompt.md` §四拆成 A（40 条全量双盲、算 κ）/ B（300 抽 30 抽检、不校准） |
| F3 stats 键名无分母 | 改为 `mode_in_abstract_all` / `mode_in_abstract_pool_4125` / `mode_borderline_excluded` |
| P3 盲标（DeepSeek 侧） | `gold_40_labels_deepseek.csv` 40 条（include 34 / exclude 4 / uncertain 2，引文 40/40 逐字命中）；`top30_labels_deepseek.csv` 30 条全 include |
| 合并工具 | `scripts/36_blind_merge.py`（emit-top30 / merge，含 κ 与 `quote_mismatch` 检查） |

**P3-INC-1（事故，2026-12-13 18:56 由 GLM 登记）**：我（DeepSeek）在交接消息里披露了 v1 的逐项标注结果
（4 条 exclude + 2 条 uncertain 带编号与理由、Top30 全 include），使 v1 双盲失效。v1 的 κ=1.000 只作过程证据。

处置已执行：
1. `gold_40.csv` 增 `provenance=disclosed_state_P3-INC-1`，新增 `data/gold_40_STATUS.md` 禁止引用为独立金标准；
2. 新种子重抽 40 条（排除已用 UT）→ `gold_40_v2_candidates.csv`；Top30 新乱序 → `top30_candidates_blind_v2.csv`；
3. DeepSeek 侧 v2 盲标已落盘，**按交接纪律不在任何对外文本披露分布**；
4. SOP 坑表第 7 条 + 台账 T-202612-10；合并脚本 F4 修正（恒定标注报「κ 不适用」）。

**v2 结果（19:07 合并）**：一致率 0.925 · κ **0.469**（门槛 0.6）→ 触发「回改判据」；PABAK 0.850 · AC1 0.919；
3 处分歧全为 include↔uncertain，零硬冲突。Q5 转 PASS（Top30 v2 一致 include 30/30，重测语义）。

**判据修订 p2**：三条边界（非热催化 → exclude；生产链工艺环节 → include；选择性核心量 → include）。
**v3 边界加密复测**：24 条（三族各 8），`gold_v3_boundary_candidates.csv` 已出，DeepSeek 侧已落盘，待 GLM 侧合并。

**F7 定位**：`MIRROR_NOTES.md` 确实存在（首版由提交 99fa384 引入），路径为
`mirror/lit_triage_sop/data/MIRROR_NOTES.md`；GLM 复核确认是其检索 maxdepth 3 未覆盖第二层目录造成，非缺件。

**v3 边界复测结果（19:14）**：24 条 · 一致率 1.000 · κ 1.000 · 流行率 0.542 · 13 include / 11 exclude；
Q6b PASS。终态 `50_check`：**14 PASS / 1 FAIL / 0 PENDING**。
进位说明：Q6 的 FAIL 保留为 v2 干净轮的历史记录（κ 0.469 未过门），不因 v3 通过而改写——
门咬合过的事实必须留痕，否则下次没人知道判据曾经缺三条。

**指标统一**：一致性指标收敛到 `lit_rules.agreement_metrics`；κ 的 p_e 改用双侧边际乘积（标准定义），
修正此前池化平方带来的 0.4655/0.469 双值问题。

**新增 T-202612-11**：`50_check` 曾在 v2 缺失时回退到 v1 披露态数据并把 Q5/Q6 点绿（已删除回退，硬绑 v2）。

## 9. 遗留

1. **Q5/Q6 PENDING**：40 篇双盲标注未开始（等待「开始盲标」），合并后才可填 κ 与 precision@10。
2. **§9.3 独立边界审计**：待 GLM 独立会话执行（档位 A），输入 = 意图链 + 完整 diff + 核心资产清单。
3. **Top30 人工确认**：脚本已给理由列；`top30.md` 中 2017 年 Pd@Zn 与若干经典论文是否值得下载，仍需人判断。
4. **图 1 分布对照表**：按 plan v3 留待 Phase 6 assess，不在本轮。
