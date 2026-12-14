# 单元 B：Origin 出图（两套 Agent 方案）

[返回第五课](../README.md)

本单元回答一个问题：**怎么让 Agent 把数据画成一张能继续编辑的 Origin 图？** 课堂上介绍两条已经跑通的路线，并在同一份数据上对比。

建议 65 分钟。产物是 `figures/`：一份从参考图拆出的样式表、至少一张可编辑的 `.opju`、导出的 PDF/PNG，以及一份“哪些样式做到、哪些没做到”的记录。

## 时间安排

| 时间 | 内容 | 当堂产出 |
|---|---|---|
| 0–10 | 两条路线总览：MCP 与 Skill + 运行时 | 理解区别 |
| 10–20 | 从参考图拆样式：颜色、线宽、刻度、字号 | `style_spec.md` |
| 20–40 | doubaoplot：模板化流程与批量出图 | 一张 `result.opju` + 导出图 |
| 40–55 | origin-pro MCP：模型逐步调用工具 | 一次完整工具调用演示 |
| 55–65 | 对比、限制与交付核对 | 路线对比记录 |

## B1 两条路线总览

两套方案最终都通过 **COM** 操作本机 Origin，差别在“谁在指挥”：

| | origin-pro MCP | doubaoplot |
|---|---|---|
| 形态 | MCP 服务，暴露 45 个工具 | Skill + 本地 Python 运行时 |
| 谁指挥 | 模型逐步调用工具 | 一段程序按固定流程跑完 |
| 速度 | 每步一次模型往返，慢 | 本地进程内完成，快 |
| 自由度 | 高，可临时试任何操作 | 低，只走已验证的 45 条路线 |
| 可复现性 | 依赖模型每次判断 | 同一份 plan 结果一致 |
| 适合 | 探索、一次性任务 | 批量、固定套路、课堂交付 |

两者可以同时安装，互不修改配置；两个技能都响应“用 Origin 画图”时，需要点名调用。安装与验证见[环境配置](../环境配置.md)第九、十节。

## B2 从参考图拆样式

给 Agent 一张参考图，先让它输出一份**可核对的样式表**，而不是直接画。以本课的 `sample.png`（FTIR 透过率谱）为例：

| 项目 | 测量值 |
|---|---|
| 图型 | 单条折线，无符号、无图例、无网格 |
| 颜色 | 深红 `#B81E19` |
| 线宽 | 约 1.3 pt |
| 边框 | 四边闭合，约 0.9 pt |
| 刻度 | 朝外，x 主刻度 1000 / 次 500，y 主 20 / 次 10 |
| 字体 | 无衬线常规体，刻度约 8 pt、轴标题约 10 pt |
| 坐标轴 | x 反向 4000 → 400 cm⁻¹，y 0 → 100 |

测量方法不神秘：读像素得到颜色和线宽，按图宽折算到目标物理尺寸。完整表格见 [`style_spec.md`](style_spec.md)。

课堂要强调：**参考图只约束样式，不提供数据**。像素不能当测量值用，也不允许从图里反推曲线。学生如果只有图没有数据，只能复刻风格，不能复刻结果。

## B3 doubaoplot：模板化流程

### 流程

```text
start → understand（列角色）→ plan（语义确认 + 参考图）→ origin-smoke → render → verify
```

命令入口是技能目录下的 `editaplot.cmd`，也可以由 Agent 调用 `/doubaoplot` 触发。每一步都会产出一份 JSON：列识别、语义契约、绘图方案、Origin 反读报告。`plan` 之前必须由人确认“这张图要表达什么、每列是什么”。

### 本课实测

用 `1.CSV` 到 `5.CSV` 五组 FTIR 数据、以 `sample.png` 为参考：

- 单张：冒烟 8.8 秒，渲染约 14 秒；
- 批量：四组约 3 分钟（脚本循环）；
- 输出：每组一个独立目录，含 `result.opju`、`result.png/pdf/tif`、`origin_verify_report.json`、`reference_style_report.json`；
- 源 CSV 未被修改，Origin 反读校验通过。

