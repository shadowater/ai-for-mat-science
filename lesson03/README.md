# 第三课：文献检索与数据挖掘 —— 从学术论文到 AI-Ready 数据

[返回课程首页](../README.md) · [上一课：第二课 计算机视觉与 MNIST](../lesson02/README.md) · [🎤 课堂互动与学生自学主控台](demos/index.html) · [交互演示总览](demos/README.md) · [教师备课原则](guide.md)

本课面向材料、化学、化工与高分子方向研究生（无须编程基础）。在科研中，当我们想利用机器学习研究材料的“结构—性能关系（构效关系）”时，90% 的真实数据都锁在已经发表的学术论文 PDF 里。

本课以高性能高分子材料**聚酰亚胺（Polyimide, PI）薄膜的杨氏模量（Young's Modulus, $E$）预测数据构建**为主线，带你走完从**“文献检索（3.1）”**到**“把 PDF 变成干净、可溯源的机器学习表格（3.2）”**的完整闭环。

---

## 🎤 两种使用方式：课堂互动授课 vs. 学生课后自学

为了避免课堂上“对着纯文档一直念”的枯燥体验，同时确保同学课后拿回家能独立自学，本课提供**“网页互动主控台 + 折叠式探究讲义”**双轨体验：

| 使用场景 | 推荐入口 | 特色与使用方法 |
| :--- | :--- | :--- |
| **1. 课堂现场教学**<br>*(边讲、边问、边实操)* | **[🎤 打开课堂互动与自学主控台 (`demos/index.html`)](demos/index.html)** | • **问题卡片驱动**：老师抛出问题、学生思考或询问 Agent 后，点击卡片才动态揭示答案与原理图；<br>• **随堂实操倒计时**：内置 4 个随堂动手环节（带计时器、即时填空自检与实验沙盒一键跳转）；<br>• **投屏友好**：大字号、强视觉、无需在多个文档之间来回切换。 |
| **2. 学生课后自学**<br>*(步步有解析、有答案)* | 在主控台右上角切换为 **【📖 课后自学模式】**，或按顺序阅读下方 **Markdown 讲义** | • **先想后看**：讲义中所有思考题与实操答案均采用 `<details>` 折叠框隐藏，先自己动手试，再点开核对详尽解析；<br>• **自学锦囊**：每节末尾配有“课后在自己的课题里怎么向 Agent 提问”的追问指南与自测打卡。 |

---

## 核心学习法则：先自己做一遍，再指挥 Agent 做

> **“如果你自己都不清楚一件事怎么做、怎么算对，你就无法指挥 Agent，更无法发现 Agent 什么时候在胡编乱造。”**

因此，本课的每一个环节都严格按照以下四步推进：

```mermaid
flowchart LR
    S1["1. 我先亲手做 1 条<br/>（看一篇摘要、拆一个分子、从 PDF 找一行数据）"] --> S2["2. 交互网页看清原理<br/>（点开滚雪球网络、SMILES 高亮、PDF 的 bbox 解析框）"]
    S2 --> S3["3. 用 Agent 辅助处理<br/>（通过向 Agent 提问获取方案或调用工具提取数据）"]
    S3 --> S4["4. 我做质检员核对结果<br/>（用溯源框对照原图原表，用 Ketcher 画板修正错误）"]
```

---

## 学习目标

完成本课后，你可以：

