# 第五课：投稿材料与科研出图

[返回课程首页](../README.md)

前四课解决「做出来、看懂、画出来」，这一课解决最后一步——**交出去**。整节课由两个相对独立的单元组成，各自有完整的讲义、操作步骤和产物：

| 单元 | 内容 | 入口 |
|---|---|---|
| **A. LaTeX 基础实操** | 最小文档、常用宏包、数学模式、图、表、交叉引用、文献、化学式 | [进入单元 A](latex/README.md) |
| **B. Origin 出图（两套 Agent 方案）** | 参考图风格复现、origin-pro MCP、doubaoplot、批量出图与交付核对 | [进入单元 B](origin/README.md) |

两个单元可以按顺序上，也可以按学生需求只讲其中一个。建议 180 分钟：单元 A 45 分钟基础实操，单元 B 约 65 分钟，另留约 40 分钟做投稿流程讲解与机动，中间休息 10 分钟。

## 本课的产物

两个单元各留下一个可以带走的文件夹：

```text
latex/basics_demo.tex      # 单元 A：练习文档（课堂边写边编译）
paper/                     # 单元 A：可编译的稿件工程
  main.tex
  sections/
  figures/
  refs.bib
  checklist.md

origin/                    # 单元 B：出图与风格记录
  style_spec.md            # 从参考图拆出的样式表
  fig1.opju / fig1.pdf     # 可编辑工程与导出图
  build_log.md             # 用了哪条路线、哪些样式没做到
```

课程结束时，学生应该能说明：这份 PDF 是怎么编译出来的、图是怎么从数据变成 Origin 工程的、哪些步骤由 Agent 完成、哪些必须人工核对。

## 三小时安排

| 时间 | 单元 | 内容 | 当堂产出 |
|---|---|---|---|
| 0–10 | 开场 | 从实验数据到投稿的地图；两个单元的产物 | 理解交付物 |
| 10–55 | A | LaTeX 基础：最小文档 → 宏包 → 数学 → 图 → 表 → 引用 → 文献 → 化学式 | 一份边写边编译的练习文档 |
| 55–65 | — | 休息 | |
| 65–130 | B | 参考图拆样式 → doubaoplot 批量出图 → origin-pro MCP 演示 → 两条路线对比 | `figures/` 与一份路线对比记录 |
| 130–170 | 投稿流程 | 期刊要求、图宽与参考文献格式、版本控制与交付自查（教师讲解，按时间取舍） | `checklist.md` 草稿 |
| 170–180 | 收尾 | 作业、讨论 | 勾选清单 |

内容超载时，单元 A 优先保住「LaTeX 工程 + 参考文献」，单元 B 优先保住「参考图拆样式 + doubaoplot 批量」；MCP 可以只演示不实操。

## 前置条件

- 第三课的文献记录或参考文献表，第四课导出的一张图（SEM、NMR 或 Matplotlib 图均可）。
- 没有自己材料的同学使用随课样例，不影响完成。
- 不需要先会编程。Agent 负责写脚本和命令，学生负责给目标、确认语义、核对结果。

文献元数据与 bib 的整理见[Zotero 与参考文献](zotero/README.md)：Better BibTeX 导出干净 bib，以及可选的 zotero-mcp 用法。

## 运行环境

完整安装步骤、验证命令和已知问题见[环境配置](环境配置.md)。

- **LaTeX**：MiKTeX + Strawberry Perl + VS Code LaTeX Workshop，主文件用 XeLaTeX 编译；Overleaf 作为零安装备用入口。
- **Origin**：Windows + 已授权的 Origin/OriginPro。课堂介绍两条 Agent 路线：
  - `doubaoplot`：Skill + 本地 Python 运行时，模板化、批量快；
  - `origin-pro` MCP：模型逐步调用工具，灵活但慢，适合探索。
- 两套 Origin 方案都需要本机 Origin，学生没有授权时以观摩为主；出图单元同时保留 Matplotlib 作为无授权替代。

## 评价与作业

- 单元 A：`paper/` 能编译、清单勾选、`refs.bib` 通过 DOI 校验、有 `submitted-v1` 快照。
- 单元 B：能从一个参考图拆出样式表，用至少一条路线完成一张可编辑 Origin 图，并写清哪些样式被应用、哪些被拒绝。
- 课后：补 `cover_letter.md`、highlights 与补充材料；对 `refs.bib` 做一次人工抽查，记录发现的错误。

## 待定事项

- 总体[课程大纲](../ai_materials_course_outline.md)的第 5、6 课仍是旧安排（文献获取、LaTeX），需要与本课对齐。
- 单元 B 的两条路线在课堂上的比例：演示为主还是让学生都装一遍。
- 单元 A 正文用英文模板加中文注释，还是中英双版本。
