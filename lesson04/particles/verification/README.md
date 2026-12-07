# 验证范围与记录

## 已验证

- 文件校验：42 个案例文件 SHA-256（JSON/CSV 将 CRLF 统一为 LF 后计算，其他字节不变；二进制文件按原始字节计算）；三张原图和历史预测 TIFF 与原元数据中的哈希一致。
- 数学与测量：不连续及大编号、像素面积守恒、边缘与角落、空预测、全部过滤、孔洞周长、已知圆形的周长近似、单位换算和非法输入。
- 浏览器数据：RLE 解码与原始 NumPy 标签逐像素相同；各实例面积与四方向 Crofton 周长重新计算一致。
- 实际脚本运行：SEM09 全部 214、边缘排除 3、保留 211；生成 CSV、过滤标签、叠加图与运行记录。
- 工作台：5 个案例、实例/表格选择、二值掩膜、标签显示、背景点击、过滤、标定与输入检查、备注、案例间状态保留、重置、CSV/JSON 下载；390 px 宽度无整页横向溢出。
- 阅读器：8 份文档（含第四课首页）逐一核对标题；逐小节显示、所有小节图片加载、字号和位置记忆、方向键、403 与 file:// 副本回退均已验证。

机器记录：`measurements.json`、`browser.json`；新测量环境包版本见 `environment.txt`（Python 3.12.11）。视觉检查截图在本地 `screenshots/`，不提交到仓库。

## 未声称完成的事项

- 本机已完成下述 sem09 实际推理验证；尚未在新环境重新推理 sem10、tsem11，也未验证 GPU 推理。
- 没有对三张真实显微图做逐颗粒人工标注，因此不能给出真实颗粒数或分割准确率。
- 没有为真实图填入未经确认的物理标定值。
- 网页测试在本机 Chromium 中完成，未逐一测试其他浏览器、学校投影设备或学生电脑。

## 重跑

安装测量依赖后，在本单元目录执行：

```bash
python scripts/verify.py
python scripts/measure.py
```

维护者先在 `lesson04/scripts` 执行 `npm install` 和 `npx playwright install chromium`，在另一个终端启动课程 HTTP 服务，再在本单元目录执行：

```bash
node scripts/verify_browser.cjs
```

更新案例数据后需重新生成 `data/sha256.json`，不能只改参考计数来让检查通过。

2026-12-06 在 WSL 重跑：原清单的 20 个文本文件仅因 Git 换行转换不一致；逐项确认能还原原 CRLF 摘要后更新为 LF 校验。新增换行等价、内容变化与二进制变化的验证，不跳过数据完整性检查。

## 2026-12-07 WSL Cellpose 本地部署

- 独立环境：`.cellpose/venv/`，Python 3.12.16、Cellpose 4.2.1、PyTorch 2.15.0+cpu；依赖一致性检查通过。完整安装清单保存在本地 `.cellpose/installed-requirements.txt`。
- 官方 `cpsam` 权重缓存：`.cellpose/models/cpsam`，1,233,587,898 字节；SHA-256 为 `e1440429eb384f95afe32bcba6510f90d518eaedc917ede549bed6804004abe2`，与下载源摘要一致。
- WSLg / Qt Wayland 图形界面实际打开并加载 `sem09/original.tif`，模型选择 `cpsam`。
- `scripts/predict.py` 完整运行 sem09 的 712 × 1024 分析区域，CPU 推理 118.86 秒：214 个实例，默认去边缘筛选后 211 个；不作为人工真值。
- 后续 `scripts/measure.py` 成功生成两个 CSV、筛选标签及叠加图，计数与预测一致。
- 新结果位于 `outputs/cellpose-deployment/sem09/` 和 `outputs/cellpose-deployment/sem09-measurement/`，未覆盖随课案例；原有 `scripts/verify.py` 的 42 项资源校验及测量检查通过。
- `.cellpose/` 和 `outputs/` 均通过 `git check-ignore` 检查，环境、权重与本次输出不提交。

重跑请使用新的输出目录，命令见 [环境配置](../环境配置.md)。
