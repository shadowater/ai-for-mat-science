# 课堂演示

保留原版主要交互，长说明默认折叠；已删除文献检索演示目录及导航入口。

从 `lesson03` 目录启动：

```bash
python3 -m http.server 8001 --bind 0.0.0.0
```

在 Windows 浏览器打开 <http://localhost:8001/demos/>，不要用编辑器 HTML 预览插件打开。

- [分子结构与 SMILES](02_molecular_smiles/)：四种分子表示、分块联动高亮、三道练习、单体库、结构实时预览、Ketcher 双向编辑。
- [PDF 解析与人工核对](03_pdf_parse_verify/)：原 PDF 与分类定位框、解析内容与 JSON、六个样品的出处定位、模量修改、分子画板回填、CSV / JSON 导出。刷新会重置修改，请先导出。

两个页面读取本地资源，不需要外部 CDN。PDF 渲染失败时显示同页 PNG。数据为本地提取和人工核对的教学数据，并预设两条错误；不是现场调用 Uni-Parser 或 OCSR 服务。SMILES 文本比较只能比较参考写法，不能判定所有等价分子写法。

## 资源来源

- PDF 双栏与定位框交互参考 [MinerU 社区 Layout Viewer](https://github.com/rand777gg/mineru-layout-viewer)，这里为自有教学实现，未安装或复用该项目组件。
- Mozilla PDF.js 3.11.174：本地 `shared/vendor/pdf.min.js` 与 `pdf.worker.min.js`，Apache-2.0，未经修改；[许可证](shared/vendor/PDFJS-LICENSE)。
- Reymond Research Group SmilesDrawer 2.1.7：本地 `shared/vendor/smiles-drawer.min.js`，MIT，未经修改；[许可证](shared/vendor/SMILES-DRAWER-LICENSE)，[项目](https://github.com/reymond-group/smilesDrawer)。
- EPAM Ketcher 3.21.0 Standalone：现有 `ketcher/` 安装，Apache-2.0，[项目](https://github.com/epam/ketcher)。此目录被 Git 忽略，新克隆需另行安装到该位置。
- 论文：Xu et al., Polymers 2025, 17, 1505，CC BY 4.0。
