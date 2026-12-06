---
theme: default
title: 第四课 B · 科研绘图与结构标注
author: AI4Mat
class: cover
aspectRatio: 16/9
canvasWidth: 980
colorSchema: light
fonts:
  sans: Microsoft YaHei
  mono: Consolas
  local: Microsoft YaHei,Consolas
  provider: none
transition: none
routerMode: hash
wakeLock: false
exportFilename: lesson04-plotting
---

<div class="eyebrow">AI FOR MATERIALS SCIENCE · LESSON 04 B</div>

# 科研绘图<br>与结构标注

<div class="lead">从 Nature 图例到可重复生成的 Matplotlib 图</div>

<!--
90 分钟独立单元，60 分钟压缩方案见教师手册。先打开 localhost:8005/demos/。
-->

---

# 今天要生成的图

<img src="/assets/gallery.png" class="plot-wide">

<!--
来源：本课 scripts/plot_gallery.py。左上用 Nature 作者 Source Data；其余为明确标注的教学模拟数据。不要宣称整张总览都是论文复现。
-->

---

# Nature 主例：凝胶的力学性质

<div class="two"><img src="/assets/glassy-fig1.png" class="reference-tall"><div><h2>先看 Fig. 1b</h2><p>应力–应变曲线</p><p>四种单体浓度</p><p>小应变区域放大</p><p class="muted">Wang et al., Nature (2024)<br>10.1038/s41586-024-07564-0</p></div></div>

<!--
原图未改动，版权与来源见 ../来源说明.md。论文 https://www.nature.com/articles/s41586-024-07564-0 。在图册打开大图，只讲 b 的视觉语法，不逐项解释所有材料机制。
-->

---
class: question
---

# 动手：写一份绘图需求

<div class="large">横轴与纵轴是什么？<br>颜色对应哪一列？<br>哪些信息需要查源数据？</div>

<p class="rule">用自己的语言描述，再交给 Agent。</p>

<!--
答案：应变 mm/mm，应力 MPa；颜色对应浓度。核对实际点数、误差含义和输入列。任务 1。
-->

---

# 图的三个层级

<div class="large"><strong>Figure</strong> · 整张画布<br><strong>Axes</strong> · 一个绘图区<br><strong>Axis</strong> · 坐标轴与刻度</div>

<p class="rule">数据系列、图例、标注和色条都要有明确含义。</p>

<!--
打开工作台组件按钮；解释 Axes 与 Axis。接口参考 https://matplotlib.org/stable/users/explain/quick_start.html 。
-->

---

# 最小绘图代码

```python
fig, ax = plt.subplots(figsize=(6.4, 4.4))
ax.plot(x, y, label='PAA-PP-5 M')
ax.set(xlabel='Strain (mm/mm)',
       ylabel='Stress (MPa)')
ax.legend(frameon=False)
fig.savefig('curve.svg')
```

<p class="muted">先从文件取得 x、y；完整可运行版本见讲义。</p>

<!--
不要求背 API，理解每一行改变图的哪个部分。figsize 单位英寸。
-->

---

# 从作者数据重绘

<img src="/assets/01_stress_strain.png" class="plot-wide">

<!--
作者 Source Data Fig.1b，MOESM10。每组 488/381/326/134 点，不是相同长度。脚本保留行顺序、负基线和原始值。来源 https://www.nature.com/articles/s41586-024-07564-0 。
-->

---

# 追踪一个点

<div class="large">Fig. 1b 的 A3:B3</div>
<div class="hero">0.00001 → −0.00401</div>
<div>应变 mm/mm → 应力 MPa</div>
<p class="rule">微小负值保留；基线校正需要另行说明。</p>

<!--
请学生再核对 C3:D3：0.00001,0.14231；E3:F3：0,0.75091。数据来自原作者工作簿，不是图片读数。
-->

---

# 插图只改变显示范围

```python
small = ax.inset_axes([.15, .52, .42, .43])
small.plot(x, y)
small.set(xlim=(0, .3), ylim=(0, 85))
```

