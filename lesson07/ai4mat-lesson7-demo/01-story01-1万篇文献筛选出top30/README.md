# 01 · Story01 证据包（10 078 篇 WoS 文献 → Top30 精读清单）

本目录是 Lesson 7 的历史课程案例 Story 证据归档：保留需求、Plan / Review / Audit 证据链与可执行 SOP 输出，用于展示可审计的 AI 科研流水线。

## 目录

- `01-input/科研需求/`：学生原始需求《文献整理问题.md》与分类参考图 `催化剂分类.png`。
- `01-input/原始数据集/`：**仅保留数据样例 `sample_10_annotated.txt`**（10 条记录，第 1 条逐字段中文标注），用于快速查看原始数据格式。
- `02-plan-review/`：Plan v1–v3、Review、Audit 等历史证据。
- `03-output/lit_triage_sop/`：可执行 SOP 包、Top30 结果、统计与复盘教案。

## 原始数据迁移说明（2026-12-28）

- Story01 的原始数据本质上是 **Demo 01 的输入数据**，因此新增的
  [`05-demo-0到1最小启动包/`](../05-demo-0到1最小启动包/) 统一存放初始化内容。
- 原 `01-input/原始数据集/` 下的 **11 个全量 `.ciw.gz`（10 078 条）与 `SHA256SUMS.txt` 已 `git mv`**
  到 [`05-demo-0到1最小启动包/01-input/原始数据集/`](../05-demo-0到1最小启动包/01-input/原始数据集/)。
- 本 Story 的 `01-input/原始数据集/` 只保留 **一个样例 `sample_10_annotated.txt`**（见该目录 `README.md`）。
- 课堂使用的中文标注样例 `sample_10_annotated.txt`、全量数据、字段说明与 `PROMPT_plan_v1.md`
  均见 05-demo 启动包；从 0→1 现场演示见 05-demo 启动包 README。

## 使用提示

- 想看筛选结果与教案：`03-output/lit_triage_sop/README.md`、`out/top30.md`、`02_人机协作指挥复盘.md`。
- 想看重跑步骤：参考 `03-output/lit_triage_sop/README.md`，原始数据路径已指向 05-demo 的 `01-input/原始数据集/`。
