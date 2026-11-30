---
theme: default
title: 第三课 · 文献检索与数据提取
info: 面向材料科学学生的 Agent 实践课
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
drawings:
  persist: false
transition: none
exportFilename: lesson03
---

<div class="eyebrow">AI FOR MATERIALS SCIENCE · LESSON 03</div>

# 文献检索<br>与数据提取

<div class="lead">使用 Agent 构建聚酰亚胺结构—性能数据集</div>

<div style="margin-top:65px;font-size:20px;color:#bcddda">检索文献　／　表示结构　／　提取与核对</div>

<!--
本课面向无 AI 和计算机背景的材料科学学生。以聚酰亚胺薄膜杨氏模量为案例，学习从文献检索到数据核对的流程。
讲义入口：../README.md。主案例：Xu et al., Polymers 2025, 17, 1505, DOI 10.3390/polym17111505。
-->

---

# 本课任务

<div class="two spaced">
<div><h2>论文中的信息</h2><p>单体结构图</p><p>合成配比</p><p>性能表格</p></div>
<div><h2>模型需要的数据</h2><p><strong>二胺结构 + 二酸酐结构 + 比例</strong></p><div class="hero">↓</div><p><strong>杨氏模量 E / GPa</strong></p></div>
</div>

<!--
这只是教学用简化模型。合成、加工和测试条件也会影响性能，在实际数据集中应另外记录。今天先完成一条记录，再处理整篇论文。
来源：3.2_data_mining.md。
-->

---

# 数据集构建流程

<div class="steps">
<div><b>01</b><h2>检索文献</h2><p>关键词与参考文献</p></div>
<div><b>02</b><h2>定义字段</h2><p>输入 X 与输出 Y</p></div>
<div><b>03</b><h2>表示结构</h2><p>原子、键与 SMILES</p></div>
<div><b>04</b><h2>解析 PDF</h2><p>版面与内容识别</p></div>
<div><b>05</b><h2>核对导出</h2><p>定位原文并修正</p></div>
</div>

<!--
介绍五个环节，每一步都有明确的输入与输出。无需在这里展开工具细节。
-->

---

# 每个环节都先做一条样例

<div class="steps">
<div><b>1</b><h2>手动完成</h2><p>明确操作与判断标准</p></div>
<div><b>2</b><h2>理解工具</h2><p>了解输入和输出</p></div>
<div><b>3</b><h2>交给 Agent</h2><p>描述任务与格式</p></div>
<div><b>4</b><h2>对照核验</h2><p>记录来源与修正</p></div>
</div>

<!--
教师先示范一条，学生再动手。在遇到不熟悉的任务时，鼓励学生向 Agent 提问获取步骤，再通过样例理解步骤。
来源：guide.md。
-->

---

<div class="eyebrow">01 · 文献检索</div>

# 先准备检索词，再导出元信息

<div class="two">
<div><h2>向 Agent 描述课题</h2><p>聚酰亚胺薄膜</p><p>杨氏模量与力学性能</p><p>实验论文与综述</p></div>
<div><h2>在数据库中检索</h2><p><strong>polyimide · film</strong></p><p><strong>Young’s modulus · tensile</strong></p><p>导出：标题、摘要、DOI</p></div>
</div>

<!--
可在 Web of Science、Scopus 等平台按当前界面和访问权限操作。示例提问：请提供英文关键词、常见同义词和适合所用数据库的布尔检索式。导出元信息还可包含作者、期刊、年份。
来源：3.1_find_letter.md。
-->

---

# 文献筛选的两种方法

| 方法 | 如何判断 | 需要关注 |
| --- | --- | --- |
| 关键词匹配 | 检查指定词是否出现 | 同义词漏检、无关内容误检 |
| Agent 语义分析 | 结合摘要判断研究对象与性能 | 结果核对、Token 成本 |

<div class="rule">可先用宽泛关键词初筛，再让 Agent 分析候选摘要。</div>

<!--
两种方式都有可能误判。课堂用现有沙盒比较固定样例，不把演示中的结果当成普遍准确率。让学生说明筛选依据。
来源：3.1_find_letter.md；demos/01_literature_search/。
-->

---
class: question
---

# 摘要中没有 modulus，会漏检吗？

<div class="quote">mechanical strength<br><strong>σ: 152.5–248.1 MPa</strong><br><strong>E: 2.1–3.4 GPa</strong></div>

<p class="spaced">检索条件：<code>polyimide AND modulus</code></p>

<!--
先让学生判断，再解释：本案例摘要用 E 和 GPa 表示杨氏模量，单独要求 modulus 会漏掉它。语义分析可结合符号、单位和上下文判断。
引文摘自用户提供的 polym17111505.pdf 第1页摘要，DOI 10.3390/polym17111505。
-->