<div class="large" style="margin-top:24px">同一组数据，另一个 Axes。</div>
<p>坐标轴相对位置与数据坐标要分清。</p>

<!--
四个数是插图在父 Axes 中的左、下、宽、高比例。任务2改为0–0.2并检查是否遮挡。
-->

---

# 误差条的定义

<img src="/assets/02_errorbar.png" class="plot-wide">

<!--
原作者 Fig.1c 源表有 average/STDEV。此图将双轴改为两个子图；不猜重复数，不将SD改称SEM。来源同主论文。
-->

---
class: question
---

# 平均值和 SD 能画箱线图吗？

<div class="large">中位数在哪里？<br>四分位数是多少？<br>有没有原始观测值？</div>

<!--
答案：不能从均值与SD唯一恢复箱线图。不要让Agent随机补观测值并称为原始数据。只有教学模拟才能显式构造。
-->

---

# 图型取决于研究问题

| 问题 | 图型 |
| --- | --- |
| 变化趋势 | 折线 / 误差条 |
| 变量关系 | 散点与拟合 |
| 分布和组间差异 | 箱线与原始点 |
| 类别组合 / 光谱 / 中间体 | 热图 / 堆叠谱 / 能级图 |

<!--
随后用论文图与课堂结果一一对应。不是函数清单，而是问题到表达的选择。
-->

---

# 散点与拟合：重新计算方程

<img src="/assets/catalyst-fig4.png" class="plot-wide">

<div class="source">Fang et al., Nature Communications 14, 4449 (2023), Fig. 4 · CC BY 4.0</div>

<!--
https://www.nature.com/articles/s41467-023-40177-1 。在工作台切换散点，比较模拟输出。不能复制论文R²；拟合应从自己的数据计算。
-->

---

# 箱线图：看清每组的分布

<div class="two"><img src="/assets/parylene-fig1.jpg" class="reference-tall"><div><p>中位数与四分位距</p><p>须的定义：1.5 IQR</p><p>原论文每组 n = 10</p><p class="muted">Scientific Reports (2018)<br>10.1038/s41598-018-24502-z</p></div></div>

<!--
https://www.nature.com/articles/s41598-018-24502-z Fig.1。CC BY4.0。练习数据每组12个模拟值，不复用论文的显著性星号。
-->

---

# 热图：颜色也有坐标尺度

<img src="/assets/catalyst-fig2.png" class="plot-wide">

<div class="source">Fang et al., Nature Communications (2023), Fig. 2 · CC BY 4.0</div>

<!--
https://www.nature.com/articles/s41467-023-40177-1 。重点b。行列类别、色条单位、vmin/vmax、缺失值。课堂05热图为模拟值与自选色表。
-->

---

# 光谱：注明归一化和偏移

<img src="/assets/glassy-fig2.png" class="plot-wide">

<div class="source">Wang et al., Nature (2024), Fig. 2</div>

<!--
https://www.nature.com/articles/s41586-024-07564-0 。c/d FTIR，e 13C NMR。原图c/d归一化；课堂06只有明确写出的offset。注意波数与ppm轴方向。
-->

---

# 自由能图：水平线表示状态

<img src="/assets/catalyst-fig3.png" class="plot-wide">

<div class="source">Fang et al., Nature Communications (2023), Fig. 3 · CC BY 4.0</div>

<!--
https://www.nature.com/articles/s41467-023-40177-1 。虚线仅连接状态，不是计算的过渡态。完整大图可在参考图册放大；07教学输出仅两组简化模拟值。
-->

---

# 配色与导出

<div class="large">颜色对应组别<br>线型辅助区分<br>最后检查实际尺寸</div>

<p class="rule">Snipaste 取色 · 保存 HEX · PNG + SVG/PDF</p>

<!--
配色不是Nature官方标准。位图检查dpi，矢量检查文字与嵌入图片。工作台调线宽字号，导出需求JSON交给Agent。
-->

---

# NMR 参考：结构对应谱峰

