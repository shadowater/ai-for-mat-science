# 第三课：文献检索与数据挖掘 —— 从学术论文到 AI-Ready 数据

[返回课程首页](../README.md) · [上一课：第二课 计算机视觉与 MNIST](../lesson02/README.md) · [交互演示总览](demos/README.md) · [教师备课原则](guide.md)

本课面向材料、化学、化工与高分子方向研究生（无须编程基础）。在材料科学研究中，研究“结构—性能关系（构效关系）”所需的大量实验数据都分散在已发表的学术论文 PDF 中。

本课以高性能高分子材料**聚酰亚胺（Polyimide, PI）薄膜的杨氏模量（Young's Modulus, $E$）预测数据集构建**为主线，介绍从**文献检索（3.1）**到**从 PDF 提取可溯源机器学习数据（3.2）**的完整流程。

---

## 课堂演示与课后自学

- **课堂演示**：[Slidev 演示稿与使用说明](slidev/README.md)，或使用 [PowerPoint 播放版](slidev/lesson03.pptx)。
- **课后自学**：按下方章节阅读讲义，先完成思考题与练习，再展开答案核对。
- **专项练习**：[文献检索](demos/01_literature_search/index.html)、[分子结构与 SMILES](demos/02_molecular_smiles/index.html)、[PDF 解析与数据核对](demos/03_pdf_parse_verify/index.html)。

---

## 核心学习原则：先自己做一遍，再指挥 Agent 做

> **在让 Agent 处理任务之前，先自己动手完成一遍，明确任务流程和判断标准，才能有效指挥 Agent 并发现输出结果中的错误。**

本课的每个环节按以下四步进行：

```mermaid
flowchart LR
    S1["1. 手动完成 1 条样例<br/>（读一篇摘要、拆一个分子、从 PDF 查一行数据）"] --> S2["2. 在交互网页查看原理<br/>（引用网络、SMILES 高亮、PDF bbox 解析框）"]
    S2 --> S3["3. 使用 Agent 辅助处理<br/>（向 Agent 提问获取方案，或调用工具提取数据）"]
    S3 --> S4["4. 人工核对结果<br/>（对照原图原表与 bbox 定位框，用 Ketcher 修正错误）"]
```

---

## 学习目标

完成本课后，你可以：

1. **文献检索与参考文献扩展（3.1）**：向 Agent 获取专业英文检索词后，手动从 Web of Science 等数据库检索并导出文献元信息（Metadata）；对比关键词正则匹配与大语言模型语义筛选的差异；利用 Crossref / OpenAlex API 获取参考文献列表扩展文献范围，并按 DOI 下载全文。
2. **定义 AI-Ready 数据（3.2）**：针对聚酰亚胺的杨氏模量 $E$，从论文信息中确定模型的输入 $X$（二胺结构、二酸酐结构、摩尔比）与输出 $Y$。
3. **分子结构的机器表示（3.3）**：理解分子结构的拓扑连接与立体化学本质，认识三维坐标格式（如 PDB）与线性字符串格式 **SMILES**，掌握对乙酰氨基酚的 SMILES 对应关系，并会使用 Ketcher 画板和 OCSR 工具。
4. **理解 PDF 解析流程（3.4）**：先手动从论文中查出 1 条聚酰亚胺数据，再理解多模态解析工具（如 **Uni-Parser**）的两步流程——**版面识别（`bbox`）**与**分类内容识别（OCR / 表格识别 / OCSR）**。
5. **数据提取、溯源与标注核对（3.5）**：从解析 JSON 中提取带 `page` 和 `bbox` 定位信息的数据，并在可视化工作台与 Ketcher 画板中核对并修正提取错误，导出 AI-Ready 数据集。

---

## 课程章节与详细讲义

### 3.1 文献检索
- **讲义**：[3.1 文献检索](3.1_find_literature.md)
- **操作指南与样例**：[Web of Science 文献检索与元信息导出](3.1_wos_search_export.md) · [Excel 导出样例](data/wos_export/savedrecs.xls)
- **交互演示**：[文献检索与参考文献扩展交互沙盒](demos/01_literature_search/index.html)
- **参考脚本与数据**：[`scripts/search_literature_demo.py`](scripts/search_literature_demo.py) · [`data/literature_snowball_sample.json`](data/literature_snowball_sample.json)

