---
theme: default
title: 第四课 A · 颗粒识别与测量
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
exportFilename: lesson04-particles
---

<div class="eyebrow">AI FOR MATERIALS SCIENCE · LESSON 04 A</div>

# 颗粒识别<br>与测量

<div class="lead">从显微图到可核对的数据表</div>

<!--
60 分钟独立单元。先打开 http://localhost:8004/demos/ 并选择 SEM09。
本课材料：../讲义.md、../教师手册.md。基础练习使用离线预测，无需 GPU。
-->

---

# 今天的交付

<div class="two"><div><img src="/assets/sem09-overlay.png" class="case-img"></div><div><h2>每个实例对应一行</h2><p>编号与原图位置</p><p>面积、周长、等效圆直径</p><p>筛选条件与人工核对记录</p></div></div>

<!--
用工作台选一个颗粒，指出测量表对应行。图片来自 data/sem09/overlay.png，基于 BAM 1908248.tif 和保存的 Cellpose 预测，非人工真值。原图来源与许可见 ../来源说明.md。
-->

---

# 每一步先做一个样例

<div class="steps"><div><b>1</b><h2>自己做</h2><p>明确操作与判断标准</p></div><div><b>2</b><h2>看交互</h2><p>把数字对应到像素</p></div><div><b>3</b><h2>交给 Agent</h2><p>运行并给出文件</p></div><div><b>4</b><h2>核对结果</h2><p>记录依据与疑点</p></div></div>

<!--
沿用第三课的节奏。不要求学生手写 Python，但要求能判断输入输出是否合理。
-->

---
class: question
---

# 这里有几个颗粒？

<pre class="matrix">0  0  0  0  0  0
0  2  2  0  7  7
0  2  2  0  7  7
0  0  0  0  0  0</pre>

<p>编号 2 的面积是多少？把 7 改成 42 呢？</p>

<!--
先留一分钟独立思考。答案：2 个实例，编号 2 面积 4 px²。改编号不改变数量。此矩阵与工作台完整手算图是两个尺度的演示，勿混淆 4 px² 与后面 12 px²。
-->

---

# 标签记录像素的归属

| 数据 | 数值含义 |
| --- | --- |
| 灰度原图 | 像素亮暗 |
| 二值掩膜 | 是目标 / 不是目标 |
| 实例标签 | 0 是背景，正整数是实例编号 |

<p class="rule">彩色显示只是给编号配色。测量读取整数标签。</p>

<!--
语义分割关注类别，实例分割区分独立目标。换颜色不会改变标签数组。
-->

---
class: question
---

# 练习 1 · 手算一个实例

<div class="hero">5 分钟</div>

1. 打开“01 手算”，选择编号 2
2. 切换彩色标签与二值掩膜
3. 数像素，核对右侧面积

<p class="footnote">工作台：localhost:8004/demos/</p>

<!--
对应任务单任务 1。工作台编号为 2、7、12、42。编号 2 为 3×4 矩形，面积 12 px²。局部矩阵只显示点击位置周围 9×9 像素。先不填写标定。
-->

---

# 模型与测量的分工

<div class="two spaced"><div><h2>Cellpose 预测</h2><p>输入：显微图的分析区域</p><p>输出：每个像素的实例编号</p></div><div><h2>几何测量</h2><p>输入：整数标签与标定条件</p><p>输出：数量、面积、周长</p></div></div>

<p class="rule">本课使用保存的 cpsam 预测，课前可选部署模型。</p>

<!--
模型版本为随包历史记录的 Cellpose 4.2.1，明确选择 cpsam。当前 API 默认模型可变，不能不填模型名。官方说明 https://cellpose.readthedocs.io/en/latest/models.html 。本次教学包未将重算测量称为重新推理。
-->

---

# 分析区域决定测量范围

<div class="two"><div><img src="/assets/sem09-original.png" class="case-img"></div><div><h2>1024 × 712 像素</h2><p>只分析原图前 712 行</p><p>底部仪器信息不进入分析</p><p>坐标从 ROI 左上角开始</p></div></div>

<!--
图为 BAM 1908248.tif 的分析区显示，来源见 ../来源说明.md。完整原图为 1024×768；在工作台下载 original.tif 查看底部标尺。x 向右，y 向下。没有确认标定之前用像素单位。
-->

---
class: question
---

# 数量相同就正确吗？

<div class="two"><div><img src="/assets/errors-original.png" class="case-img pixel"></div><div><img src="/assets/errors-overlay.png" class="case-img pixel"></div></div>

<p>参考图有 4 个目标，错误标签也有 4 个实例。</p>

<!--
图片由本课生成，是真值与人为设置错误，不是 Cellpose 实测。先问学生是否能只看总数判断，再进入工作台。来源 data/errors/。
-->

---

# 核对四类错误

| 类型 | 原图与标签的对应关系 |
| --- | --- |
| 合并 | 两个可辨认目标使用同一编号 |
| 拆分 | 一个目标出现多个编号 |
| 漏检 | 原图有目标，标签为 0 |
| 误检 | 背景出现实例编号 |

<!--
数量错误可以互相抵消。强调需要看轮廓和对应关系。不要用这张合成图给出模型准确率。
-->

---
class: question
---

# 练习 2 · 标记错误与依据

<div class="hero">5 分钟</div>

1. 在“02 找错”中定位四种错误
2. 给相关实例添加标记与备注
3. 漏检的位置写入“整图备注”

