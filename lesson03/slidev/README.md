# 第三课 Slidev 演示稿

26 页，16:9。每页围绕一个概念或操作展开，详细解释、练习答案与来源放在讲者备注中。

## 播放

在本目录执行：

```bash
npm install
npx playwright install chromium
npm run dev
```

- 演示：http://localhost:3030/
- 讲者视图：http://localhost:3030/presenter/
- 全页预览：http://localhost:3030/overview/

方向键翻页。修改 `slides.md` 可更新内容，`style.css` 控制排版。

课堂练习使用三个专项演示页面。在 `lesson03` 目录另开终端运行 `python -m http.server 8000`，然后选择：

- 文献检索：http://localhost:8000/demos/01_literature_search/
- 分子结构与 SMILES：http://localhost:8000/demos/02_molecular_smiles/
- PDF 解析与数据核对：http://localhost:8000/demos/03_pdf_parse_verify/

四个练习的具体入口也写在讲者备注中。

## 导出

```bash
npm run export:pptx
npm run export:pdf
```

`lesson03.pptx` 用于直接播放，Slidev 将每页渲染为图片，保留讲者备注。修改内容请编辑 `slides.md` 后重新导出。

如需 PowerPoint 中可编辑的文字和形状，可执行：

```bash
npx slidev export --format pptx-editable --with-clicks false --output lesson03-editable.pptx
```

可编辑导出在 PowerPoint 中可能出现字体替换或换行差异；建议使用微软雅黑字体，并检查版式。

## 内容与素材

内容来自本课讲义与 `data/polyimide_ground_truth.csv`。Scheme 2 原图使用用户提供的 `polym17111505.pdf` 第 6 页渲染图，来源为 Xu et al., *Polymers* 2025, 17, 1505，DOI `10.3390/polym17111505`，CC BY 4.0。

导出机制参考：https://sli.dev/guide/exporting 。
