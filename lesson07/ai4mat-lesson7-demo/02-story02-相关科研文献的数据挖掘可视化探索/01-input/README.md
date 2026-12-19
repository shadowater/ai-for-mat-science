# 01-input · Story02 输入与 Spec 摘要

本目录不复制数据副本；Part 2 **只读消费** Story01 已冻结的产物：

```text
../../01-story01-1万篇文献筛选出top30/03-output/lit_triage_sop/out/
├── scored.parquet     # 全量判定（其中 stage='included' 行为候选池 4 125 条）
├── papers_all.csv     # 一维表（10 078 行 × 21 列）
├── top30.parquet      # Top30 精读锚点（30 条）
└── stats.json         # 数量守恒基线（pool=4125、top30_label_coverage=30/30）
```

## 来自需求大纲的 Part 2 关键契约（摘要）

1. **只读契约**：严禁修改 Part 1 的 `.ciw`、`rules/terms.json`、`out/scored.parquet`、`out/papers_all.csv`。
2. **构建即代码**：通过独立脚本 `scripts/60_build_explorer.py` 生成 `out/lit_explorer.html`，可重复构建。
3. **Schema 先行**：动代码前先检查 `scored.parquet` / `papers_all.csv` / `top30.parquet` / `stats.json` 的真实列名、行数、类型。
4. **离线与体积**：除本地 `assets/echarts.min.js` 外零外部静态资源/零 CDN；HTML 本体 ≤ 3.0 MB；冷启动 < 500 ms。
5. **核心交互**：
   - 模块 A 顶部检索/筛选：150ms 防抖搜索（多词 AND）、年份/得分下限、四个探索开关（Top30 / unlabeled / 摘要跨路径 / 综述）、一键重置、实时计数；
   - 模块 B 双图联动：年份 × 催化剂体系堆叠图（细分 ↔ 精简大类）、得分空间散点图（X 轴年份/性能分/意图分，确定性 jitter + opacity≈0.45，Top30 高亮，悬停 Tooltip，点击开抽屉）；
   - 模块 C 列表 + 详情抽屉：每页 50 条、排序、分项得分拆解、摘要高亮、`localStorage` 待读清单、CSV/Markdown 导出；
6. **五条 DoD 门禁**：数量守恒（4125/30）、严格离线检测、体积 ≤3.0MB、内联 JS `node --check`、文档联动。
