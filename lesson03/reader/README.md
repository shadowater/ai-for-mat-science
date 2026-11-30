# 章节聚焦阅读器

在 `lesson03` 目录启动：

```bash
python3 -m http.server 8000
```

打开 <http://localhost:8000/reader/>。推荐使用此本地服务。预览服务拒绝 Markdown（如 HTTP 403）、请求失败或直接双击 HTML 时，自动使用 reader/content.js 中的讲义副本；页面会显示提示。图片与演示仍需能访问 lesson03 中对应目录。

- 点击左侧目录：只显示选中的小节，其他章节自动收起。
- 点击上一节、下一节，或按左右方向键切换。
- 点击“目录”隐藏侧栏，“全屏”进入演示；A− / A＋调整字号。
- 参考答案沿用讲义原有折叠块，默认收起。
- 分子和 PDF 章节有演示按钮，另开标签页，返回后仍停留在原节。
- 自动记住最近的小节和字号；地址栏可复制分享当前小节。

内容直接读取现有 3.1–3.5 讲义及 Web of Science 操作指南。每个二级标题作为一节，三级标题留在节内；开头说明作为“导读”。无需转换 Notebook，也不修改原讲义。正常本地服务下，修改 `.md` 并保存后刷新页面即可。使用副本时，先在 lesson03 目录运行 `python3 reader/build_content.py`，再刷新；副本不会自动同步。公式、流程图、表格、图片与相对链接均在本地处理；外部资料链接仍需联网。

章节顺序在 `app.js` 的 `files` 数组中维护。新增小节会改变该文件内的序号，因此旧的节链接与保存位置可能需要重新选择。

## 本地依赖

为离线使用，以下文件从工作环境现有安装复制，未修改库代码。详见 `vendor/NOTICE.txt` 与对应许可证。

- Lute 1.7.3：B3log / 88250，Mulan PSL v2；https://github.com/88250/lute
- KaTeX 0.16.47：KaTeX contributors，MIT；https://github.com/KaTeX/KaTeX
- Mermaid 11.15.0：Mermaid contributors，MIT；https://github.com/mermaid-js/mermaid

本页面只加载课程目录中列出的受信任讲义，不提供上传或任意 URL 渲染功能。