1. **文献检索与滚雪球（3.1）**：学会先让 Agent 提供专业的英文检索关键词，再手动从 Web of Science 等检索引擎检索并导出文献元信息（Metadata）；区分“关键词/正则匹配”与“大语言模型语义筛选”的优劣；理解如何利用 Crossref / OpenAlex API 获取参考文献列表做引用滚雪球，最终根据 DOI 下载全文。
2. **定义 AI-Ready 数据（3.2）**：针对具体材料性能（如聚酰亚胺的杨氏模量 $E$），从复杂的论文信息中抽象出简明可行的模型输入 $X$（二胺结构、二酸酐结构、摩尔比）与输出 $Y$。
3. **分子结构的机器表示（3.2.1）**：解释为什么分子截图不是机器可读的本质；认识三维坐标格式（如 PDB）与线性字符串格式 **SMILES**；看懂对乙酰氨基酚的 SMILES 逐块对应关系，并会用分子画板（Ketcher）和 OCSR 工具。
4. **拆解 PDF 解析黑盒（3.2.2）**：先亲手从论文中提取 1 条聚酰亚胺数据；理解多模态解析工具（如 **Uni-Parser**）所做的两件事——**版面识别（`bbox`）**与**分类内容识别（OCR / 表格模型 / OCSR）**。
5. **数据提取、溯源与标注核对（3.2.3）**：理解如何从解析 JSON 中提取带 `page` 和 `bbox` 定位信息的表格数据，并在可视化前端工作台与 Ketcher 分子画板中找出并修正 AI 的提取错误，导出干净的 AI-Ready 数据集。

---

## 课程章节与详细讲义

### 3.1 文献检索
先让 Agent 提供检索关键词，手动从 Web of Science 等文献检索引擎搜索并导出文献元信息（标题、作者、期刊、年份、摘要、DOI）。接着对导出的元信息进行初筛（对比“关键词正则匹配”与“LLM 摘要语义分析”），并可先获取一部分候选文献的 PDF 全文做精细筛选（确认正文与图表确实包含所需数据或属于权威综述），再通过 Crossref 和 OpenAlex API 获取这些核心文献与综述的参考文献列表，循环滚雪球扩展过程，最终按候选 DOI 清单下载文献全文。
- **详细讲义（含折叠思考题与自学指南）**：[3.1 文献检索](3.1_find_letter.md)
- **交互演示**：[文献检索与引用滚雪球交互沙盒](demos/01_literature_search/index.html)
- **参考脚本与数据**：[`scripts/search_literature_demo.py`](scripts/search_literature_demo.py) · [`data/literature_snowball_sample.json`](data/literature_snowball_sample.json)

### 3.2 数据挖掘：如何做 AI-Ready 的数据
以聚酰亚胺（Polyimide）薄膜为例，盘点论文里的化学结构、合成加工条件、测试参数与性能数据。学会抓住主要矛盾建立简化模型：**输入（二胺结构 + 二酸酐结构 + 摩尔比 $1:1$） $\rightarrow$ 输出（杨氏模量 $E$）**。
- **详细讲义（含折叠思考题与自学指南）**：[3.2 数据挖掘：如何做 AI-Ready 的数据](3.2_data_mining.md)

#### 3.2.1 分子结构的机器表示
理解分子结构的本质是“原子 + 化学键连接关系 + 立体构型”。认识三维坐标格式（`pdb`, `xyz`, `sdf`, `mol2`），通过**对乙酰氨基酚（`OC1=CC=C(C=C1)NC(=O)C`）**逐块掌握 **SMILES** 的核心语法，并体验 OCSR（光学化学结构识别）与分子画板。
- **详细讲义（含折叠练习答案与自学指南）**：[3.2.1 分子结构的机器表示](3.2.1_molecular_structure.md)
- **交互演示**：[分子结构与 SMILES 互动实验室（含 Ketcher 画板）](demos/02_molecular_smiles/index.html)

#### 3.2.2 PDF 解析
先亲手从主案例论文 [`polym17111505.pdf`](polym17111505.pdf) 中查出 1 条 `PABA-6FDA` 数据；再拆解多模态科学文献解析器（**Uni-Parser** / MinerU）的工作原理——第一步**版面识别**画 `bbox` 框，第二步按类型调用 **OCR（文字）**、**表格识别**与 **OCSR（分子图转 SMILES）**，输出结构化 JSON。
- **详细讲义（含手动查表核对答案）**：[3.2.2 PDF 解析](3.2.2_pdf_parser.md)
- **参考脚本与解析结果**：[`scripts/parse_pdf_demo.py`](scripts/parse_pdf_demo.py) · [`data/polym17111505_parsed.json`](data/polym17111505_parsed.json)

