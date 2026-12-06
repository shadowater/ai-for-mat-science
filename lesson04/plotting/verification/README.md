# 验证范围

此目录是维护者的验证记录，授课内容见上级讲义。

- `data-and-scripts.json`：作者工作簿与提取数据逐点比较，共 1329 个 XY 对和 35 个性质数值；3 个分子的 map ID 与质子数；模拟峰组积分；CSV 导入往返；非法 map 和非单调 ppm 的拒绝；12 个参考文件 SHA-256；Python 脚本语法。
- `environment.txt`：实际运行绘图库与 RDKit 的版本。Python 3.12.11，Windows。
- `browser.json`：Chromium 下 7 种图型、3 个分子、8 篇阅读器文档、控件与 JSON 下载、390 px 移动端宽度。
- `slides.json`：28 页 Slidev 逐页加载，图片正常、没有内容超出画布、深链接刷新可用。已人工查看缩略总览和重点页面。

运行：

```powershell
python scripts/verify.py
# 在另一个终端启动根目录 HTTP 服务 8005 后：
node scripts/verify_browser.cjs
node scripts/verify_slides.cjs
```

PDF 与 PPTX 均导出 28 页；PPTX 包含 28 份讲者备注。PPTX 为 Slidev 的页面图导出，未在桌面 PowerPoint 播放验证；Markdown 和 Python/JSON 是可编辑源。

**边界**：Origin 只做代码语法和官方接口检查，没有本机授权软件连接记录；教学 NMR 谱为一阶模拟，结构映射核对不等于未知物自动归属。没有把未获取的论文原始数据或仪器 FID 冒充成已验证输入。Chromium 检查不代表验证所有浏览器。
