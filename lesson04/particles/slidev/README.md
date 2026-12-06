# 颗粒识别与测量 · 课堂演示稿

沿用课程 3 的 16:9、短页讲解、思考题与讲者备注形式。源文件 `slides.md` 可编辑；课件配合工作台操作，不逐页读长讲义。

## 播放与离线备份

- 启动课程 HTTP 服务后，打开 `http://localhost:8004/slidev/dist/`，方向键翻页，演讲者视图查看备注。
- `lesson04-particles.pdf`：离线投影或打印。
- `lesson04-particles.pptx`：PowerPoint 播放版，页面为渲染图片并保留备注；内容修改请编辑 Markdown 后重新导出。

工作台固定使用另一浏览器标签页 `http://localhost:8004/demos/`。端口改变时同步更新地址。

## 修改与构建

在本目录运行：

```bash
npm ci
npm run dev
```

开发地址 `http://localhost:3034/`。导出前首次安装浏览器：

```bash
npx playwright install chromium
npm run build
npm run export:pdf
npm run export:pptx
```

离线 build 使用 `/slidev/dist/` 为站点路径，需从 `particles` 目录启动课程服务。运行时不依赖第三课目录或 npm。

`public/assets` 保存演示所需的数据图。素材说明见上一层 `来源说明.md`，每页相关来源与教学提示放在讲者备注。
