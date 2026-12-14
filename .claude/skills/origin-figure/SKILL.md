---
name: origin-figure
description: 用 Origin/OriginPro 制作并导出投稿级图时使用，包括单栏/双栏尺寸、字号、线宽、导出格式、文件命名与人工核对；也用于 origin-pro MCP 调用失败时的排查。Use when creating or styling publication figures in Origin via the origin-pro MCP server, or when exporting manuscript figures.
---

# Origin 投稿图制作

本文件是第五课的课程规范。origin-pro MCP 服务端自带一份 `publication-figure` 规则，先调用 `get_skill("publication-figure")` 读取它；两者冲突时，尺寸、字号与导出格式以本文件为准，其余配色和默认样式听服务端的。

## 何时使用

- 用户要求用 Origin 画论文图、期刊图或“出版级”图；
- 需要把图导出成 PDF 或 TIFF 并符合期刊尺寸；
- origin-pro MCP 已连接，但不确定该调用哪些工具。

## 前置检查

1. 确认 `origin-pro` MCP 已连接。工具名形如 `mcp__origin-pro__create_graph`；没有这些工具就说明 MCP 未加载，**停止并如实告知**，不要用 Matplotlib 画一张图冒充 Origin 输出。
2. Origin 必须是已授权的正版安装。没有授权就停下来说明，不要尝试绕过。
3. 先调用 `get_skill("publication-figure")`，再开始作图。

## 课程图规范

| 项目 | 单栏 | 双栏 |
|---|---|---|
| 图宽 | 8.3 cm（3.27 in） | 17.4 cm（6.85 in） |
| 最大高度 | 23.3 cm | 23.3 cm |
| 坐标轴标题字号 | 8 pt | 8 pt |
| 刻度标签 / 图例 | 7 pt | 7 pt |
| 面板字母 (a)(b) | 8 pt 粗体 | 8 pt 粗体 |

- 字体统一用 Arial（Origin 里即 Arial 或 Helvetica），全文一致；
- 轴线 0.75 pt，数据线 1.0–1.5 pt，误差棒 0.75 pt，端帽 2–3 pt；
- 白底、无网格、刻度朝内、四边闭合边框；
- 坐标轴标题写成“变量 (单位)”，变量斜体、单位正体，例如 `Temperature (K)`、`c (mg mL⁻¹)`；
- 图例不得压住数据；放不下就移到图框外右侧；
- 线性坐标轴范围紧贴数据，不留空白；主刻度 4–6 个；
- 多条曲线不能只靠红/绿区分，颜色需对色盲友好。

## 导出

| 用途 | 格式 | 要求 |
|---|---|---|
| 投稿正文插图 | PDF（矢量） | 首选；字体嵌入 |
| 线条图位图 | TIFF | 600 dpi |
| 半调图（照片、电镜） | TIFF | 300 dpi |
| 预览、网页 | PNG | 300 dpi，不用于投稿 |

命名与目录：

```text
figures/fig1_schematic.pdf      # 导出图
figures/fig1_schematic.opju     # 对应 Origin 工程
```

导出前先确认目标文件不存在，避免覆盖已有版本。需要改图时导出为 `fig1_schematic_v2.pdf`，不要直接覆盖。

## 工作流程

1. **确认数据**：问清 X 列、Y 列、误差列和分组，不要自行猜测列含义。
2. **导入**：`import_data` 或 `create_worksheet` + `set_worksheet_data`；确认行数与被导入文件一致。
3. **建图**：`create_graph`；多序列用 `add_plot_to_graph`。
4. **样式**：`apply_publication_style` → `set_graph_font` → `axis` / `set_tick_style` → `set_legend`。
5. **导出**：`export_graph`，指定格式、宽度和输出路径。
6. **核对**：打开导出的 PDF，确认宽度、字号、图例位置；必要时用 `pdffonts` 检查字体嵌入。
7. **保存工程**：`save_project`，把 `.opju` 和图放在同一目录。

## 失败处理

| 现象 | 处理 |
|---|---|
| 调用超时或 Origin 无响应 | 先看是否有弹窗（许可、更新、模板提示），关掉后重试一次 |
| 连续两次失败 | 停止，报告卡在哪一步和错误原文，不要反复重试 |
| 工具名不存在 | MCP 未连接；重启 Claude Code 后用 `/mcp` 确认 |
| 图能导出但样式不对 | 先 `get_skill("publication-figure")` 对照规则，再改参数；不要手写大段 LabTalk 猜 |

## 不要做

- 不用截图或 Matplotlib 输出代替 Origin 导出结果；
- 不修改原始数据，不在未说明的情况下平滑、截断或剔除点；
- 不把不同样品的数据叠在一张图里却不说明；
- 不在没有打开导出文件核对的情况下，声称图已符合期刊要求。
