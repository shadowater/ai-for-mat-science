# 验证范围与记录

## 已验证

- 文件校验：42 个案例文件 SHA-256；三张原图和历史预测 TIFF 与原元数据中的哈希一致。
- 数学与测量：不连续及大编号、像素面积守恒、边缘与角落、空预测、全部过滤、孔洞周长、已知圆形的周长近似、单位换算和非法输入。
- 浏览器数据：RLE 解码与原始 NumPy 标签逐像素相同；各实例面积与四方向 Crofton 周长重新计算一致。
- 实际脚本运行：SEM09 全部 214、边缘排除 3、保留 211；生成 CSV、过滤标签、叠加图与运行记录。
- 工作台：5 个案例、实例/表格选择、二值掩膜、标签显示、背景点击、过滤、标定与输入检查、备注、案例间状态保留、重置、CSV/JSON 下载；390 px 宽度无整页横向溢出。
- 阅读器：7 份文档可读取，折叠答案可展开。
- 课件：22 页逐页加载、无内容越过页面边界、图片正常显示；核对全页缩略图。离线发布使用 hash 路由，刷新深层页不会产生 404。
- 导出：Slidev 生成 PDF 和 PPTX；PPTX 为播放版，页面图片与讲者备注保留。

机器记录：`measurements.json`、`browser.json`、`slides.json`；新测量环境包版本见 `environment.txt`（Python 3.12.11）。视觉检查截图在本地 `screenshots/`，不提交到仓库。

## 未声称完成的事项

- 本次未重新下载 cpsam 权重或重新运行 Cellpose。`scripts/predict.py` 为选做推理入口；已按官方接口准备并进行语法检查，真实运行需在学生/教师的模型环境中验证。
- 没有对三张真实显微图做逐颗粒人工标注，因此不能给出真实颗粒数或分割准确率。
- 没有为真实图填入未经确认的物理标定值。
- 网页测试在本机 Chromium 中完成，未逐一测试其他浏览器、学校投影设备或学生电脑；PowerPoint 导出未在桌面 PowerPoint 中逐页播放。

## 重跑

安装测量依赖后，在本单元目录执行：

```bash
python scripts/verify.py
python scripts/measure.py
```

浏览器检查先在 `slidev` 执行 `npm ci` 并安装 Playwright Chromium，在另一个终端启动课程 HTTP 服务，再在本单元目录执行：

```bash
node scripts/verify_browser.cjs
node scripts/verify_slides.cjs
```

更新课件后需先在 `slidev` 重新执行 build 和导出，再检查。更新案例数据后需重新生成 `data/sha256.json`，不能只改参考计数来让检查通过。