### 3.2 数据挖掘：如何做 AI-Ready 的数据
- **讲义**：[3.2 数据挖掘：如何做 AI-Ready 的数据](3.2_data_mining.md)

### 3.3 分子结构的机器表示
- **讲义**：[3.3 分子结构的机器表示](3.3_molecular_structure.md)
- **交互演示**：[分子结构与 SMILES 互动实验室（含 Ketcher 画板）](demos/02_molecular_smiles/index.html)

### 3.4 PDF 解析
- **讲义**：[3.4 PDF 解析](3.4_pdf_parser.md)
- **参考脚本与解析结果**：[`scripts/parse_pdf_demo.py`](scripts/parse_pdf_demo.py) · [`data/polym17111505_parsed.json`](data/polym17111505_parsed.json)

### 3.5 数据提取与标注核对
- **讲义**：[3.5 数据提取与标注核对](3.5_extract&label_data.md)
- **交互演示**：[PDF 解析透视与数据标注核对工作台（含 Ketcher 画板）](demos/03_pdf_parse_verify/index.html)
- **提取样本与标准答案**：[`data/polyimide_extraction_samples.json`](data/polyimide_extraction_samples.json) · [`data/polyimide_ground_truth.csv`](data/polyimide_ground_truth.csv)

---

## 交互式前端工作台总览（`demos/`）

本课配套了 **3 个交互实验沙盒 + 本地部署的开源分子画板 Ketcher**（启动说明见 [`demos/README.md`](demos/README.md)）：

| 交互页面 | 适用环节 | 页面功能 |
| :--- | :---: | :--- |
| **[01 文献检索与参考文献扩展沙盒](demos/01_literature_search/index.html)** | 3.1 | 对比关键词匹配与 Agent 语义初筛的差异，点击核心论文展开 Crossref / OpenAlex 引用网络，导出待下载 DOI 清单 |
| **[02 分子结构与 SMILES 实验室](demos/02_molecular_smiles/index.html)** | 3.3 | 查看 3D PDB 球棍模型，点击对乙酰氨基酚的 5 个化学式分块高亮 SMILES 与 2D 分子图，完成 SMILES 练习并用 Ketcher 编辑聚酰亚胺单体 |
| **[03 PDF 解析与数据核对工作台](demos/03_pdf_parse_verify/index.html)** | 3.4 & 3.5 | **模式 1**：在论文原页上开关和点击不同颜色的 `bbox` 框查看 Uni-Parser JSON；<br>**模式 2**：点击提取出的聚酰亚胺卡片高亮左侧 PDF 原文出处，用 Ketcher 修正错误 SMILES 与模量数值，导出核验后的 CSV/JSON |

---

## 课堂提供的数据与真实论文

1. **[`polym17111505.pdf`](polym17111505.pdf)（主案例论文，开放获取 CC BY 4.0）**：
   - Xu, W. et al. *Effect of Diamine Monomers with Varied Backbone Structures on Dielectric and Other Comprehensive Properties of Fluorinated Polyimide Films*. **Polymers** 2025, 17, 1505. DOI: [`10.3390/polym17111505`](https://doi.org/10.3390/polym17111505)
   - 包含 6 种二胺（`DABA, PABA, APAB, ABHQ, ODA, TPE`）与二酸酐 `6FDA` 按 $1:1$ 均聚的完整反应路线图（第 6 页 Scheme 2）与热学、力学性能表（第 14 页 Table 5）。
2. **[`polym12020413.pdf`](polym12020413.pdf)（拓展对比论文，开放获取 CC BY 4.0）**：
   - Jiang, G. et al. *Reduced Coefficients of Linear Thermal Expansion of Colorless and Transparent Semi-Alicyclic Polyimide Films via Incorporation of Rigid-Rod Amide Moiety: Preparation and Properties*. **Polymers** 2020, 12, 413. DOI: [`10.3390/polym12020413`](https://doi.org/10.3390/polym12020413)
   - 包含 2 种脂环二酸酐（`HPMDA, HBPDA`）$\times$ 2 种芳香二胺（`MeDABA, ClDABA`）合成的 4 个聚酰亚胺样品，供课后自学迁移练习。