---

# 用参考文献扩展检索范围

<div class="large spaced">候选论文 → 全文确认 → 参考文献 → 再筛选</div>

<div class="two rule">
<div><h2>人工确认</h2><p>是否包含目标结构与性能数据</p></div>
<div><h2>Agent 辅助</h2><p>通过 Crossref / OpenAlex 获取元信息</p></div>
</div>

<p class="muted">每轮保留 DOI，便于定位论文、去重和下载。</p>

<!--
以综述或相关实验论文为种子扩展参考文献，称为引用滚雪球。API 是程序查询数据的接口；返回字段和可用信息以实际响应为准。
来源：3.1_find_letter.md。
-->

---
class: question
---

# 练习 1 · 筛选一篇论文

<div class="hero">3 分钟</div>

1. 判断摘要是否涉及目标材料与杨氏模量
2. 写下一条保留或排除的理由
3. 对比关键词匹配与 Agent 的判断

<p class="footnote">互动入口：文献检索与引用滚雪球沙盒</p>

<!--
打开 http://localhost:8000/demos/01_literature_search/ 。课前在 lesson03 目录执行 python -m http.server 8000。
重点讨论命中依据，而非只看筛选标签。主论文可能用符号 E 表示模量。
-->

---

<div class="eyebrow">02 · 定义数据</div>

# 一条记录包含哪些字段？

| 样品 | 二胺结构 | 二酸酐结构 | 摩尔比 | E / GPa |
| --- | --- | --- | --- | --- |
| PABA-6FDA | PABA 的结构 | 6FDA 的结构 | 1:1 | 3.4 |

<div class="two rule">
<div><h2>模型输入 X</h2><p>单体结构与配比</p></div>
<div><h2>模型输出 Y</h2><p>杨氏模量与单位</p></div>
</div>

<div class="source">案例数据：Polymers 2025, 17, 1505，Table 5</div>

<!--
表格中的 PABA 和 6FDA 是缩写，还需转换为结构表示。实际记录应保留原始不确定度 3.4 ± 0.3 GPa；本页为简化字段展示。来源：3.2_data_mining.md；polym17111505.pdf。
-->

---

# 同时记录实验条件

<div class="steps">
<div><b>结构</b><p>单体、比例<br>分子量与分布</p></div>
<div><b>加工</b><p>溶剂、温度<br>成膜与热处理</p></div>
<div><b>测试</b><p>拉伸速率、温度<br>样品尺寸</p></div>
</div>

<div class="rule">难以统一的条件，可先保留原文描述。</div>

<!--
不同论文的测试条件会影响数据可比性。此页说明简化模型的边界，无需逐项讲解所有工艺参数。来源：3.2_data_mining.md。
-->

---

<div class="eyebrow">03 · 分子结构表示</div>

# 分子结构需要记录什么？

<div class="two spaced">
<div><h2>拓扑连接</h2><p>原子种类与数量</p><p>原子之间的连接关系</p><p>化学键类型</p></div>
<div><h2>立体化学</h2><p>顺反构型</p><p>手性等空间构型</p><div class="rule muted">绘图方向与配色可以改变</div></div>
</div>

<!--
分子图片可以通过视觉模型处理。本课选择结构化表示，便于存储、核对和后续特征计算。构象与聚集态结构也可能影响材料性质，本节先讨论单体结构。
来源：3.2.1_molecular_structure.md。
-->

---

# 三维坐标与 SMILES

<div class="compare">
<div><h2>三维坐标</h2><p>记录原子的空间位置</p><p class="muted">用于查看构象与分子模拟</p><p class="smiles">x　y　z</p></div>
<div><h2>SMILES</h2><p>用字符串记录原子和连接</p><p class="muted">便于存储、传递和结构处理</p><p class="smiles">CCO</p></div>
</div>

<!--
乙醇 SMILES 为 CCO，也可写为 OCC。SMILES 通常还需编码或转换为分子描述符、指纹或分子图后，供具体模型使用。不同坐标文件格式支持的化学键信息有所区别，不将所有坐标格式等同。
来源：3.2.1_molecular_structure.md。
-->

---

# SMILES 的三个基本符号

| 写法 | 含义 | 示例 |
| --- | --- | --- |
| 原子符号 | 依次连接的原子 | `CCO` |
| `=` 与 `( )` | 双键与支链 | `CC(=O)C` |
| 配对数字 | 闭环键 | `C1=CC=CC=C1` |

<p class="rule">对乙酰氨基酚：<code>OC1=CC=C(C=C1)NC(=O)C</code></p>

