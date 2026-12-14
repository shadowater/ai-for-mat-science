# 第四课：颗粒识别与测量 / 科研绘图与图像组合

[返回课程首页](../README.md)

两个单元独立组织，沿用第三讲的方式：先手动完成一个样例，通过交互演示理解过程，再让 Agent 处理并人工核对。讲义中的思考题先呈现问题，参考答案默认折叠；操作练习与结果核对放在对应讲义内。

## 单元 A：颗粒识别与测量

**[进入颗粒识别教学包](particles/README.md)**

已提供 Markdown 讲义、章节阅读器、3 个真实案例、四个分节交互界面和测量脚本；思考题、操作练习和核对答案直接放在讲义中。基础练习无需安装 Cellpose 或使用 GPU。

在 `lesson04/particles` 目录运行 `python -m http.server 8004 --bind 127.0.0.1`，打开 `http://localhost:8004/reader/`。

## 单元 B：科研绘图与图像组合

**[进入科研绘图教学包](plotting/README.md)**

已提供 Nature 化学材料图例、作者 Source Data 重绘、Matplotlib 复原调试、核磁与分子联动、散点/colorbar 与 Seaborn 图库，以及 Origin 连接简介；五份讲义配五个演示界面。

在 `lesson04/plotting` 目录运行 `python -m http.server 8005 --bind 127.0.0.1`，打开 `http://localhost:8005/reader/`。与单元 A 不存在数据或完成顺序依赖。

## 一次启动两个单元

在 `lesson04` 目录运行 `python3 scripts/serve.py`（Windows 可用 `python`）。脚本启动 8004 与 8005；端口占用会明确报错，不会连接到未知服务。终端按 Ctrl+C 同时停止。使用 `--particles-port` 和 `--plotting-port` 可指定其他端口。

两个阅读器均按小节聚焦，支持全屏、方向键、阅读位置与字号记忆。预览插件拒绝 Markdown 时自动使用随包副本；更新材料后运行各单元的 `reader/build_content.py` 同步。

统一启动脚本同时提供跨课程资料路径，并根据实际端口连接两个单元。课程首页中的另一个单元会进入对应阅读器，第二、三课的参考材料从本地仓库打开。若仍使用单元内的 `python -m http.server`，跨课程链接会明确标注“在线仓库”；需要离线查看这些资料时，请使用统一启动脚本并保留完整课程仓库。

## 章节目录

| 章节 | 讲义 |
| --- | --- |
| 4.1 位图与颗粒边界 | [阅读讲义](particles/4.1_particle_recognition.md) |
| 4.2 图像处理与逐像素分割 | [阅读讲义](particles/4.2_image_segmentation.md) |
| 4.3 Cellpose 与实际分割输出 | [阅读讲义](particles/4.3_cellpose_outputs.md) |
| 4.4 颗粒计数、测量与边缘筛除 | [阅读讲义](particles/4.4_particle_measurement.md) |
| 4.5 Nature 图片解析与图像组件 | [阅读讲义](plotting/4.5_nature_figure.md) |
| 4.6 Matplotlib 复原与调试 | [阅读讲义](plotting/4.6_matplotlib_reproduction.md) · [Notebook](plotting/4.6_matplotlib_reproduction.ipynb) |
| 4.7 核磁谱图与分子结构 | [阅读讲义](plotting/4.7_nmr_annotation.md) · [Notebook](plotting/4.7_nmr_composition.ipynb) |
| 4.8 其他图型、colorbar 与 Seaborn | [阅读讲义](plotting/4.8_plot_types_seaborn.md) |
| 4.9 连接 Origin：简单了解 | [阅读讲义](plotting/4.9_origin_connection.md) |
