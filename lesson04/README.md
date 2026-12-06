# 第四课：颗粒识别与测量 / 科研绘图与图像组合

[返回课程首页](../README.md) · [完整备课大纲](Readmd.md)

两个单元独立组织，各自准备输入数据、讲义、演示和练习。

## 单元 A：颗粒识别与测量

**[进入颗粒识别教学包](particles/README.md)**

已提供中文讲义、学生任务单、Agent 提示词、教师手册、22 页课件与 PDF/PPTX、5 个离线案例、交互工作台和测量脚本。基础练习无需安装 Cellpose 或使用 GPU。

在 `lesson04/particles` 目录运行 `python -m http.server 8004 --bind 127.0.0.1`，打开 `http://localhost:8004/reader/`。

## 单元 B：科研绘图与图像组合

**[进入科研绘图教学包](plotting/README.md)**

已提供 Nature 化学材料图例、作者 Source Data 重绘、Matplotlib 多图型示例、带结构与峰对应标注的 NMR 自动绘图、讲义、练习、课件、参考图册和交互工作台。最后简要介绍 Seaborn 与 Agent 调用 Origin。

在 `lesson04/plotting` 目录运行 `python -m http.server 8005 --bind 127.0.0.1`，打开 `http://localhost:8005/reader/`。与单元 A 不存在数据或完成顺序依赖。

## 一次启动两个单元

在 `lesson04` 目录运行 `python3 scripts/serve.py`（Windows 可用 `python`）。脚本启动 8004 与 8005；端口占用会明确报错，不会连接到未知服务。终端按 Ctrl+C 同时停止。使用 `--particles-port` 和 `--plotting-port` 可指定其他端口。

两个阅读器均按小节聚焦，支持全屏、方向键、阅读位置与字号记忆。预览插件拒绝 Markdown 时自动使用随包副本；更新材料后运行各单元的 `reader/build_content.py` 同步。

统一启动脚本同时提供跨课程资料路径，并根据实际端口连接两个单元。大纲里的另一个单元会进入对应阅读器，第二、三课的参考材料从本地仓库打开。若仍使用单元内的 `python -m http.server`，跨课程链接会明确标注“在线仓库”；需要离线查看这些资料时，请使用统一启动脚本并保留完整课程仓库。