<!--
分别对应乙醇、丙酮和苯。配对数字表示闭环键，不表示原子数量。普通有机子集原子的部分氢可以隐式表示。详细语法放到互动实验室讲解。
来源：3.2.1_molecular_structure.md。
-->

---
class: question
---

# 练习 2 · 写出并核对 SMILES

<div class="two">
<div><div class="hero">3 分钟</div><p>乙醇</p><p>丙酮</p><p>对苯二胺</p></div>
<div class="spaced"><h2>核对步骤</h2><p>输入字符串</p><p>渲染分子图</p><p>检查原子与连接位置</p></div>
</div>

<!--
打开 http://localhost:8000/demos/02_molecular_smiles/ 。参考答案：CCO；CC(=O)C；Nc1ccc(N)cc1。接受等价 SMILES，核对结构而非字符串完全一致。
-->

---

# 复杂结构：识别、渲染、修正

<div class="large spaced">论文结构图 → OCSR → SMILES → Ketcher 核对</div>

<div class="two rule">
<div><h2>OCSR</h2><p>识别图中的原子与化学键</p></div>
<div><h2>Ketcher</h2><p>显示结构，并交互编辑</p></div>
</div>

<p class="muted">核对重点：漏原子、键类型、取代位置。</p>

<!--
OCSR 指光学化学结构识别。可使用现有讲义中的 ocsr.dp.tech 与本地 Ketcher。这里讲工作流程，不承诺每次识别都正确。
来源：3.2.1_molecular_structure.md。
-->

---
class: question
---

<div class="eyebrow">04 · PDF 解析</div>

# 练习 3 · 手动查找 PABA-6FDA

<div class="hero">3 分钟</div>

1. 二胺和二酸酐的结构在哪里？
2. 两者的投料摩尔比是多少？
3. 杨氏模量是多少？单位是什么？

<p class="footnote">使用 polym17111505.pdf，记录页码与图表编号。</p>

<!--
先不展示后续答案。结构见第6页 Scheme 2；投料见第5页2.4节；模量见第14页 Table 5。页码按论文页码。来源：用户提供的主案例论文。
-->

---

# 结构来源：Scheme 2

<div class="paper-crop scheme"><img src="/assets/page_06.png" alt="主论文第6页 Scheme 2：6FDA 与六种二胺的聚合路线"></div>

<div class="source">原图：Xu et al., Polymers 2025, 17, 1505，第 6 页，Scheme 2（CC BY 4.0）</div>

<!--
图像直接使用用户提供的论文页面，显示下方 Scheme 2 区域。请学生定位 PABA、6FDA，并核对它们在反应式中的角色。图片使用 CSS 裁切，不重新绘制化学结构。
-->

---

# 手动查找结果

| 字段 | PABA-6FDA | 来源 |
| --- | --- | --- |
| 单体结构 | PABA + 6FDA | 第 6 页 · Scheme 2 |
| 摩尔比 | 1:1 | 第 5 页 · 2.4 节 |
| 杨氏模量 | **3.4 ± 0.3 GPa** | 第 14 页 · Table 5 |

<p class="rule">保留这条记录，用于核对 Agent 的提取结果。</p>

<div class="source">来源：polym17111505.pdf</div>

<!--
二胺和6FDA均为4.0 mmol。解释平均值与不确定度应分别保留；教学数据表中使用3.4作为模型目标数值。
-->

---

# PDF 解析分为两步

<div class="compare">
<div><h2>1 · 识别版面</h2><p>标题、段落、表格、结构图</p><div class="hero" style="font-size:43px">类型 + bbox</div></div>
<div><h2>2 · 识别内容</h2><p>文字、表格行列、分子结构</p><div class="hero" style="font-size:43px">文本 + SMILES</div></div>
</div>

<div class="rule">输出结构化 JSON，保留每个内容块的位置。</div>

<!--
本课用 Uni-Parser 演示多模态解析。纯文本提取不能直接保留结构图中的化学连接，表格还需要恢复行列关系。bbox 是内容块在页面中的边界框。
来源：3.2.2_pdf_parser.md；data/polym17111505_parsed.json。
-->

---

# 内容类型决定识别方法

| 内容 | 方法 | 输出 |
| --- | --- | --- |
| 标题、段落、图题 | OCR / 文本提取 | 文本 |
| 表格 | 表格结构识别 | 行列与数值 |
| 化学结构图 | OCSR | SMILES 等结构表示 |
| 其他图像 | 保留位置与图像 | 待进一步处理 |

<!--
介绍概念即可，不需要解释模型架构。Uni-Parser 与其他工具的具体输出字段以实际结果为准。
来源：3.2.2_pdf_parser.md。
-->

