# 第四课 B：科研绘图

[返回第四课首页](../README.md)

本单元按“读图 → 复原调试 → 核磁与结构 → 其他图型 → Origin 连接”组织。每份讲义有对应演示，阅读器按小段展示。

## 五份讲义与演示

| 讲义 | 演示 |
| --- | --- |
| [4.5 Nature 图片解析与图像组件](4.5_nature_figure.md) | [打开](demos/?lesson=4.5) |
| [4.6 Matplotlib 复原与调试](4.6_matplotlib_reproduction.md) | [打开](demos/?lesson=4.6) |
| [4.7 核磁谱图与分子结构](4.7_nmr_annotation.md) | [打开](demos/?lesson=4.7) |
| [4.8 其他图型、colorbar 与 Seaborn](4.8_plot_types_seaborn.md) | [打开](demos/?lesson=4.8) |
| [4.9 连接 Origin：简单了解](4.9_origin_connection.md) | [打开](demos/?lesson=4.9) |

## 启动

在本目录运行 `python -m http.server 8005 --bind 127.0.0.1`，打开 [阅读器](http://localhost:8005/reader/) 或 [演示导航](http://localhost:8005/demos/)。课堂图像和数据均随包提供，前端不需要安装绘图库。

需要重绘时，按[环境配置](环境配置.md)安装，然后运行：

```bash
python scripts/plot_gallery.py
python scripts/plot_nmr.py
python scripts/prepare_experimental_nmr.py
python scripts/seaborn_demo.py
python scripts/verify.py
```

[4.6 配套 Notebook](4.6_matplotlib_reproduction.ipynb) 支持逐单元格复原；每项组件修改后立即显示 SVG，最后只导出 SVG。[4.7 分子与核磁组合 Notebook](4.7_nmr_composition.ipynb) 依次演示单独绘制分子 SVG、单独绘制实测谱 SVG、组合为一个 SVG，保留矢量内容。启动方法见[环境配置](环境配置.md#运行-notebook)。

网页配置下载为 `plot-request.json` 后，可运行 `python scripts/reproduce_figure.py --settings plot-request.json --out outputs/custom`。网页即时预览由浏览器绘制；Python 输出由 Matplotlib 生成。

`assets/` 保存预生成图片，`outputs/` 保存本机运行结果。作者 Source Data、NP-MRD 实测核磁谱、固定种子模拟图型和教学模拟核磁谱分别注明来源，不能混称为实测数据。Origin 仅介绍接口，本机未验证连接。

[来源与许可](来源说明.md) · [参考图册](参考图册.md)