### 能落实和不能落实的样式

`reference_style_report.json` 会把每一项标成 `applied`、`rejected` 或 `retained_template_default`。本次 FTIR 模板：

- **applied**：细线（约 1.5 pt）、无图例、白底、无网格；
- **retained**：画幅（约 29 × 18 cm）、模板默认配色、标题写法；
- **rejected**：参考图的红色和 8.3 cm 单栏——FTIR 模板不接受 `series_colors` / `page_size_cm`，精确样式字段目前只对 XPS 开放。

这不是“没调好”，而是模板的能力边界。报告如实写出，学生要养成看这份报告的习惯。

### 标题上的黑线

Origin 2024 通过 COM 新建的文本对象会带一条“段线上边框”，两条路线都会出现。导出后用 [`strip_title_rules.py`](strip_title_rules.py) 清理：

```powershell
python strip_title_rules.py <输出目录或 pdf>
```

脚本按“坐标框外的孤立线段”识别，不依赖固定坐标，换数据、换轴范围仍可用。

## B4 origin-pro MCP：模型逐步调用

### 流程

模型先读 `list_skills` / `get_skill`，再按工具逐步操作：

```text
new_project → import_data → create_graph → add_plot_to_graph
→ set_plot_style → axis → set_tick_labels → set_graph_font
→ export_graph → save_project
```

优点是**什么都能试**：临时加一条参考线、改一个刻度格式、跑一次拟合，都可以直接调对应工具。缺点是每一步都要模型生成参数、等结果，遇到样式不对就要“导出 → 看图 → 再改”。

### 本课实测

- 45 个工具，Origin 2024 上 `new_project`、`create_worksheet`、`list_worksheets` 正常；
- 复现一张 XPS 分峰图的样式，颜色、轴、字号能对上，但渐变填充做不了、图例带段线，前后花了较长时间反复试；
- 会话偶尔会丢内存中的工程，必须勤存 `.opju`。

课堂上建议**只演示、不让学生逐个装**，把重点放在“模型如何决定下一步”和“哪些地方必须人工核对”。

## B5 怎么选

| 场景 | 建议 |
|---|---|
| 同一套路要出很多张 | doubaoplot，模板固定、可批量 |
| 需要临时探索样式 | origin-pro MCP，工具灵活 |
| 课堂演示“Agent 怎么工作” | 先 doubaoplot 看结果，再 MCP 看过程 |
| 学生没有 Origin 授权 | 观摩，或用 Matplotlib 等价脚本 |

一句话：**MCP 给模型一双手，doubaoplot 给模型一条流水线。** 前者适合探索，后者适合重复。

## B6 交付核对

无论哪条路线，一张图要能交付，至少满足：

- 有可编辑的 `.opju`，不是只有 PNG；
- 导出 PDF 为矢量，PNG 分辨率足够；
- 轴标题、刻度、图例没有裁切或重叠；
- 源数据未被修改（反读报告里 `source_data_modified` 为 false）；
- 样式表里承诺的项逐条核对，没做到的写清楚。

## 课堂练习

1. 从 `sample.png` 拆一份 `style_spec.md`，标出颜色、线宽、刻度、字号；
2. 用 `1.CSV` 走一遍 doubaoplot，读 `reference_style_report.json`，说出哪些 applied、哪些 rejected；
3. 用 origin-pro MCP 新建工作簿、画一条线、导出 PDF，记录用了几个工具调用；
4. 用 `strip_title_rules.py` 清理一次导出文件，确认标题线消失。

## 相关文件

- [环境配置](../环境配置.md)：两套方案的安装、验证与已知问题；
- [样式表](style_spec.md)：`sample.png` 的测量结果；
- [清理脚本](strip_title_rules.py)：去掉标题段线；
- [课程技能](../../.claude/skills/origin-figure/SKILL.md)：课程自己的 Origin 图规范。
