# 第六课 · 物理建模与分子动力学：聚焦阅读器

从 `lesson06/` 启动本地 HTTP 服务后打开 `reader/`。阅读器收录 6.1–6.14 共十四节中英双语讲义（中文根目录 `6.1_mercury_model.md`–`6.14_learning_with_agents.md`，英文 `en/` 同名文件，共 28 篇），每个 `##` / `###` 小节完整呈现为一页（`#` 标题与顶部导航并入首个小节，侧栏仅列实际小节标题；页内正常垂直滚动，不整章一次堆叠）。

## 功能
- 章节切换（侧边目录、`?doc=6.1`–`6.14`，`?doc=lecture` 默认定位 6.1）
- 中英双语切换（顶部 `EN` / `中文` 按钮或 `?lang=zh|en`）
- 本地离线数学渲染（随包 KaTeX，支持 `$...$`、`$$...$$`、`\(...\)`、`\[...\]`，无外网 CDN 依赖）
- 离线内容副本回退（`file://` 打开或 HTTP 失败时自动回退至 `content.js`）
- 每节底部直达对应交互工作台、速查页或学习路径（`../demos/?lesson=6.1`–`6.14`）

## 更新离线副本
编辑讲义 Markdown 后，在 `lesson06/` 目录运行：

```bash
python3 reader/build_content.py
```

本地第三方依赖 Lute 与 KaTeX 的版本、校验和与许可证见 `vendor/NOTICE.txt`。

## 可选前端校验
- 物理与数值计算校验（无需 npm 依赖）：`node tests/verify_physics.cjs`
- 浏览器端到端校验（可选依赖 `playwright`）：`node tests/verify_browser.cjs`，可通过 `LESSON06_PLAYWRIGHT`、`LESSON06_BROWSER`、`LESSON06_BASE_URL` 环境变量覆盖本地路径与测试服务地址。