---

<div class="eyebrow">05 · 核对与导出</div>

# 每条数据都保留来源

<div class="two spaced">
<div><h2>数据字段</h2><p>样品编号</p><p>结构、比例、数值与单位</p></div>
<div><h2>证据字段</h2><p><strong>DOI / 文件名</strong></p><p><strong>page · bbox · 图表编号</strong></p></div>
</div>

<div class="rule">点击字段 → 跳转原页 → 高亮来源 → 人工核对</div>

<!--
bbox 的坐标体系应与页面对应，如像素或归一化坐标。本课数据中保留多种坐标用于工作台定位，展示时不用展开坐标换算。
来源：3.2.3_extract&label_data.md。
-->

---

# 两类常见提取错误

<div class="compare">
<div><h2>数值列错位</h2><p>PABA-6FDA</p><div class="old">388 → <strong>3.4</strong></div><p class="muted">Tg / °C 被误填为 E / GPa</p></div>
<div><h2>结构漏原子</h2><p>ODA 的两个苯环之间</p><div class="hero" style="font-size:45px">补回醚氧 O</div><p class="muted">对照原图，用 Ketcher 修正</p></div>
</div>

<div class="source">课堂预设错误：data/polyimide_extraction_samples.json</div>

<!--
错误 SMILES：Nc1ccc(-c2ccc(N)cc2)cc1；正确结构：Nc1ccc(Oc2ccc(N)cc2)cc1。说明这两处是教学预设错误，不能作为实际模型错误率的证据。
-->

---
class: question
---

# 练习 4 · 核对并导出 6 条数据

<div class="hero">5 分钟</div>

1. 点击字段，定位原文
2. 修正 PABA 的模量与 ODA 的结构
3. 逐条标记已核验，导出 CSV / JSON

<p class="footnote">互动入口：PDF 解析与数据核对工作台</p>

<!--
打开 http://localhost:8000/demos/03_pdf_parse_verify/ ，切换至数据核对模式。提醒学生标记已核验前实际查看证据。
本课SMILES标准值为人工转录并核对的数据；不要将其全部描述为OCSR的原始识别输出。来源：data/polyimide_ground_truth.csv 的 smiles_provenance 字段。
-->

---

# 六个样品的杨氏模量

<div class="two wide-left">
<div>
<div class="bar-row"><span>PABA</span><div class="bar" style="width:100%"></div><span>3.4</span></div>
<div class="bar-row"><span>DABA</span><div class="bar" style="width:91.18%"></div><span>3.1</span></div>
<div class="bar-row ester"><span>APAB</span><div class="bar" style="width:76.47%"></div><span>2.6</span></div>
<div class="bar-row ester"><span>ABHQ</span><div class="bar" style="width:73.53%"></div><span>2.5</span></div>
<div class="bar-row ether"><span>TPE</span><div class="bar" style="width:67.65%"></div><span>2.3</span></div>
<div class="bar-row ether"><span>ODA</span><div class="bar" style="width:61.76%"></div><span>2.1</span></div>
<p class="footnote">E / GPa；条形从 0 起，固定二酸酐为 6FDA</p>
</div>
<div><h2>观察连接基团</h2><p><strong>酰胺键</strong>　3.1–3.4</p><p>酯基　　2.5–2.6</p><p>醚键　　2.1–2.3</p><p class="footnote">这是本组样品的趋势。</p></div>
</div>

<div class="source">数据：polym17111505.pdf，Table 5；data/polyimide_ground_truth.csv</div>

<!--
让学生先描述观察，再讨论可能机理。酰胺的刚性和链间氢键、醚键的构象柔顺性可帮助解释本组数据。六个样品的比较不足以独立证明普遍因果规律。图只展示表中中心值。
-->

---

# 课后任务：换一篇论文

<div class="large">polym12020413.pdf</div>

1. 手动找出 4 个样品的单体与配比
2. 确认论文实际报告的性能指标
3. 让 Agent 提取 Tg 与 CTE，并逐条核对

<p class="rule">提交：数据表 + 来源位置 + 修正记录</p>

<div class="source">Jiang et al., Polymers 2020, 12, 413 · DOI: 10.3390/polym12020413</div>

<!--
样品为 PI-Ia、PI-Ib、PI-IIa、PI-IIb；单体为 HPMDA、HBPDA 与 MeDABA、ClDABA。第8页 Table 2 报告 Tg 与 CTE 等；储能模量见第11页 DMA 曲线和正文。提醒学生区分杨氏模量与储能模量，按实际报告的指标建立字段。
来源：3.2.3_extract&label_data.md；用户提供的 polym12020413.pdf。
-->
