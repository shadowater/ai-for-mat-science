# 第六讲（Lesson 06）科学审核报告

- **当前状态（本轮全 14 节 6.1–6.14 科学审核完成）**：
  - **第一阶段（6.1–6.7 历史审核，已闭环）**：`6.1`–`6.7` 中英文讲义、`demos/physics.js`、`demos/orbit_workbenches.js`、`demos/md_workbenches.js`、`verify_physics.py`（14/14）及 `tests/verify_physics.cjs` 均已完成审核与实测通过。
  - **第二阶段（6.8–6.12 新增、资产迁移与前端/Notebook 实测，已闭环）**：`references/ice/provenance.json`（8 张冰生长原图已逐字节核对迁移，旧 `mechanics/` 与 `openmm/` 已删除且在 `/tmp` 备份）、中英文 `6.8`–`6.12`、`6.9_lj_demixing.ipynb`（`nglview==3.1.4`、`setuptools>=70,<81` 真实 JupyterLab 交互实测通过）、`scripts/mixture.py`、`scripts/analyze_mixture.py`、`verification/mixture.json`、`demos/case_workbenches.js`（含 `6.12` 证据分级修正）及 `verification/browser.json`（16 组检查通过）均已核验通过。
  - **第三阶段（扩展至 14 节：6.13 常见性质计算 & 6.14 Agent 学习法，科学性与双语核对通过）**：中英文 `6.13_properties.md`、`6.14_learning_with_agents.md`、`verify_content.py`（14 节双语检查通过）、`data/property_analysis_resources.json`（14 项性质 + 2 个工具）及 `data/learning_channels.json`（4 个教师推荐频道）**均已落盘核验通过**。
- **验证范围声明**：真实 JupyterLab 浏览器实测已确认 `nglview 3.1.4`（配合 `setuptools<81`）渲染蓝/橙粒子与周期盒成功（`canvas=1`、无 JS 错误），前端 14 节浏览器自动化测试（`verification/browser.json`）已全部通过，本文档已人工复核 `tests/screenshots/reader-6.1-subsection.png` 与 `demo-6.8-desktop.png`。

---

## 一、原始大纲问题修复汇总

