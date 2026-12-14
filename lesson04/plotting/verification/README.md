# 验证范围

本目录保存维护记录，课堂入口见 [README](../README.md)。

- `data-and-scripts.json`：作者数据与工作簿逐点核对（1329 个 XY 对、35 个性质值）、NMR 原子映射与积分、CSV 读取及非法输入、素材校验值、Python 语法与预生成图片存在性。
- `environment.txt`：本机验证使用的 Python 包版本。
- `browser.json`：当前前端路由、图片与交互、阅读器及窄屏检查，以报告中逐项结果为准。
- `verify_settings.py`：网页下载配置实际作用于 Matplotlib 的组件样式，并拒绝非法配置。

维护者在本单元目录运行：

```bash
python scripts/verify.py
python scripts/verify_settings.py
# 先启动 HTTP 8005 服务，并安装 lesson04/scripts 的 Playwright 依赖
node scripts/verify_browser.cjs
```

Seaborn 示例重建：`python scripts/seaborn_demo.py --out assets`，同步生成 `data/seaborn_gallery.json`。修改讲义后运行 `python reader/build_content.py`。

配套 `4.6_matplotlib_reproduction.ipynb` 已执行全部 18 个代码单元格，核对 1,329 个点并导出 PNG/SVG/PDF；Notebook 保留本次运行结果。修改绘图配置接口后，需要重新从头运行 Notebook。

`python scripts/prepare_experimental_nmr.py` 核对实测谱 65,536 个点、横轴端点及 CSV/JSON 无损往返，并重新生成实测组合图。原始 nmrML、JCAMP、实验归属和质量报告的 SHA-256 保存在 `references/nmr-experimental/provenance.json`。

Origin 仅做语法与官方接口核查，未在有授权 Origin 的机器上实测。浏览器结果仅覆盖实际运行的 Chromium；NMR 模拟谱验证不等于未知结构自动归属。