#### 3.2.3 数据提取与标注核对
从解析 JSON 中提取 6 种氟化聚酰亚胺样品数据并保留 `bbox` 坐标；在可视化前端工作台中，通过“点击数据 $\rightarrow$ 左屏原文自动翻页并高亮 `bbox` + 右屏 2D 分子图与 Ketcher 画板编辑”完成人工核验，揪出 2 处典型提取错误，导出最终的 AI-Ready 数据集。
- **详细讲义（含纠错解析与构效关系总结）**：[3.2.3 数据提取与标注核对](3.2.3_extract&label_data.md)
- **交互演示**：[PDF 解析透视与数据标注核对工作台（含 Ketcher 画板）](demos/03_pdf_parse_verify/index.html)
- **提取样本与标准答案**：[`data/polyimide_extraction_samples.json`](data/polyimide_extraction_samples.json) · [`data/polyimide_ground_truth.csv`](data/polyimide_ground_truth.csv)

---

## 交互式前端工作台总览（`demos/`）

本课配套了 **1 个课堂互动与自学领航主控台 + 3 个专项交互实验沙盒 + 本地部署的开源分子画板 Ketcher**（详细启动说明见 [`demos/README.md`](demos/README.md)）：

| 交互页面 | 适用环节 | 页面核心交互内容 |
| :--- | :---: | :--- |
| **[🎤 00 课堂互动与自学主控台](demos/index.html)** | **全课领航**<br>*(3.1 — 3.2.3)* | 支持**“课堂互动授课模式（提问悬念揭示 + 随堂实操计时器 + 即时填空校验）”**与**“学生课后自学模式（全解析展开 + 自学进度打卡）”**一键切换，串联全部三个实验沙盒 |
| **[01 文献检索与滚雪球沙盒](demos/01_literature_search/index.html)** | 3.1 | 对比关键词硬匹配与 Agent 语义初筛的差异，点击核心论文动态展开 Crossref / OpenAlex 引用网络，导出待下载 DOI 清单 |
| **[02 分子结构与 SMILES 实验室](demos/02_molecular_smiles/index.html)** | 3.2.1 | 查看 3D PDB 球棍模型，点击对乙酰氨基酚的 5 个化学式分块同步高亮 SMILES 与 2D 分子图，完成 SMILES 闯关并用 Ketcher 画聚酰亚胺单体 |
| **[03 PDF 解析与数据核对工作台](demos/03_pdf_parse_verify/index.html)** | 3.2.2 & 3.2.3 | **模式 1**：在论文原页上开关和点击不同颜色的 `bbox` 框查看 Uni-Parser JSON；<br>**模式 2**：点击提取出的聚酰亚胺卡片自动高亮左侧 PDF 原文出处，用 Ketcher 修正错误 SMILES 与模量数值，导出已核验的 CSV/JSON |

---

## 课堂提供的数据与真实论文

1. **[`polym17111505.pdf`](polym17111505.pdf)（主案例论文，开放获取 CC BY 4.0）**：
   - Xu, W. et al. *Effect of Diamine Monomers with Varied Backbone Structures on Dielectric and Other Comprehensive Properties of Fluorinated Polyimide Films*. **Polymers** 2025, 17, 1505. DOI: [`10.3390/polym17111505`](https://doi.org/10.3390/polym17111505)
   - 包含 6 种二胺（`DABA, PABA, APAB, ABHQ, ODA, TPE`）与二酸酐 `6FDA` 按 $1:1$ 均聚的完整反应路线图（第 6 页 Scheme 2）与热学、力学性能表（第 14 页 Table 5）。
2. **[`polym12020413.pdf`](polym12020413.pdf)（拓展对比论文，开放获取 CC BY 4.0）**：
   - Jiang, G. et al. *Reduced Coefficients of Linear Thermal Expansion of Colorless and Transparent Semi-Alicyclic Polyimide Films via Incorporation of Rigid-Rod Amide Moiety: Preparation and Properties*. **Polymers** 2020, 12, 413. DOI: [`10.3390/polym12020413`](https://doi.org/10.3390/polym12020413)
   - 包含 2 种脂环二酸酐（`HPMDA, HBPDA`）$\times$ 2 种芳香二胺（`MeDABA, ClDABA`）合成的 4 个聚酰亚胺样品，供课后自学迁移练习。
