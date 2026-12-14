# sample.png 风格拆解

测量对象：`lesson05/origin/sample.png`（768 × 548 px，宽高比 1.40）。

## 版式

| 项目 | 测量值 | Origin 对应设置 |
|---|---|---|
| 背景 | 纯白 | 白底、无网格 |
| 边框 | 四边闭合，约 2 px | `axis(op="frame", frame="closed", frame_width=0.9)` |
| 刻度方向 | **朝外**（刻度线在框外） | `axis(op="tick", tick_direction="out")` |
| 主刻度长度 | 5 px，约 3 pt | GUI 设置，见文末 |
| 次刻度长度 | 2 px，约 1.2 pt | GUI 设置，见文末 |
| 次刻度数量 | 主刻度之间 1 个（x 每 500、y 每 10） | GUI 设置，见文末 |
| 版心 | 左 11.3%、右 3%、上 4.7%、下 14.8% | `set_layer_geometry(left=11, top=5, width=86, height=80)` |

## 曲线

| 项目 | 测量值 | Origin 对应设置 |
|---|---|---|
| 图型 | 单条折线，无符号、无图例 | `plot_type="line"` |
| 颜色 | 深红，主色 `#B81E19` | `set_plot_style(rgb="184,30,25")` |
| 线宽 | 约 1.2–1.5 pt（原图 2–5 px） | `line_width=1.3` |

## 文字

| 项目 | 测量值（按单栏 8.3 cm 折算） | Origin 对应设置 |
|---|---|---|
| 字体 | 无衬线，原图为 DejaVu Sans | Arial（或 Liberation Sans） |
| 字重 | 常规，不粗 | `bold=False` |
| 刻度标签 | 约 8 pt | `layer.x.label.pt=8`、`layer.y.label.pt=8` |
| 轴标题 | 约 10 pt | `xb.fsize=10`、`yl.fsize=10` |

## 坐标轴

| 项目 | 取值 |
|---|---|
| X 轴 | 反向，4000 → 400 cm⁻¹，主刻度 1000 |
| Y 轴 | 0 → 100，主刻度 20 |
| 轴标题 | `Wavenumber / cm⁻¹`、`Transmission (%)` |

## 与 XPS 图的区别

- 线宽更细（1.3 pt vs 2–3 pt），边框更细（0.9 pt vs 2.2 pt）；
- 刻度朝外，不是朝内；
- 字体常规，不粗；
- 无图例、无填充、单曲线。

## 复现步骤（固定顺序）

1. `import_data` 导入 CSV；
2. `create_graph(plot_type="line", x_col=1, y_col=2)`；
3. 页面按目标宽度设置，设版心；
4. 颜色、线宽、轴范围、刻度方向、字号；
5. 导出 PDF（矢量）+ PNG（600 dpi），读回 PDF 核对尺寸与字号。

## Origin 2024 下无法脚本化的两项

这两项已实测：属性赋值读回仍为 0，导出文件字节数不变，MCP 报告成功但实际未生效。

1. **刻度长度与次刻度数**：`layer.x.majorLen`、`minorLen`、`minor` 赋值无效。
   GUI 修改：双击坐标轴 → Ticks 选项卡 → Major Tick Length = 3、Minor Ticks Count = 1、Minor Tick Length = 1.2；x、y 轴分别设置。
2. **文本/轴标题上边框**：COM 新建的文本对象自带一条段线，`frame`、`border`、`underline` 属性为 0 或不存在。
   GUI 修改：右键轴标题 → Properties → Text/Frame，Border 设为 None；图例同理。

如果课堂用 Origin 2017，这两项的行为可能不同，需要在 2017 上重新验证。