<!--
答案：左上编号 1 合并；右上 3、5 拆分；约 (80,112) 漏检；约 (187,122) 编号 9 误检。先独立操作再揭晓。工作台只记录核对，不修改轮廓。
-->

---

# 面积来自像素计数

<div class="hero">A = N × s²</div>

<p>N：实例的像素数</p>
<p>s：每个像素对应的长度，单位 μm/px</p>
<p class="rule">12 px² × (0.5 μm/px)² = <strong>3 μm²</strong></p>

<!--
本例为手算矩阵。0.5 仅为合成图教学设定，不能套用到真实图。公式假设两个方向像素尺度一致。
-->

---

# 周长依赖边界估计方法

<div class="large spaced">本课：四方向 Crofton 估计</div>

<p>包含内部孔洞的边界</p>
<p>物理周长 = 像素周长 × s</p>
<p class="rule">不同算法或分辨率下，周长可能不同。</p>

<!--
使用 scikit-image regionprops.perimeter_crofton。小矩形的数字周长不必等于解析几何 2(w+h)。面积像素数可以精确核对；周长应对照同一算法。参考 https://scikit-image.org/docs/stable/api/skimage.measure.html#skimage.measure.regionprops 。
-->

---

# 等效圆直径表示同面积圆的尺度

<div class="hero">d = 2 √(A / π)</div>

<p>可以比较面积对应的尺度</p>
<p>长轴、形状与团聚仍需看原图</p>
<p class="rule">本课测量二维投影，不直接推断三维粒径。</p>

<!--
不要把等效圆直径称为真实球体直径。圆度放在讲义选学，不占核心课堂时间。
-->

---
class: question
---

# 标定尺度填成两倍，会怎样？

<div class="two spaced"><div><h2>周长与直径</h2><p>变化多少倍？</p></div><div><h2>面积</h2><p>变化多少倍？</p></div></div>

<p class="rule">真实图标定必须有原图标尺或元数据依据。</p>

<!--
答案：周长与直径 2 倍，面积 4 倍。让学生在 toy 输入 0.5 与 1 比较，然后恢复 0.5。真实图默认标定留空，保存像素单位。导出前填写依据。
-->

---

# 筛选规则改变统计样本

| 规则 | 影响 |
| --- | --- |
| 排除边缘 | 去掉可能不完整的实例 |
| 最小面积 | 去掉小于阈值的实例 |
| 保留全部记录 | 可以追溯排除原因 |

<p class="rule">过滤不能自动修正合并、拆分和漏检。</p>

<!--
在 toy 开启边缘排除，并设最小面积 5：保留编号 2、7，12 因 edge，42 因 small 排除。等于阈值保留。边缘规则可能偏向排除大颗粒，需要报告采样口径。
-->

---

# 三张真实图的保存结果

| 案例 | 全部实例 | 边缘排除 | 保留 |
| --- | ---: | ---: | ---: |
| SEM09 | 214 | 3 | 211 |
| SEM10 | 69 | 2 | 67 |
| TSEM11 | 88 | 2 | 86 |

<p class="footnote">模型预测计数；默认规则，未做物理标定。</p>

<!--
数据来自 data/*/prediction.tif，按当前脚本重算核对。旧历史环境文字与元数据有差异，详情在来源说明。此处不声称这是人工真值或新的模型运行。
-->

---
class: question
---

# 练习 3 · 核对真实图

<div class="hero">10 分钟</div>

1. 在 SEM09 核对一个内部实例
2. 再核对一个边缘实例和一个疑问实例
3. 记录依据，导出 CSV 与核对 JSON

<!--
工作台 SEM09，默认边缘排除、最小面积 0、标定留空。允许疑问实例写“不确定”及原因，不强迫学生虚构错误。可先教师示范一条，再让学生做。任务单任务 3。
-->

---

# Agent 接收明确的小任务

<div class="quote">读取一个案例，按像素单位测量，<br>排除边缘，保留原始文件。<br>输出 CSV、轮廓图和运行记录，<br>展示一个实例的核对过程。</div>

<!--
复制提示词卡中的第 2、3 条，教师实际运行 scripts/measure.py。学生环境未准备好时教师演示，课后补做。必须展示运行输出，不停在代码生成。
-->

---

# 一份结果应带上哪些条件？

<div class="two"><div><h2>来源与测量</h2><p>原图、ROI、标签来源</p><p>标定值和依据</p><p>周长算法</p></div><div><h2>筛选与核对</h2><p>规则、数量和排除原因</p><p>核对位置、问题与依据</p><p>可重复运行的脚本</p></div></div>

<!--
展示导出的 JSON 与脚本 run.json。网页刷新前导出。仅抽查 3 个实例不等于全图人工核验。
-->

---

# 课后：换一个视野

<div class="two"><div><img src="/assets/sem10-overlay.png" class="case-img"></div><div><h2>SEM10 或 TSEM11</h2><p>沿用流程，核对 3 个实例</p><p>说明不同错误与不确定性</p><p>确认标定后再比较物理尺寸</p></div></div>

<!--
图片为 data/sem10/overlay.png，来自 BAM 1908250.tif 保存的模型预测和本课测量。来源与许可见 ../来源说明.md。提交要求见任务单；模型部署为选做。
-->

---

# 今天应能说清的四件事

1. 标签里的数字表示什么？
2. 面积、周长和单位怎么得到？
3. 分割是否可信，如何核对？
4. 筛选规则和结果如何交付？

<!--
请学生分别用自己的话回答。回到原图、标签、表格和条件，强调可检查的工作过程。
-->
