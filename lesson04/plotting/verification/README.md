# 验证范围

此目录是维护者的验证记录，授课内容见上级讲义。

- `data-and-scripts.json`：作者工作簿与提取数据逐点比较，共 1329 个 XY 对和 35 个性质数值；3 个分子的 map ID 与质子数；模拟峰组积分；CSV 导入往返；非法 map 和非单调 ppm 的拒绝；12 个参考文件 SHA-256；Python 脚本语法。
- `environment.txt`：实际运行绘图库与 RDKit 的版本。原始构建环境为 Python 3.12.11 / Windows；2026-12-06 的数据与脚本复验使用 Python 3.14.4 / WSL，包版本见当前 environment.txt。
- `browser.json`：Chromium 下 7 种图型、3 个分子、9 篇阅读器文档（包含参考图册与大纲，逐一核对标题）、控件与 JSON 下载、390 px 移动端宽度。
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

## 本次阅读器与交互修复

阅读器新增按小节聚焦、字号与位置记忆、键盘切换、403/file:// 回退；全部小节图片通过浏览器检查。参考图册不再回退为课堂讲义。NMR 三个案例的全部标签已验证结构、峰组、表格双向联动。

维护者修改结构 SVG/MOL 后运行 `python scripts/build_nmr_links.py` 更新并核对网页原子映射。`python scripts/verify_settings.py` 验证导出的配置实际改变 Matplotlib 图中的线宽、字号、配色、图例、单位，保留源曲线点数并拒绝非法配置。

2026-12-07：实跑练习中的配置副本流程，map 99 被拒绝，恢复 map 5 并将标签改为 B 后正确输出；同一配置导入生成的 CSV 成功，源配置 SHA-256 不变。跨课程导航在 8014/8015 自定义端口验证，包括另一单元阅读器、第二/三课本地文件、全部本地链接；普通 HTTP 服务的在线仓库回退也已核对。导航回归脚本位于 `lesson04/scripts/verify_navigation.cjs`。
