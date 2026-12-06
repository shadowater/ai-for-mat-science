# 第四课 B · 科研绘图与结构–谱图组合

独立教学包，延续课程 3 的「看成果 → 自己拆解 → Agent 实践 → 人工核对」形式。主讲 Matplotlib，最后简要介绍 Seaborn 与 Agent 调用 Origin。建议 90 分钟；60 分钟压缩方案见教师手册。

## 直接打开

- [课堂讲义](讲义.md) · [学生任务单](练习.md) · [教师手册与答案](教师手册.md)
- [论文图例与 NMR 参考](参考图册.md) · [Agent 提示词](提示词.md) · [环境配置](环境配置.md)
- [来源与使用说明](来源说明.md) · [核验记录](verification/README.md)
- [28 页课件 PDF](slidev/lesson04-plotting.pdf) · [PPTX](slidev/lesson04-plotting.pptx) · [Slidev 源文件](slidev/slides.md) · [离线课件](slidev/dist/index.html)
- [图型与组件工作台](demos/index.html) · [讲义阅读器](reader/index.html)

在本目录启动：

```powershell
python -m http.server 8005 --bind 127.0.0.1
```

然后打开 <http://localhost:8005/reader/>、<http://localhost:8005/demos/> 或 <http://localhost:8005/slidev/dist/>。网页已附图像，可离线使用；不能直接双击 HTML 代替 HTTP 服务。

## 本课交付

1. 用 **Nature 原论文 Source Data** 重绘 PAA-PP 凝胶应力–应变曲线与误差条。
2. 掌握散点、分组统计、热图、堆叠谱线和自由能图的 Matplotlib 表达。
3. 自动生成乙酸乙酯、乙醇、丙酮的「标注结构 + 标注谱线 + 峰表」组合图。
4. 用 `ppm,intensity` CSV 和人工确认的结构–峰映射表替换教学模拟数据。

![主案例重绘](assets/01_stress_strain.png)

![结构与谱图](assets/ethyl-acetate_nmr.png)

## 运行脚本

按[环境配置](环境配置.md)安装后，在本目录执行：

```powershell
python scripts/plot_gallery.py
python scripts/plot_nmr.py
python scripts/seaborn_demo.py
python scripts/verify.py
```

`outputs/` 是学生运行结果，不提交；`assets/` 保存随课发放的已运行参考结果。每个主要示例输出 PNG、SVG、PDF。`data/glassy.json` 是作者数据的可追溯提取；`data/teaching.json` 是固定种子模拟数据；`data/nmr.json` 是明确标注的教学映射和模拟参数。二者不能混称为实验数据。

## 教学安排

| 时间 | 内容 | 学生动作 |
| --- | --- | --- |
| 0–15 min | Nature 图例、图的要素 | 拆解 Fig. 1b，写需求 |
| 15–35 min | Figure/Axes、折线、插图、误差条 | 运行主案例并核对 3 点 |
| 35–50 min | 不同图型与配色 | 选一种图，解释其统计含义 |
| 50–75 min | NMR 与分子标注 | 核对 a/b/c，批量生成 3 张组合图 |
| 75–85 min | Seaborn、Origin | 比较接口，了解外部软件调用 |
| 85–90 min | 导出和提交 | 提交脚本、图片、映射和核对记录 |

## 从网页配置到脚本出图

在工作台调整线宽、字号、配色、图例与单位后，将导出的 `plot-request.json` 保存到本单元目录，运行：

```bash
python scripts/plot_gallery.py --settings plot-request.json --out outputs/custom
```

配置只应用于 `01_stress_strain`，记录写入 `plot-request.applied.json`；其他图型保持示例设置。网页的 CSS 像素按 0.75 转为绘图点单位，脚本最终输出包含局部插图，不是网页截图。正式科研图应保留单位。NMR 工作台支持点击结构圈、峰组标签或表行进行三方高亮，归属仍来自已有教学映射。
