# ECharts 本地离线资产来源说明

- 文件：`echarts.min.js`
- 版本：Apache ECharts `5.5.1`
- 来源：`https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js`（一次性下载到本地仓库，**演示运行时不联网、不引 CDN**）
- 下载日期：2026-12-19
- sha256：`e84270bd0cd5bdf60fefc26d00c2a391cb2e81f4d26a7a9ee16185a54773a3cf`
- 大小：1,030,855 bytes
- 许可证：Apache License 2.0（见同目录 `ECHARTS_LICENSE.txt`）
- 使用方式：`lit_explorer.html` 通过相对路径 `<script src="assets/echarts.min.js"></script>` 加载，**不内嵌进 HTML**；若该文件缺失或加载失败，页面内置原生 Canvas 兜底渲染（`renderFallbackTrend` / `renderFallbackScatter`），筛选、列表与详情抽屉保持可用。

> 如需更新版本：替换本目录文件并同步更新本文件 sha256、`60_build_explorer.py` 构建报告中的记录。
