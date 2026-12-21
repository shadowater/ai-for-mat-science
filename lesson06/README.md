# 第六讲：构建我们的物理模型

[English](en/README.md) · [聚焦阅读器](reader/index.html) · [交互工作台](demos/index.html)

按更新后的大纲，从天体运动进入分子动力学，再实际运行、分析两类 LJ 粒子的对照实验，并阅读冰生长案例。十四节讲义采用按完整小节阅读和分节工作台：同一小节的说明、公式、表格与代码放在一起，长内容在页内滚动。

| 原大纲 | 分章节讲义 | 观察或调整什么 |
| --- | --- | --- |
| 1.1 | [6.1 水星绕太阳](6.1_mercury_model.md) | 初速度与模型假设 |
| 1.2 | [6.2 显式欧拉法](6.2_euler.md) | 步长、参考轨道与误差 |
| 1.3 | [6.3 Velocity Verlet](6.3_verlet.md) | 近似能量守恒与收敛 |
| 1.4 | [6.4 两体与质心](6.4_two_body.md) | 质量比与共同质心；三体延伸 |
| 2.1 | [6.5 势能、力与力场](6.5_force_field.md) | LJ、库仑、键、角、二面角 |
| 2.2 | [6.6 边界与系综](6.6_ensembles.md) | 周期性、热浴、压浴与涨落 |
| 2.3 | [6.7 建模与最小化](6.7_minimization.md) | 原子、位置、参数；重叠与局部极小 |
| 2.4 | [6.8 运行模拟](6.8_running_md.md) | 步长、时长、输出与存储 |
| 2.5 | [6.9 LJ 粒子组分分离](6.9_lj_demixing.md) | 真实 OpenMM 轨迹与 NGLView |
| 2.6 | [6.10 RDF 与时序分析](6.10_rdf_analysis.md) | 粒子对归一化、温度与能量 |
| 2.7 | [6.11 软件、力场与社区](6.11_md_resources.md) | 官方入口、计算化学公社、7 个 QQ 群 |
| 2.8 | [6.12 小分子抑制冰生长](6.12_ice_growth.md) | 读原图、界面速度与证据边界 |
| 新增性质简介 | [6.13 常见性质计算](6.13_properties.md) | RDF、MSD、结构与动力学指标；MDAnalysis / freud |
| 结尾经验分享 | [6.14 在 Agent 时代学习新技术](6.14_learning_with_agents.md) | 样例、缩写、核心思想与辅助复现 |

## 本地打开

在仓库根目录运行：

```bash
python3 lesson06/scripts/serve.py
```

浏览器打开 <http://localhost:8006/reader/>；服务在 WSL 中运行时，Windows 浏览器也使用该地址。保持终端运行，Ctrl+C 停止服务。若默认端口被占用，可用 `--port 8016`。课程网页和随课轨迹不需要 API Key，也不需要安装模拟软件。建议通过 HTTP 打开；外部资源链接仍需网络。

修改 Markdown 后，运行 `python3 lesson06/reader/build_content.py` 重建离线讲义副本。要重新运行 MD 或使用 NGLView Notebook，请按[环境配置](环境配置.md)操作，再打开 [6.9_lj_demixing.ipynb](6.9_lj_demixing.ipynb)。默认读取真实随课数据。新模拟结果写入已忽略的目录；可选软件安装属于自学步骤，不要求课堂现场演示。

## 示例能说明什么

轨道和最小化例子用于理解数值模型。LJ 对照包含两组真实的 216 粒子 OpenMM 运行，每组 50 ps，以及对应 RDF 和时序结果。冰生长案例展示已有原始图件；当前没有完整论文和原始轨迹，不制造冰生长轨迹。前期资料目录的有用内容和图件已纳入编号讲义及 `references/ice/`，旧目录移除。

参阅[来源说明](来源说明.md)和[独立审核](verification/science_review.md)。验证脚本为 `scripts/verify_physics.py`、`scripts/verify_content.py`，以及在可选环境中运行的 `scripts/verify_mixture.py`。浏览器检查见 [reader/README.md](reader/README.md)。软件和数据检查不能代替科学模型的适用性验证。
