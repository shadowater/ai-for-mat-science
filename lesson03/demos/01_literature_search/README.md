# 3.1 文献检索与引用“滚雪球”沙盒（01_literature_search）

[返回第三课演示总入口](../README.md) · [打开课堂互动主控台](../index.html)

## 🎯 教学目标与标准五步流程

面向零计算机背景的材料科学研究生，通过直观交互完整还原 **3.1 文献检索与引用滚雪球** 的标准科研流程：

1. **Step 1：先让 Agent 提供检索关键词 / 检索式 & 手动从 Web of Science 导出元信息**：
   - 先向 Agent 描述课题需求，让 Agent 生成覆盖材料同义词与性能指标的英文关键词及布尔检索式（如 `TS=(("polyimide*" OR ...) AND ("modulus" OR "tensile*" OR ...))`）。
   - 由人手动在 **Web of Science** 等文献检索引擎中搜索，并批量导出文献的**元信息**（标题、作者、期刊、年份、摘要、DOI 等；*延伸：也可通过开放学术 API 获取文献信息*）。
2. **理解核心名词**：在页面顶部“零基础名词卡片”中用通俗语言解释了**文献元信息（Metadata）、DOI、正则表达式（Regex）、API 与 JSON、引用滚雪球（Citation Snowballing）**。
3. **Step 2（交互实验 A：根据导出的元信息进行筛选）**：
   - 内置从检索引擎导出的 16 篇真实聚酰亚胺（Polyimide）文献元信息池（包含本课主论文 `10.3390/polym17111505`、`Chem. Rev. 2024` 顶刊综述、使用同义词的实验论文、以及锂电碳化负极/陶瓷气凝胶/医学导管等干扰文献）。
   - **方式 1（关键词/正则匹配，可能不那么精确）**：尝试输入 `polyimide AND modulus`，实时高亮命中词，直观看到为什么用 `E: 2.1–3.4 GPa`、`elastic stiffness`、`tensile properties`、`mechanical stiffness` 或 `Poly(ether imide)s` 表述的论文会被漏检（橙色卡片），而包含 `polyimide` 和 `modulus` 的碳纤维负极或陶瓷有限元模拟却被误命中（红色卡片）。
   - **方式 2（Agent / LLM 语义分析，可识别同义表达，但消耗 Token）**：让摘要过一遍语言模型，查看 Agent 对每篇摘要的 0~10 分相关性打分、自动提取的【研究对象】【目标性能】标签及筛选理由。
   - **推荐实战（宽进严出两阶段）**：先用宽泛正则零成本过滤明显无关文献，再让 Agent 精读剩余摘要，兼顾高查全率与省 Token。
4. **Step 3（交互实验 B：先获取部分 PDF 精细筛选 $\rightarrow$ 参考文献“滚雪球” Citation Snowballing）**：
   - **获取部分 PDF 精细筛选**：在摘要初筛后、进行滚雪球扩展前，先下载获取一部分高潜文献的 PDF 全文做精细筛选（确认正文和图表里确实有目标实验数据，或确认确实是高质量综述）。
   - **引用滚雪球循环**：以精细筛选出的核心文献（尤其是**综述文献**）为种子，点击 **“❄️ 展开参考文献滚雪球”**，可在右侧切换 **Crossref API** 与 **OpenAlex API**，查看真实 API 请求 URL、获取其引用的参考文献列表元信息（JSON 结构）以及交互式 SVG 引用网络图，并**循环这个过程**。
   - 优先读取 `../../data/literature_snowball_sample.json`，并在 `file://` 直接双击打开时自动切换至内置完整参考文献集。
5. **汇总候选 DOI 清单与全文下载指南**：
   - 最终得到候选文献的元信息列表（其中最重要的是 **DOI**）。
   - 支持勾选 **ShowJCR 分区过滤**（参考 <https://github.com/hitfyd/ShowJCR>），一键导出纯 DOI 列表（`.txt`）、元信息表格（`.csv`）或 BibTeX 引文（`.bib`）。
   - 附有全文下载说明：学校图书馆不提供可以给 Agent 批量使用的自动下载方式，需通过手动下载、Open Access 开放获取直链或学术共享渠道下载。

## 🚀 运行方法

- **直接双击打开**：双击本目录下的 `index.html` 即可离线运行全部交互。
- **本地 HTTP 服务打开**：在 `lesson03` 目录运行 `python3 -m http.server 8000`，访问 <http://localhost:8000/demos/01_literature_search/>。