| 编号 | 原大纲问题（严重程度） | 修复落盘文件 | 权威证据 | 核验结果 |
| --- | --- | --- | --- | --- |
| SR-01 | 声称椭圆轨道运动方程“有显式解”（High） | `6.2_euler.md`、`en/6.2_euler.md`、`scripts/physics.py` | [Kepler's equation](https://en.wikipedia.org/wiki/Kepler%27s_equation)；[NASA Markley (1995)](https://ntrs.nasa.gov/citations/19950023107) | **已修复**（明确 $r(\theta)$ 解析但 $\mathbf{r}(t)$ 需迭代解超越方程） |
| SR-02 | Euler 法用步初旧值更新与漂移机制未点明（Medium） | `6.2_euler.md`、`en/6.2_euler.md`、`scripts/physics.py` | [Euler method](https://en.wikipedia.org/wiki/Euler_method) | **已修复**（明确步初旧值显式更新及与半隐式欧拉的区别） |
| SR-03 | 将 Velocity Verlet 标题/目标写成“使得能量守恒”（High） | `6.3_verlet.md`、`en/6.3_verlet.md` | [Verlet integration](https://en.wikipedia.org/wiki/Verlet_integration)；Hairer *et al.* (2006) | **已修复**（明确辛性、二阶精度与有界振荡，非严格恒定） |
| SR-04 | 绝对化声称“三体没有解析解”（Medium） | `6.4_two_body.md`、`en/6.4_two_body.md` | [Three-body problem](https://en.wikipedia.org/wiki/Three-body_problem)；[Scholarpedia](http://www.scholarpedia.org/article/Three_body_problem) | **已修复**（区分无通用闭式解与等边三角形等特殊解析解） |
| SR-05 | 1 mm³ 水 1 ms 玩具算力估算错为 $10^3$ 年（High） | `6.6_ensembles.md`、`en/6.6_ensembles.md`、`scripts/verify_physics.py` | [NIST CODATA $N_A$](https://physics.nist.gov/cgi-bin/cuu/Value?na) | **已修复**（$3.35\times 10^{19}$ 分子、$5\times 10^{11}\text{–}2\times 10^{12}$ 步、约 $1.06\times 10^{16}$ 年） |
| SR-06 | 将含键/角/二面角+LJ/库仑描述混同于金属 EAM/MEAM（High） | `6.5_force_field.md`、`en/6.5_force_field.md` | [Daw & Baskes (1984)](https://doi.org/10.1103/PhysRevB.29.6443)；[LAMMPS EAM](https://docs.lammps.org/pair_eam.html)；[OpenMM Forces](https://docs.openmm.org/latest/userguide/theory/02_standard_forces.html) | **已修复**（区分分子力场家族与多体嵌入金属势） |
| SR-07 | 声称 PBC“避免边界效应”（未区分有限尺寸效应）（Medium） | `6.6_ensembles.md`、`en/6.6_ensembles.md` | [GROMACS PBC](https://manual.gromacs.org/current/reference-manual/algorithms/periodic-boundary-conditions.html) | **已修复**（明确消除自由外表面，不消除有限尺寸效应与镜像关联） |
| SR-08 | 温度公式未计自由度 $f$ 与质心平动扣除（High） | `6.6_ensembles.md`、`en/6.6_ensembles.md` | [GROMACS MD](https://manual.gromacs.org/2024.6/reference-manual/algorithms/molecular-dynamics.html)；[Harvey *et al.* (1998)](https://doi.org/10.1002/(SICI)1096-987X(199805)19:7<726::AID-JCC4>3.0.CO;2-S) | **已修复**（使用 $T_{\rm inst}=2K/(fk_B)$、$f=3N-3$ 及 2D 动画 $2N$ 提示） |
| SR-09 | 维里压力公式符号约定未明（Medium） | `6.6_ensembles.md`、`en/6.6_ensembles.md` | [GROMACS Pressure](https://manual.gromacs.org/2024.6/reference-manual/algorithms/molecular-dynamics.html) | **已修复**（明确 $\mathbf{r}_{ij}=\mathbf{r}_i-\mathbf{r}_j$ 与 $\mathbf{F}_{ij}$ 方向约定） |
| SR-10 | 将弛豫时间 $\tau_T,\tau_P$ 错解为“缩放/调体积频率”（High） | `6.6_ensembles.md`、`en/6.6_ensembles.md` | [Berendsen *et al.* (1984)](https://doi.org/10.1063/1.448118)；[GROMACS T-coupling](https://manual.gromacs.org/2024.6/reference-manual/algorithms/molecular-dynamics.html) | **已修复**（明确 $\tau_T$ 为弛豫时间尺度，非调用步间隔） |
| SR-11 | 未区分 Berendsen 与正则/NPT 涨落采样性质（High） | `6.6_ensembles.md`、`en/6.6_ensembles.md` | [GROMACS MD](https://manual.gromacs.org/2024.6/reference-manual/algorithms/molecular-dynamics.html)；[Bussi *et al.* (2007)](https://doi.org/10.1063/1.2408420) | **已修复**（说明 Berendsen 不复现涨落，其它采样方法亦各有适用前提） |
| SR-12 | 能量最小化未明确“无物理时间”（Medium） | `6.7_minimization.md`、`en/6.7_minimization.md`、`scripts/physics.py` | [OpenMM Minimization](https://docs.openmm.org/latest/userguide/theory/05_other_features.html) | **已修复**（明确迭代步与 $\alpha$ 非物理时间，区分局域与全局极小） |

---

## 二、双语对照与数值脚本核验

1. **双语公式与数值一致性**：`6.1`–`6.7` 中英文全部公式、常数（$\mu, a, e, m, T=87.969\text{ d}$、质子引力/电力比 $8.1\times 10^{-37}$、1 mm³ 水分子数 $3.35\times 10^{19}$ 与 $1.06\times 10^{16}$ 年、LJ 极小值 $2^{1/6}\sigma\approx 1.12246\sigma$）及算例表格完全一致。
2. **脚本实测验证**：`python3 lesson06/scripts/verify_physics.py` **14/14 项检查通过**；`physics.py` 复算 5 周期轨道结果与 `6.2`、`6.3` 表格完全吻合（Euler 1 d：`185.49 d / 0.635`；Euler 0.25 d：`106.19 d / 0.433`；Verlet 1 d：`88.2318 d / 0.00140`；Verlet 0.25 d：`87.9854 d / 0.0000868`）。
3. **外链与术语一致性**：`6.1`–`6.7` 中英文外链（含 `6.3` 统一俄勒冈链接）及“库仑”译名已全部核对一致。

---

## 三、`README.md` 与前端 JS 物理引擎（`demos/physics.js`）审核

1. **`lesson06/README.md`**：七节正式入口、参考范围与科学表述修订说明（$10^{16}$ 年、Kepler 参数解、Verlet 近似守恒、$\tau$ 与涨落、最小化无物理时间）**均已通过**。
2. **`tests/verify_physics.cjs`**：运行 `node lesson06/tests/verify_physics.cjs` 全部通过；Euler/Verlet 4 组算例、二面角扭矩（$\tau=-dU/d\phi = \frac{1}{2}nV_n\sin(n\phi-\gamma)$）、2D 维里压力与压控方向符号、$1.06\times 10^{16}$ 年估算与能量最小化均正确。
3. **前端 `demos/physics.js` 与 UI 核验状态（仅以实际落盘代码为准）**：
   - **JS-01 (High)**：2D 自由度一致性（`physics.js` L432–436, L544）——**已修复并验证**：`wallConfined ? (2 * N - 1) : (2 * N - 2)`，并与质心速度扣除逻辑一致。
   - **JS-02 (High)**：PBC 与最小镜像约定（`physics.js` L465, L621）——**已修复并验证**：`Lmin = 2 * sim.rc + 0.2`（`5.2 > 2 * 2.5`），且 `L <= 2*rc` 时立即停机报错。
   - **JS-03 (High)**：力与势能导数一致性（`physics.js` L490–501）——**已修复并验证**：已移除 `clampedR2 = 0.56`，改用精确 $F = -dU/dr$ 并在 `r2 < 0.20` 时停机报 `severe_overlap`。
   - **JS-04 (High)**：`wallConfined` 表述与压力维里项（`physics.js` L512, L546–552；`md_workbenches.js` L567, L804）——**已修复并验证**：UI 明确标注“X 周期 + Y 限制壁面（非自由表面）”，且 `wallConfined` 下 `sim.P = null`（不显示虚假体相压力）。
   - **JS-05 (Medium)**：6.7 一维 MD 正负能量分离/束缚对照（`physics.js` L667–706；`verify_physics.cjs`）——**已修复并验证**：`r0=0.90, v0=0` ($E_0>0$) 持续分离，`r0=1.30, v0=0` ($E_0<0$) 束缚振荡，无静默钳位。
   - **JS-06 (High)**：`createThreeBodyPreset` 同力律比较与混沌表述（`physics.js` L293–305；`orbit_workbenches.js` L703, L784–785）——**已修复并验证**：`figure8` 与 `perturbed` 均使用 `softening = 0` 同力律比较，且 UI 明确说明单次演示不构成混沌证明。
   - **JS-07 (Medium)**：`6.4` 无量纲单位与 8 字轨道文献来源（`orbit_workbenches.js` L768, L775, L784；`来源说明.md`）——**已修复并验证**：UI 明确标注无量纲约化单位 `G=1, m₁=1` 与 Chenciner & Montgomery (2000) 来源；`来源说明.md` 已附 Annals 原文及 Montgomery 公开数值初值链接。
   - **JS-08 (Medium)**：`md_workbenches.js` L800 `ensDesc` NVT 标签——**已修复并验证**：已改为“目标 T / 弱耦合示意（非正则采样）” / “Target T / Berendsen schematic (not canonical)”。
4. **双端与浏览器自动化核验结果（终审实测）**：
   - `node lesson06/tests/verify_physics.cjs`：**全部通过**（含 Kepler 方程、Euler/Verlet 4 组算例、两体/三体、力场导数、$1.06\times 10^{16}$ 年估算与 6.7 正/负能量一维 MD）。
   - `python3 lesson06/scripts/verify_physics.py`：**14/14 项检查全部通过**。
   - `verification/browser.json`（`tests/verify_browser.cjs`）：**10 组检查全部通过**（7 个工作台、中英各 129 块、258 处公式 0 错误、HTTP 403 / `file://` 离线回退及 390px 移动端均无横向溢出与控制台报错）。
   - **唯一遗留非阻塞微调**：已通过 `herdr` 向 `agy-lesson06` 发送 `orbit_workbenches.js` L784 中文“拉格朗日点”改称“拉格朗日等边三角形构型”的建议（待前端确认）。

---

## 四、新增章节（6.8–6.12）迁移前科学审核与风险清单

> 说明：以下针对 `lesson06/README.md` 新增 §2.4–2.8（规划为 `6.8`–`6.12`）以及旧 `openmm/`、`mechanics/` 迁移材料的初审意见；旧目录将在迁移后删除，正式讲义不得依赖旧目录路径。

### 4.1 通用新增内容审查（6.8–6.11）

| 目标章节 | 审查要点 | 科学问题与风险 | 可实施修订建议 |
| --- | --- | --- | --- |
| **6.8 运行模拟**（原 §2.4） | 轨迹输出频率 | 原问“轨迹文件为什么不能每一步都存？”易误导为技术/物理上“不能” | 明确**并非不能**，而是**存储空间、磁盘 I/O 吞吐与时间相关性采样权衡**：飞秒级相邻步高度相关、冗余极大；输出间隔应匹配目标物理量的特征时间尺度（如振动谱需 fs 级，扩散/RDF/构象用 ps 级）。 |
| **6.9 两组分 LJ 分相 + nglview**（原 §2.5） | `mixture.py` 与温度自由度 | 1) `mixture.py` 用 `LangevinMiddleIntegrator`，每粒子受独立随机/阻尼力，总动量不守恒，温度公式用 $3N$ 是正确的（可与 6.6 NVE/Berendsen 扣除质心后的 $3N-3$ 对照）；<br>2) `unlike_fraction` 下降不唯一对应宏观双层分相 | 保留 `cross`（1.0 / 0.6 / 0.2）与混合熵 $F=U-TS$ 解释；明确 50 ps 仅演示早期聚集趋势，小团簇与宏观分层都会降低异类近邻比例，需结合 3D 可视化与空间密度分布判断。 |
| **6.10 RDF 分析**（原 §2.6） | 有限 $N$ 归一化、PBC 截断与非均匀体系 | 1) **AA 自对排除**：同种粒子无序对数为 $\frac{1}{2}N_A(N_A-1)$（有序对 $N_A(N_A-1)$），若误用 $N_A^2$，在 $N_A=108$ 时会引入约 $1\%$ 渐近偏差（$g\to 1-1/N_A$）；<br>2) **AB 无重复因子**：异种粒子对数为 $N_A N_B$，遍历 $i\in A, j\in B$ 时无 $1/2$ 因子；<br>3) **PBC 半盒长**：仅在 $r < L/2$（如 $L=2.16\text{ nm}$ 时 $r<1.08\text{ nm}$）内球壳体积 $4\pi r^2\Delta r$ 严格有效；<br>4) **非均匀分相体系**：分相后局部富集使全局 RDF（按全盒平均密度归一化）在中长程偏高 | 在讲义与分析脚本中显式写出有限 $N$ 归一化公式，强制限制 $r < L/2$；明确**非均匀分相体系的整体 RDF 不能单独证明宏观相分离**，须配合沿 $z$（或 $x,y$）的一维数密度分布与可视化共同判别。 |
| **6.11 软件、力场、网站、QQ 群**（原 §2.7） | 外部资源真实性 | 无可靠来源的 QQ 群号、镜像站或第三方群组存在失效与编造风险；`md_resources.json` 已录入 7 个教师推荐群（`verified_join_status: false`） | 已核验 `data/md_resources.json` 含 `qq_status_zh/en`（“教师提供的推荐清单；未验证当前入群状态”）；已通知 `agy-lesson06` 修改 `case_workbenches.js` L860，在展示 7 个群号时同步显示该状态提示，不将其表述为已验证开放入群或官方认证。 |

### 4.2 抗冻小分子案例（6.12，原 `openmm/6.14_antifreeze.md` 迁移）证据分级审查

通过核对 `openmm/references/fig3-2.png`、`fig3-6.png`、`fig3-7.png`、`fig3-9.png`、`fig4-1.png`、`fig4-5.png`、`fig4-6.png` 原图与 `mechanics/6.6_water_model.md`：

1. **有原图直接支持的内容（可直接保留并引导读图）**：
   - `fig3-2.png`：中心冰层 + 两侧氨基酸 + 水层平板示意（标注总凝聚相厚约 16 nm、横向约 2.9 nm、$z$ 轴垂直于冰面）。
   - `fig3-7.png`：Met 与 Met(O)-OH 在 0–100 ns 内平均冰分子数随时间变化及阴影极差带（均自约 384 个冰分子起步，末期均值约 1440 vs 1270 且阴影大面积重叠）。
   - `fig4-5.png`：His（冰面约 40→100 ns 从 2.8 nm 推进至 7.6 nm，估算速率 $\sim 0.08\text{ m/s}$）与 Phe（冰面长期滞留在约 1.7 nm 附近至 100 ns）的单条冰面位置追踪对比。
   - `fig4-6.png`：His 与 Phe 组别吞没时间（柱状图均值约 47 ns vs 70 ns 及散点）与冰面生长速率（约 0.056 vs 0.035 m/s）统计。
2. **仅见于旧草稿文字断言、原图未直接标注的细节（迁移时须降格标注“原论文正文设定/统计，课堂未重算”或删去非必要数值）**：
   - 768 个冰 Ih 种子水分子、每侧约 1,700 水分子、盒子精确尺寸 $2.73\times 2.96\times 48\text{ nm}$、0.2 nm 排斥半径、V-rescale 265 K / Parrinello-Rahman 1 bar、$\bar q_6 = 0.358$、10 次模拟 20 条界面（两端各去 3 条取 14 条）、第四章 0.79 nm 吞没判据、Phe 13/23 与 His 3/28 未吞没计数、Met 50 ns / 亚砜 20 ns 结合时间。
3. **迁移必须严格把关的 5 项科学规范**：
   - **第三章与第四章体系不可混同**：第三章（Met vs Met(O)-OH）与第四章（His vs Phe）采用了不同大小的冰种（`来源说明` 已提示），禁止把第三章的盒尺寸、种子数或控温控压细节直接套用到第四章 His/Phe 图表上。
   - **右删失等待时间（Right-censoring）**：在 100 ns 模拟截止时仍未被冰面吞没的轨迹仅提供等待时间的**下限（$>100\text{ ns}$）**，不能把截止时间当作实测吞没时间，也不能忽略未吞没样本直接把其余样本均值当作无偏平均等待时间。
   - **双界面非独立样本**：同一模拟盒内的上下两个冰水界面共享同一热浴、压库与水库，属于**配对关联记录**，不能当成 20 个完全独立的统计学重复样本。
   - **$\bar q_6$ 阈值非普适常数**：固液界面序参量阈值（如 0.358）依赖水模型、温度、近邻截断/几何定义与晶面，迁移时不得表述为普适常数。
   - **水模型熔点不可混用**：265 K 的过冷度（约低于 272.2 K 熔点 7.2 K）仅针对 **TIP4P/Ice**（Abascal *et al.*, 2005）；换用 TIP3P（$T_m \approx 146\text{ K}$）或 SPC/E（$T_m \approx 215\text{ K}$）等任意水力场时，265 K 不再对应相同过冷物理状态。

---

### 4.3 英文正式稿（`en/6.8`–`en/6.12`）与真实 OpenMM 脚本核验

- **科学性结论**：`en/6.8_running_md.md`–`en/6.12_ice_growth.md`、`scripts/mixture.py` 及 `scripts/analyze_mixture.py` **未发现科学性错误**，可直接作为中文完整翻译蓝本：
  - `6.8`：明确每步保存可行但需权衡 12 TB 存储/I/O 与强时间相关性；PDB+DCD 不含速度与积分器状态，不能替代断点续算。
  - `6.9`：`mixture.py` 采用 `LangevinMiddleIntegrator`（$3N$ 自由度、不守恒质心动量），文内 `46.6% -> 49.5% / 19.0%` 与后段均温 `300.9 K / 305.8 K` 已与 `data/demixing/*/analysis.json` 核对完全一致。
  - `6.10`：`analyze_mixture.py` 严格执行 $P_{AA}=\frac{1}{2}N_A(N_A-1)$、$P_{AB}=N_AN_B$、$r \le L/2=1.08\text{ nm}$ 与有限 $N$ 全盒归一化，讲义明确非均匀分相体系整体 RDF 不单独证明宏观相分离。
  - `6.11`：7 个 QQ 群号与 `data/md_resources.json` 一致，且明示“教师提供、未验证当前入群状态”。
  - `6.12`：严格区分第 3/4 章、强调 $\bar q_6$ 与水模型熔点非普适、双界面非独立、未吞没事件按右删失处理，不从图像反推轨迹。
- **待补全链接提醒（非科学错误）**：
  1. `en/6.12_ice_growth.md` L9 链接 `[asset manifest](../references/ice/provenance.json)`，当前 `references/ice/` 尚无 `provenance.json`；
  2. `en/6.9_lj_demixing.md` L19 链接 `[environment guide](environment.md)`，当前 `en/environment.md` 尚未创建；另 `6.9_lj_demixing.ipynb` 与 `scripts/verify_mixture.py` 待后续落盘后复核。

### 4.4 中文 6.8–6.12、Notebook、`verify_mixture.py` 与前端 `case_workbenches.js` 终审

- **中英文双语一致性（`6.8`–`6.12`）**：`python3 lesson06/scripts/verify_content.py` 通过（12 节中英公式、外链、小节数及本地链接全部匹配，含 `references/ice/provenance.json` 与 `环境配置.md` / `en/environment.md`）；人工复核中文 `6.8`–`6.12` 保留了全部科学限定与条件。
- **Notebook（`6.9_lj_demixing.ipynb`）与环境文档**：代码逻辑与科学表述均严谨——用 `mdtraj` 读取真实 `system.pdb` + `traj.dcd` 并显式赋时间轴 `times_ps`，调用 `analyze_mixture.rdf`（有限 $N$ 全盒归一化、$r\le L/2$、54 bins、21 帧窗口），明确声明静态预览不可播放 NGLView 且 AB 缩放非油水力场。`requirements-md.txt` 已固定 `nglview==3.1.4` 与 `setuptools>=70,<81`（当前实测 `80.10.2`，因 3.1.4 依赖 `pkg_resources`）；`nglview 4.0.1` 经真实 JupyterLab 实测存在 labextension（3.1.5）与 Python 端（4.0）版本注册不匹配问题（对应上游 issue #1172），已作为**发现并规避的问题**记录。采用 `nglview 3.1.4` 的真实 JupyterLab 交互实测已全部闭环通过（[notebook_browser.json](notebook_browser.json)：`live_jupyter_widget=true`、`canvas_count=1`、显式 `Frame` 滑块 `0→100` 粒子图像确认变化、`page_errors=[]`，实测截图 [nglview_frame100.png](nglview_frame100.png)）。
- **数据与脚本核验**：`verification/mixture.json` 显示均匀随机参考 RDF 最大绝对误差 `0.01345`（< 0.035），两组 `mix_1_300K_42` / `mix_0.2_300K_42` 的 SHA-256 及 PDB/DCD/npy/JSON 互操作全部通过；`verify_physics.py`（14/14）与 `node tests/verify_physics.cjs`（含 `6.8` `12.01 GB / 12.00 TB` 十进制算例及 `6.9/6.10` 数据校验）全部通过。
- **前端 `demos/case_workbenches.js`（6.8–6.12）**：
  - `6.8`–`6.10`：采用十进制单位（`12.01 GB / 12.00 TB`）与真实 `data/demixing/` 数据展示轨迹与 `AA/AB/BB` RDF，明确标注 `finite-N global-density` 与半盒长 `L/2` 截断；
  - `6.11`（L866–876）：已修复，展示 7 个教师推荐 QQ 群时同步显示 `qq_status_zh/en` 及“（非官方认证）”；
  - `6.12`（**已复核修正通过**）：`ICE_FIGURES`（L980–1105）已删除“10 次模拟含 20 个界面”“多条独立模拟”“沿 x,y 周期、沿 z 保留真空层”与“穿过实线即吞没”等未经原图证实的硬性断言，改为“需核对原始方法”的条件式表述，与第 4.2 节证据分级完全一致。
- **审核范围边界**：本报告结论基于代码、讲义、脚本实测与静态文件核对；不把 Notebook 静态 widget JSON 输出当作浏览器实时渲染验证。

---

## 五、新增第 13 节（`6.13_learning_with_agents.md`）审核

- **审核范围**：`en/6.13_learning_with_agents.md`、`6.13_learning_with_agents.md`、`lesson06/README.md`、`en/README.md`（保留前 12 节既有审核结论不变，不重审未改内容）。
- **科学性与双语等义性**：**通过，无须修改**。
  - 先用通俗语言定义 **Agent**，再给出具体操作步骤，符合零编程背景入门规范；
  - 对 **MD**、**NVT**（明确瞬时温度仍会涨落）、**RDF** 的定位准确，未混同软件与概念；
  - 核心数理核对示例准确：2 个 A 粒子只有 1 个无序 AA 对而非 4 个（对应有限 $N$ 自对排除）、$5\text{ fs}\times 10{,}000 = 50\text{ ps}$、力为势能负梯度、随机模拟跨平台不保证坐标逐位一致、不让 Agent 伪造缺失来源或美化结果。
  - `python3 lesson06/scripts/verify_content.py` **13 节双语检查全部通过**，中文 `6.13_learning_with_agents.md` 与 `README.md` / `en/README.md` 逐段核对完全等义。
- **前端 6.13 学习路径页与新版截图复核（通过）**：
  - [case_workbenches.js](../demos/case_workbenches.js) `mount613` 已落盘，四步路径（找样例 → 解缩写 → 抓数学与核心思想 → Agent 辅助复现与核验）与本课示例（`6.1`–`6.3`、辛积分 Verlet 近似守恒、最近镜像与 $L/2$ 截断、采样窗口与独立重复）表述准确，无科学错误；
  - 实测截图 [reader-6.1-grouped.png](../tests/screenshots/reader-6.1-grouped.png) 与 [demo-6.8-desktop.png](../tests/screenshots/demo-6.8-desktop.png) 确认：阅读器引言句与公式/参数解释已合并同块，6.8 柱状图与时间轴左侧标签完整无裁切，顶部导航已包含 `6.13 Agent 学习法`。
- **最终前端浏览器实测（`verification/browser.json`）**：**16 组检查全部通过**（13 个工作台 `6.1`–`6.13`、中英文各 13 章、ZH 103 块 / EN 120 块、290 次 KaTeX 渲染 0 错误、8 张冰生长图片加载、0 个孤立引导页、390px 移动端零横向溢出、6.8 画布左标签裁切与 6.13 四步路径均通过，`page_errors=0`）。

---

## 六、扩展至 14 节（新增 `en/6.13_properties.md` 与顺延扩充 `en/6.14_learning_with_agents.md`）审核

- **审核范围**：`en/6.13_properties.md`、`en/6.14_learning_with_agents.md`（保留前 13 节既有审核结论）。
- **科学性与表达审核**：**均通过，无须修改**，可直接作为中文完整翻译蓝本：
  - **`en/6.13_properties.md`**：
    - **MSD 与解缠限制**：准确给出 $\mathrm{MSD}(\tau)$ 与长时扩散 $\mathrm{MSD}(\tau)\simeq 2dD\tau$（3D 取 6、2D 取 4），清楚解释折回坐标跳跃（$0.95L \to 0.05L$）与 `NoJump` 假设，明确声明本课 `6.9` 轨迹为每 0.5 ps 保存的折回坐标且无镜像计数，**不从本课数据计算和给出扩散系数 $D$**；
    - **RDF、RMSD/RMSF/$R_g$ 与其他性质**：明确有限 $N$ 自对排除、跨程序归一化差异、RMSD 刚体对齐与平动 MSD 的区别、不能把 216 个无键 LJ 粒子的整个盒子当成单个分子/聚合物来解释 $R_g$（若定义团簇则另按团簇计算 $R_g$）、通用 LJ 球不支持物理氢键/VACF，以及 Steinhardt $q_l$ 无普适晶序阈值；
    - **跨库单位与盒子表示**：准确提示 MDAnalysis 默认 Å/ps（$1\text{ nm}=10\text{ Å}$）与本课 nm 差异，以及 MDAnalysis 6 参数盒子格式与 `freud` 不可直接混用。
  - **`en/6.14_learning_with_agents.md`**：
    - 先宏观流程（原始数据 → 预处理 → 核心计算 → 输出 → 物理解释与核对）再深入数学与最小手算例，覆盖 RDF / MSD / 光谱 / 颗粒图像四类数据处理路径；
    - 四个教师推荐频道（3Blue1Brown、Solara570、Veritasium真理元素、SteveMould）均明确标注“教师提供、不下载/重分发视频”，且要求无字幕/文本时不得让 Agent 编造视频内容。
- **中文正式稿与新数据 JSON 核验（全部通过）**：
  - `python3 lesson06/scripts/verify_content.py` **14 节双语检查全部通过**（`6.1`–`6.14` 公式、外链、小节数与本地链接完全匹配）；
  - 中文 `6.13_properties.md`、`6.14_learning_with_agents.md` 与英文版逐段核对完全等义；
  - `data/property_analysis_resources.json`（14 项性质 + MDAnalysis/freud）与 `data/learning_channels.json`（4 个教师推荐频道）的科学限定、可用性说明与来源标注均与讲义一致。
  - 前端阅读器按完整 `###` 小节分页与 `6.13`/`6.14` 界面更新由前端测试覆盖。


## 提交前工程复测：完整小节阅读与分析资源

主 agent 对冻结后的前端执行 `tests/verify_browser.cjs`，全部通过：14 个工作台入口、中英文各 78 个与 Markdown 二/三级标题一一对应的完整小节、308 次 KaTeX 渲染无错误、8 张讲义图片正常加载、无“说明/公式”拆分页后缀、HTTP 403 与 file:// 讲义回退正常，390px 窄屏无横向溢出。性质页读取唯一 JSON 数据源（14 项性质、5 个分类、2 个工具），资源失败时清空卡片并显示错误与重试，不回退到另一套硬编码科学描述。学习页包含宏观到细节的四步路径与教师推荐的 4 个频道。

`serve.py` 使用 `Cache-Control: no-store`，已重启本地 8006 服务并验证响应头。文档/数据校验、Python 14 项物理检查、JS 数值检查和 PDB/DCD/NumPy/JSON 轨迹一致性检查通过。Notebook 代码未在本轮修改；已有 8 个单元、4 张 SVG 与真实 NGLView 帧 0→100 的浏览器验证记录继续适用。详见 [浏览器记录](browser.json)、[双语记录](content.json)、[轨迹记录](mixture.json)与 [Notebook 交互记录](notebook_browser.json)。
