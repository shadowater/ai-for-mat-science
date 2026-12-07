# 第四课 A：颗粒识别与测量

[返回第四课首页](../README.md) · [课堂讲义](4.1_particle_recognition.md) · [练习与核对](4.4_particle_measurement.md#练习与结果核对) · [教师备课与答案](教师手册.md)

**本单元的任务**：从一张显微图和实例标签出发，检查颗粒边界，统计数量、面积、周长和等效圆直径，导出一份有依据的测量记录。面向无编程基础的材料科研学生，基础课堂按 60 分钟准备。

## 直接开始

在本目录（`lesson04/particles`）打开终端：

```bash
python -m http.server 8004 --bind 127.0.0.1
```

保持终端开启，在浏览器打开：

- **[课程阅读器](http://localhost:8004/reader/)**：仅展示 4.1–4.4 四份讲义，按段落逐步阅读。
- **[颗粒工作台](http://localhost:8004/demos/)**：按 4.1–4.4 分别展示像素观察与标记、检测与分割对比、Cellpose 输出和测量界面；提供 SEM09、SEM10、TSEM11 三个真实案例。

停止服务：在终端按 `Ctrl+C`。端口占用时可换成 8006（8005 留给绘图单元），并同步替换浏览器地址。不要直接双击工作台 HTML。基础网页只需 Python 标准库和浏览器，无须 GPU、Cellpose、API 密钥或外网。

## 课堂材料

| 材料 | 用途 |
| --- | --- |
| [第一节讲义](4.1_particle_recognition.md) | 从位图与边界开始，按下一节依次学习分割、Cellpose 和测量 |
| [练习与提交模板](4.4_particle_measurement.md#练习与结果核对) | 真实显微图核对、测量与迁移练习 |
| [教师手册](教师手册.md) | 60 分钟流程、答案、评分、失败回退 |
| [环境与可选模型推理](环境配置.md) | 默认离线流程及课前 Cellpose 部署 |
| [文献颗粒图片样例](来源说明.md#文献图片样例：使用方法) | 三组开放获取论文原图：微球、棒状颗粒与银壳颗粒，含观察要点及许可 |
| [数据与来源](来源说明.md) | 真实图、历史预测、自制练习与第三方资源说明 |
| [数据目录](data/manifest.json) | 5 个案例，含原始标签、参考表与叠加结果 |

真实案例是已保存的 Cellpose 4.2.1 / `cpsam` 预测。本次教学包重新计算测量，核对原始文件校验值与计数；这些结果不等于人工真值。默认以像素计量，真实图的物理标定由学生对照完整原图确认。

## 脚本实践

浏览器练习不需要安装下列依赖。需要由 Agent 运行测量脚本时，在独立虚拟环境安装：

```bash
python -m pip install -r requirements.txt
python scripts/measure.py
python scripts/verify.py
```

默认结果写入 `outputs/sem09/`，包括全部/保留记录 CSV、轮廓图、过滤后的标签和运行 JSON。输出目录不提交 Git。

教学标定练习（只用于合成矩阵）：

```bash
python scripts/measure.py --case data/toy/case.json --scale 0.5 --min-area 5 --out outputs/toy
```

三张真实图各自计算：

```bash
python scripts/measure.py --case data/sem09/case.json --out outputs/sem09
python scripts/measure.py --case data/sem10/case.json --out outputs/sem10
python scripts/measure.py --case data/tsem11/case.json --out outputs/tsem11
```

基础路径完整使用本目录数据。只有维护者重建样例时才需要旧的 `lesson02/4cellpose/outputs`：运行 `python scripts/build_data.py` 会根据历史预测重建案例包，不会调用模型。旧 outputs 不一定随仓库分发，学生无须运行此脚本。


## 四小节讲义

每个小节独立成文，阅读器在每节内按小段逐步展示：

- [4.1 位图与颗粒边界](4.1_particle_recognition.md)
- [4.2 图像处理与逐像素分割](4.2_image_segmentation.md)
- [4.3 Cellpose 与实际分割输出](4.3_cellpose_outputs.md)
- [4.4 颗粒计数、测量与边缘筛除](4.4_particle_measurement.md)

安装步骤在 4.3 中折叠供自学；标定、核对与脚本拓展练习归入 4.4。
