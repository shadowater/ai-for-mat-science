# AI4mat Lesson 7 演示包 · AI 赋能材料课程案例分享

> 给材料/化学/化工研究生演示一条**离线、可复算、可审计**的 AI 科研流水线：
> 从 1 万篇 WoS 文献筛出 Top30，再把 4 125 篇候选池做成可交互探索页面，并配套简化 Skill 与 Logseq 知识管理演示。
> 所有演示产物 **100% 离线、无密钥、双击可开**；第一次打开请先看 [`00_START_HERE.md`](00_START_HERE.md)。

## 编号总表（00–05）

| 编号 | 目录 | 内容 | 对应 PPT |
| :---: | :--- | :--- | :--- |
| 00 | [`00-skills/`](00-skills/) | 2 个简化 Skill（`cdc-rules-simplified`、`duckdb-json-parse-simplified`）+ 简化版入口 `AGENTS.md`/`CLAUDE.md` + 学生版开发流程图 `development-workflow.html` | Slide 5–6 |
| 01 | [`01-story01-1万篇文献筛选出top30/`](01-story01-1万篇文献筛选出top30/) | Story01 证据包：`01-input`（科研需求 + 数据样例 `sample_10_annotated.txt`；全量 11 个 ciw.gz 已迁移到 05-demo 的 `01-input`）/ `02-plan-review`（Plan、Review、Audit）/ `03-output`（可执行 SOP 包 + Top30 + 复盘教案） | Slide 9 |
| 02 | [`02-story02-相关科研文献的数据挖掘可视化探索/`](02-story02-相关科研文献的数据挖掘可视化探索/) | 文献全景交互探索器：`60_build_explorer.py` → `out/lit_explorer.html`（4 125 条候选池，本地 `assets/echarts.min.js`，缺失时原生 Canvas 兜底） | Slide 10 |
| 03 | [`03-logseq-demo/`](03-logseq-demo/) | Logseq 演示图谱（以本项目当前数据集为衍生：journals / pages / assets 真实附件 / whiteboards + 查询块/块引用/块内嵌） | Slide 7–8 |
| 04 | [`04-slides/`](04-slides/) | 分享 PPT：`lesson7-ai4mat-demo.pdf`（17 页 16:9，v10 最终教学稿，含 PKMS 分节页与 Git 101 附录页）+ `git-101-简明教程.md`（Git 四步补充讲义） | 全篇 + 附录 |
| 05 | [`05-demo-0到1最小启动包/`](05-demo-0到1最小启动包/) | Demo 0→1 初始化启动包：`01-input/`（科研需求 + 11 个 ciw.gz 全量 + sample_10 样例与标注）/ `Skills/` + `AGENTS.md` / `CLAUDE.md`（内联 CDCA）+ `PROMPT_plan_v1.md` + 小尾巴 Prompt；按包内 README 启动即可 | Demo 01 |

## 2 分钟快速开始

1. **看 PPT**：打开 `04-slides/lesson7-ai4mat-demo.pdf`。
2. **看交互探索器**：双击 `02-story02-相关科研文献的数据挖掘可视化探索/03-output/out/lit_explorer.html`（保持 `out/assets/echarts.min.js` 在同目录；缺失时页面自动切原生 Canvas 兜底）。
3. **看文献筛选成果**：`01-story01-1万篇文献筛选出top30/03-output/lit_triage_sop/out/top30.md` 与 `top30.xlsx`；教案 `README.md`；人机协作复盘 `02_人机协作指挥复盘.md`。
4. **看流程与审计**：`01-story01-1万篇文献筛选出top30/02-plan-review/` 下的 Plan / Review / Audit。
5. **看知识管理演示**：用 Logseq（File Graph）打开 `03-logseq-demo/graph/`，或先看 `03-logseq-demo/README.md` 操作索引。
6. **看开发流程与简化 Skill**：先看 `00-skills/development-workflow.html`，再读 `00-skills/*/SKILL.md` 与 `00-skills/README.md`。
7. **从 0→1 现场开跑**：按 `05-demo-0到1最小启动包/README.md` 步骤启动 AI（内联 CDC 的 `AGENTS.md` / `CLAUDE.md` + `Skills/` + `01-input/` + `PROMPT_plan_v1.md`）。

## 核心数字（均来自 `01-story01.../03-output/lit_triage_sop/out/stats.json` 实测）

- 记录总数 **10 078**（11 个 ciw，记录块 = 唯一 UT，真实重复 0；文件头 22 行）
- 候选池 **4 125**（unlabeled 1 634 · 摘要跨路径 417 · 过程/系统分析边界 41）
- Top30 **30** 篇：Cu/ZnO 10 · Cu/其他载体 4 · In₂O₃ 5 · Pd 4 · 双金属 4 · ZnO/ZrO₂ 3（综述 4，标签 30/30）
- 可复算哈希 `scored_for_hash.csv` sha256 = `367ded855ccbacce81280a8c337c6bbc5aaadec9023da33dbb5d2cae7143cc1c`
- `50_check.py` 终态：**14 PASS / 0 PENDING / 1 历史 FAIL**（Q6 κ=0.469 失败记录按设计保留；Q6b 修订复测 PASS）
- 探索器：4125 条 / Top30 30 · HTML 2.58 MB（≤3.0 MB）· 本地 ECharts 离线加载 · 冷启动实测 ~102 ms

## 使用边界与声明

- 原始 11 个 ciw 只读原件位于课程需求目录；本包存 `05-demo-0到1最小启动包/01-input/原始数据集/savedrecs1-11.ciw.gz`（解压后 sha256 与原桶一致，清单见该目录 `SHA256SUMS.txt`）；Story01 的 `01-input/原始数据集/` 仅保留样例 `sample_10_annotated.txt`，说明见 `01-story01-1万篇文献筛选出top30/README.md`。
- `01-story01` 的既有脚本/规则/数据未修改；`02-story02` 仅只读消费 `01-story01` 产物。
- `04-slides/` 仅提供最终教学稿 PDF 一份 + `git-101-简明教程.md` 补充讲义；历史版本与个人口述稿不随课程包分发。
- 本工作不包含任何在线 API/密钥依赖；PPT 中提到的外部链接仅作为文字说明。

## 发布说明

- 本目录为 Lesson 7 课堂案例分享与演示包（`lesson07/ai4mat-lesson7-demo/`），内容包含 `00-skills`、`01-story01`、`02-story02`、`03-logseq-demo`、`04-slides`、`05-demo-0到1最小启动包`。
- 原始科研文献需求与数据来自课程案例；教学界面为离线、无密钥版本。
