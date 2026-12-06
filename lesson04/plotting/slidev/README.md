# 绘图单元课件

28 页，沿用课程 3 的短页中文 Slidev 形式。源文件为 `slides.md`；图表由 `../scripts` 从数据生成，参考论文图见 `../来源说明.md`。

在本目录运行 `npm.cmd ci`，然后 `npm.cmd run dev`。构建/导出命令见上级环境配置。

`dist/` 随包提供，以 `plotting/` 为 HTTP 服务根目录打开 `/slidev/dist/`。PPTX 为逐页渲染图，修改内容使用 Slidev Markdown；图表本身的可编辑源在 Python 与 JSON 中。
