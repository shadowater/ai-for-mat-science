# 第三课交互式演示与本地 Ketcher 工作台（3.1 — 3.5）

本目录包含 **AI4Mat 第三课：文献检索与数据挖掘** 的 **3 个专项交互式实验工作台** 以及 **1 套本地部署的 Ketcher 化学结构画板（Standalone 独立纯静态版）**，专为零计算机背景的材料科学研究生设计。

---

## 📁 目录结构与课堂入口

| 目录 / 页面 | 对应课程章节 | 核心交互内容 |
| --- | --- | --- |
| [01_literature_search/index.html](01_literature_search/index.html) | **3.1 文献检索与参考文献扩展** | ① 对比**关键词/正则匹配**（零成本但易漏掉 `E: 2.1-3.4 GPa` / `elastic stiffness` / `tensile properties` 等同义表述）与 **Agent 语义筛选**；② 可视化调用 Crossref / OpenAlex API 展开综述与主论文的**参考文献扩展**；③ 结合 ShowJCR 分区筛选并一键导出候选 DOI 清单（`.txt` / `.csv` / `.bib`）。 |
| [02_molecular_smiles/index.html](02_molecular_smiles/index.html) | **3.3 分子结构与 SMILES 实验室** | ① 对比同一分子（对乙酰氨基酚 $\mathrm{C_8H_9NO_2}$）的 **2D 不同绘制风格、拓扑连接表、可旋转 3D 球棍坐标（PDB）、SMILES 字符串**；② 对乙酰氨基酚 `HOC6H4NHCOCH3` $\leftrightarrow$ `OC1=CC=C(C=C1)NC(=O)C` **5 分块逐块联动高亮拆解**；③ 3 道 SMILES 语法闯关 + 本课论文聚酰亚胺单体库（6FDA + 6 种二胺 + 讲义附图 DIDA）+ **内嵌本地 Ketcher 画板双向联动**。 |
| [03_pdf_parse_verify/index.html](03_pdf_parse_verify/index.html) | **3.4 & 3.5 PDF解析透视与数据标注核对** | **双模式分屏工作台**：<br>• **模式 1（3.4 Uni-Parser 解析透视）**：在 `polym17111505.pdf` 关键页（第 1、5、6、14 页）上叠加 6 类彩色 `bbox` 识别框（标题、段落、表格、图题、化学结构 OCSR、图片），点击任意框透视识别引擎与原始 JSON；<br>• **模式 2（3.5 AI-Ready 数据提取与人工核验）**：核对 Agent 提取的 6 组聚酰亚胺样品数据，点击字段自动翻页并闪烁高亮原文出处 `bbox`，修正 2 处典型错误（`ODA-6FDA` 二胺缺醚氧、`PABA-6FDA` 模量误取 $T_g$ 值 `388`），唤起 Ketcher 修改分子并导出核对后的 CSV / JSON 数据集。 |
| [ketcher/index.html](ketcher/index.html) | **3.3 & 3.5 本地分子画板** | 预编译独立静态包 **epam/ketcher v3.21.0 (Standalone)**，内置 Indigo WASM 化学引擎，无需后端服务器即可在浏览器中绘制分子、芳香化、Clean 排布、导入导出 SMILES 与 Molfile。（注：该目录已按课程仓库规范加入 `.gitignore`）。 |

---

## 🚀 两种打开与运行方式

### 方式一：直接双击打开（支持 `file://` 离线运行）

直接打开三个专项演示目录中的 `index.html`，使用内置示例完成文献筛选、SMILES 练习或 PDF 数据核对。Ketcher 自动传值需使用下方的本地 HTTP 服务。

### 方式二：一行命令启动本地静态服务（推荐，解锁 Ketcher 画板跨窗口自动传值）

由于现代浏览器的同源安全策略（CORS），在 `file://` 协议下父页面无法直接通过 JavaScript 读写内嵌 `iframe` 中的 Ketcher 实例。若希望体验 **“点击单体卡片一键载入 Ketcher 画板 + 修改后一键回填 SMILES”** 以及动态 `fetch` 读取 `../../data/` 下的 JSON 文件，请在终端进入 `lesson03` 根目录运行：

```bash
cd /root/aimat/github-course-repo/lesson03
python3 -m http.server 8000
```

随后在浏览器中访问：
- 3.1 文献检索与参考文献扩展：<http://localhost:8000/demos/01_literature_search/>
- 3.3 分子结构与 SMILES 实验室：<http://localhost:8000/demos/02_molecular_smiles/>
- 3.4 & 3.5 PDF解析透视与数据标注核对：<http://localhost:8000/demos/03_pdf_parse_verify/>
- 独立全屏 Ketcher 分子画板：<http://localhost:8000/demos/ketcher/>

---

## 📦 本地 Ketcher 重新部署说明（供助教/教师参考）

由于 `/lesson03/demos/**/ketcher/` 已加入仓库 `.gitignore` 以保持 Git 仓库轻量，若在新机器克隆仓库后需部署本地 Ketcher，只需下载官方预编译的 `ketcher-standalone` 静态包并解压到 `demos/ketcher/` 即可：

```bash
mkdir -p /root/aimat/github-course-repo/lesson03/demos/ketcher
curl -sL "https://github.com/epam/ketcher/releases/download/v3.21.0/ketcher-standalone-3.21.0.zip" -o /tmp/ketcher-standalone.zip
unzip -q -o /tmp/ketcher-standalone.zip -d /root/aimat/github-course-repo/lesson03/demos/ketcher
```

---

## 📚 数据来源与开源许可声明

- **核心教学论文**：Wenhao Xu, Xiaojie He, Yu Zhou, Lan Jiang, Weiyou Yang, Qinghua Lu, and Peng Xiao. *Effect of Diamine Monomers with Varied Backbone Structures on Dielectric and Other Comprehensive Properties of Fluorinated Polyimide Films*. **Polymers** 2025, 17(11), 1505. DOI: `10.3390/polym17111505`（遵循 **CC BY 4.0** 开放获取许可协议）。
- **化学结构编辑器**：[epam/ketcher](https://github.com/epam/ketcher) v3.21.0 Standalone（Apache-2.0 License）。
- **期刊分区查询工具延伸参考**：[hitfyd/ShowJCR](https://github.com/hitfyd/ShowJCR)。