<div class="two"><img src="/assets/nmr-esters.jpg" class="reference-tall"><div><p>甲酸乙酯</p><p>乙酸苄酯</p><p>先看结构，再核对标签。</p><p class="muted">Raja & Barron / LibreTexts<br>Fig. 20 · CC BY 4.0</p></div></div>

<!--
来源见参考图册N3，LibreTexts NMR Spectroscopy Fig20。网页附近正文存在名称与a/b互换，已据图内结构核对。不要把错误正文复制进自己的图注。
-->

---

# 结构与峰使用同一份映射

<img src="/assets/ethyl-acetate_nmr.png" class="plot-wide">

<!--
本课乙酸乙酯教学模拟：a=COCH3、b=OCH2、c=末端CH3。400MHz一阶谱，非实测。脚本 plot_nmr.py。
-->

---

# 自动绘图需要三份输入

<div class="large">谱线：ppm、intensity<br>结构：带 atom-map 的 SMILES<br>映射：标签、原子、峰位</div>

<p class="rule">atom-map 是稳定编号，不是列表下标。</p>

<!--
实测谱须先完成可靠的NMR处理；脚本不处理FID。介绍JSON中的atom_maps并让学生找出b→5→4.12ppm→2H。
-->

---

# 由映射表自动标注

```json
{"label": "b", "atom_maps": [5],
 "ppm": 4.12, "nH": 2,
 "multiplicity": "q", "J_Hz": 7.1}
```

<p>RDKit 标结构 → Matplotlib 画谱 → 同标签排版</p>
<p class="muted">找峰与归属是不同任务；这里使用已给定的归属。</p>

<!--
演示把map5改99触发失败，再恢复。J/400=.01775ppm。nH决定整个峰组面积，非峰高。
-->

---

# 乙醇：OH 随条件变化

<img src="/assets/ethanol_nmr.png" class="plot-wide">

<!--
本课模拟OH=2.60ppm单峰，不声称真实样品都如此。参考 https://www.chemguide.co.uk/analysis/nmr/highres.html 。
-->

---

# 丙酮：两个原子共用一个标签

<img src="/assets/acetone_nmr.png" class="plot-wide">

<!--
本课模拟a映射map1和map4，总计6H。对称性导致等价；不是必须每个原子都有不同峰。参考Purdue丙酮教学页，见图册。
-->

---
class: question
---

# 动手：生成并核对组合图

<div class="large">检查结构与 a/b/c<br>运行三个案例<br>导入两列谱线 CSV</div>

<p class="rule">保留谱宽、实验条件和归属依据。</p>

<!--
任务4。先用模拟输出CSV测试导入，必须继续称模拟；自己实测数据再换入。无法确认归属写疑问。
-->

---

# Seaborn：更快表达统计图

```python
sns.boxplot(data=df, x='group',
            y='strength_MPa', ax=ax)
sns.stripplot(data=df, x='group',
              y='strength_MPa', ax=ax)
```

<p>长表进入统计图，Matplotlib 继续控制 ax。</p>

<!--
运行seaborn_demo.py。这里只讲便利接口；了解默认聚合与误差设置后再使用其他统计函数。https://seaborn.pydata.org/generated/seaborn.boxplot.html 。
-->

---

# Agent 调用 Origin

<div class="large">Python → originpro → Origin<br>导入两列 → 新建图<br>保存 .opju 与 PNG</div>

<p class="rule">需要本机安装和许可；课前验证连接。</p>

<!--
scripts/origin_demo.py。此环境未运行Origin，不展示伪造截图。用专用空白会话，保留用户既有项目。官方API https://docs.originlab.com/originpro/classoriginpro_1_1graph_1_1GPage.html 。2–3分钟带过。
-->

---

# 交付与核对

<div class="large">源数据与绘图脚本<br>结构–峰映射表<br>PNG + SVG/PDF<br>三个数值与标签核对记录</div>

<!--
按任务单提交。问：换数据后哪些部分需要重新确认？数据列、单位、统计定义、映射与实验条件。无需重新手工拖动每一个标签。
-->
