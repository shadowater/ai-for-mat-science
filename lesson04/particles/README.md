# 第四课 A：颗粒识别与测量

[返回第四课大纲](../Readmd.md) · [课堂讲义](讲义.md) · [学生任务单](练习.md) · [提示词卡](提示词.md) · [教师备课与答案](教师手册.md)

**本单元的任务**：从一张显微图和实例标签出发，检查颗粒边界，统计数量、面积、周长和等效圆直径，导出一份有依据的测量记录。面向无编程基础的材料科研学生，基础课堂按 60 分钟准备。

## 直接开始

在本目录（`lesson04/particles`）打开终端：

```bash
python -m http.server 8004 --bind 127.0.0.1
```

保持终端开启，在浏览器打开：

- **[课程阅读器](http://localhost:8004/reader/)**：讲义、任务单、提示词与教师手册。
- **[颗粒工作台](http://localhost:8004/demos/)**：5 个案例，原图/标签/轮廓联动、像素矩阵、测量、过滤和 CSV/JSON 导出。
- **[课堂演示](http://localhost:8004/slidev/dist/)**：离线网页版课件，含讲者备注。

停止服务：在终端按 `Ctrl+C`。端口占用时可换成 8006（8005 留给绘图单元），并同步替换浏览器地址。不要直接双击工作台 HTML。基础网页只需 Python 标准库和浏览器，无须 GPU、Cellpose、API 密钥或外网。

## 课堂材料

| 材料 | 用途 |
| --- | --- |
| [讲义](讲义.md) | 从实例编号到测量、标定、过滤和核对，含折叠答案 |
| [练习与提交模板](练习.md) | 手算、找错、真实显微图核对与迁移练习 |
| [Agent 提示词](提示词.md) | 配置环境、单图测量、核对、标定与批量处理 |
| [教师手册](教师手册.md) | 60 分钟流程、答案、评分、失败回退 |
| [环境与可选模型推理](环境配置.md) | 默认离线流程及课前 Cellpose 部署 |
| [数据与来源](来源说明.md) | 真实图、历史预测、自制练习与第三方资源说明 |
| [课件说明](slidev/README.md) | 演示稿源文件、PDF/PPTX 与重新构建方法 |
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

