/* Router, bilingual chrome, reference data loader, and workbench lifecycle manager for Lesson 06. */
(function () {
  'use strict';

  const LESSONS = [
    {
      id: '6.1',
      zh: { nav: '6.1 水星模型', title: '6.1 水星模型与万有引力', desc: '太阳固定质点近似，近日点初始位置与速度，实时观察 r、v、F 矢量与能量。' },
      en: { nav: '6.1 Mercury', title: '6.1 Mercury Model & Gravity', desc: 'Fixed-Sun point-mass model from perihelion with live r, v, F vectors and energies.' },
    },
    {
      id: '6.2',
      zh: { nav: '6.2 显式欧拉', title: '6.2 显式欧拉法与能量漂移', desc: '对比开普勒方程参考轨道与显式欧拉外扩轨迹、相对能量误差及 87.969 日实测周期。' },
      en: { nav: '6.2 Euler', title: '6.2 Explicit Euler & Energy Drift', desc: 'Compare Explicit Euler against Kepler reference orbit, relative energy error, and 87.969 d period.' },
    },
    {
      id: '6.3',
      zh: { nav: '6.3 Verlet', title: '6.3 Velocity Verlet 与能量近似守恒', desc: '可调步长对比 Kepler 参考轨道与同步长 Euler，观察能量有界微幅振荡与 87.969 日周期。' },
      en: { nav: '6.3 Verlet', title: '6.3 Velocity Verlet Integrator', desc: 'Adjustable step size vs Kepler reference & Euler overlay; bounded approximate energy conservation.' },
    },
    {
      id: '6.4',
      zh: { nav: '6.4 两体/三体', title: '6.4 质心两体运动（附：三体数值动画）', desc: '调节质量比 m₂/m₁ 观察双星绕质心轨迹与总能量，附三体数值动画。' },
      en: { nav: '6.4 Two-Body', title: '6.4 Two-Body COM Motion (+ 3-Body Appendix)', desc: 'Adjustable mass ratio around center of mass with total energy, plus 3-body numerical appendix.' },
    },
    {
      id: '6.5',
      zh: { nav: '6.5 分子力场', title: '6.5 分子力场：势能、力与分子内相互作用', desc: '交互探索 LJ / Coulomb 势能与力 F = −dU/dr，以及键、键角、二面角势能面。' },
      en: { nav: '6.5 Force Field', title: '6.5 Force Fields: Potentials & Forces', desc: 'Interactive LJ & Coulomb U(r)/F(r) plus adjustable Bond, Angle, and Dihedral potentials.' },
    },
    {
      id: '6.6',
      zh: { nav: '6.6 PBC/系综', title: '6.6 周期性边界、控温控压与系综', desc: '真实 2D LJ 盒子穿出进入与 3×3 周期镜像、速度控温与 NVE/NVT/NPT(示意) 对比。' },
      en: { nav: '6.6 Ensembles', title: '6.6 PBC, Thermostats, Barostats & Ensembles', desc: 'Live 2D LJ box with 3×3 periodic images, velocity/τ_T temperature control, and NVE/NVT/NPT(schematic).' },
    },
    {
      id: '6.7',
      zh: { nav: '6.7 能量最小化', title: '6.7 建模、初始重叠与能量最小化', desc: '观察原子近距重叠引发的巨大斥力与爆炸风险，逐步降低势能 U 并与单粒子固定 MD 对照。' },
      en: { nav: '6.7 Minimization', title: '6.7 Clashes & LJ Energy Minimization', desc: 'Inspect severe overlap forces vs step-capped downhill minimization (no physical time) and 1-fixed MD.' },
    },
    {
      id: '6.8',
      zh: { nav: '6.8 运行模拟', title: '6.8 运行模拟：步长、帧数与保存成本', desc: '计算时间步长 dt、总步数、模拟时长、保存间隔与坐标存储下界，权衡时间分辨率与每步保存的成本。' },
      en: { nav: '6.8 Running MD', title: '6.8 Running MD: Steps, Frames & Storage', desc: 'Calculate dt, steps, duration, save stride, and coordinate-only storage bounds to weigh saving every step.' },
    },
    {
      id: '6.9',
      zh: { nav: '6.9 二元 LJ 轨迹', title: '6.9 真实 OpenMM 二元 LJ 模拟轨迹回放', desc: '回放本地真实 OpenMM 计算的三维 A/B 粒子轨迹，观察不同 cross 参数下的异类近邻变化。' },
      en: { nav: '6.9 LJ Demixing', title: '6.9 Real OpenMM Binary LJ Trajectory', desc: 'Play back real locally computed 3D OpenMM trajectories of A/B LJ spheres across cross parameters.' },
    },
    {
      id: '6.10',
      zh: { nav: '6.10 RDF 分析', title: '6.10 RDF 径向分布函数与稳定性曲线', desc: '查看真实计算得到的 AA/AB/BB RDF（含 g=1 归一化与半盒长 L/2）、温度能量与采样窗口。' },
      en: { nav: '6.10 RDF Analysis', title: '6.10 RDF & Stability Curves', desc: 'Inspect real AA/AB/BB RDFs (g=1, L/2 cutoff), temperature/energy curves, and sampling windows.' },
    },
    {
      id: '6.11',
      zh: { nav: '6.11 资源索引', title: '6.11 常用 MD 软件、力场与学习资源', desc: '汇总常用分子动力学引擎、经典力场、官方文档与社区交流入口（不附加伪模拟）。' },
      en: { nav: '6.11 Resources', title: '6.11 MD Software, Force Fields & Resources', desc: 'Curated directory of MD engines, force fields, official docs, and community links.' },
    },
    {
      id: '6.12',
      zh: { nav: '6.12 抑冰案例', title: '6.12 小分子抑制冰晶生长案例读图', desc: '浏览迁移至 references/ice/ 的实验与模拟原图，结合简短读图提示分析界面停滞与结合机制。' },
      en: { nav: '6.12 Ice Growth', title: '6.12 Ice Growth Inhibition Figure Viewer', desc: 'Inspect migrated original micrographs and simulation figures in references/ice/ with reading prompts.' },
    },
    {
      id: '6.13',
      zh: { nav: '6.13 常见性质', title: '6.13 常见模拟性质速查（RDF / MSD / MDAnalysis / freud）', desc: '按结构、动力学与界面分类速查常见 MD 性质、回答问题、所需数据、易错点与工具文档。' },
      en: { nav: '6.13 Properties', title: '6.13 Common MD Properties (RDF / MSD / MDAnalysis / freud)', desc: 'Quick-reference selector for MD properties, questions answered, required data, pitfalls, and docs.' },
    },
    {
      id: '6.14',
      zh: { nav: '6.14 Agent 学习法', title: '6.14 在 Agent 时代如何学习一项新技术', desc: '先宏观整体再深入公式与代码四步路径，附教师推荐 B 站学习频道入口。' },
      en: { nav: '6.14 Learning Path', title: '6.14 Learning a New Technology with Agents', desc: 'Macro-to-detail four-step pathway for analysis methods plus instructor-recommended Bilibili channels.' },
    },
  ];

  const WORKBENCHES = Object.assign(
    {},
    window.Lesson06OrbitWorkbenches || {},
    window.Lesson06MDWorkbenches || {},
    window.Lesson06CaseWorkbenches || {}
  );

  const $ = id => document.getElementById(id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };

  let lang = 'zh';
  let activeLesson = null;
  let cleanupFn = null;
  let refData = null;

  async function loadOptionalReferenceData() {
    if (location.protocol === 'file:') return null;
    try {
      const res = await fetch('../data/orbit_reference.json', { cache: 'no-store' });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  function renderChrome() {
    const zh = lang !== 'en';
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    const currentMeta = LESSONS.find(l => l.id === activeLesson);
    $('page-title').textContent = currentMeta
      ? currentMeta[lang].title
      : (zh ? '物理建模与分子动力学工作台' : 'Physical Modeling & MD Workbenches');
    document.title = $('page-title').textContent + (zh ? ' · 第六课' : ' · Lesson 06');

    const nav = $('lesson-nav');
    nav.replaceChildren();
    for (const item of LESSONS) {
      const a = document.createElement('a');
      a.href = `?lesson=${item.id}&lang=${lang}`;
      a.dataset.lessonLink = item.id;
      a.textContent = item[lang].nav;
      if (item.id === activeLesson) a.classList.add('active');
      a.onclick = e => {
        e.preventDefault();
        navigate(item.id, lang, true);
      };
      nav.append(a);
    }

    const readerA = document.createElement('a');
    readerA.className = 'reader-link';
    readerA.href = `../reader/?doc=${activeLesson || '6.1'}&lang=${lang}`;
    readerA.textContent = zh ? '阅读讲义 ↗' : 'Reader ↗';
    nav.append(readerA);

    const langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.id = 'lang-switch';
    langBtn.className = 'lang-switch';
    langBtn.textContent = zh ? 'EN' : '中文';
    langBtn.onclick = () => navigate(activeLesson, zh ? 'en' : 'zh', true);
    nav.append(langBtn);

    // Home cards
    $('home-heading').textContent = zh ? '按课程章节打开对应交互工作台' : 'Choose a Section Workbench';
    $('home-subtitle').textContent = zh
      ? '每节提供独立物理计算工作台，实时计算轨道、势能面、周期性边界与能量最小化。'
      : 'Each section provides a dedicated real-time physics workbench for orbits, force fields, PBC, and minimization.';
    const cardsEl = $('lesson-cards');
    cardsEl.replaceChildren();
    for (const item of LESSONS) {
      const card = document.createElement('a');
      card.className = 'lesson-card';
      card.href = `?lesson=${item.id}&lang=${lang}`;
      card.dataset.lessonLink = item.id;
      card.innerHTML = `<span class="card-tag">${item.id}</span><strong>${item[lang].title}</strong><span>${item[lang].desc}</span>`;
      card.onclick = e => {
        e.preventDefault();
        navigate(item.id, lang, true);
      };
      cardsEl.append(card);
    }
  }

  function mountCurrent() {
    if (typeof cleanupFn === 'function') {
      cleanupFn();
      cleanupFn = null;
    }
    const homeEl = $('lesson-home');
    const wbEl = $('workbench-root');
    wbEl.replaceChildren();

    if (!activeLesson || !WORKBENCHES[activeLesson]) {
      document.body.dataset.lesson = 'home';
      homeEl.classList.remove('hidden');
      wbEl.classList.add('hidden');
      return;
    }

    document.body.dataset.lesson = activeLesson;
    homeEl.classList.add('hidden');
    wbEl.classList.remove('hidden');
    cleanupFn = WORKBENCHES[activeLesson](wbEl, lang, refData) || null;
  }

  function navigate(lessonId, nextLang, pushHistory) {
    activeLesson = LESSONS.some(l => l.id === lessonId) ? lessonId : null;
    lang = nextLang === 'en' ? 'en' : 'zh';
    store.set('lesson06-lang', lang);

    if (pushHistory) {
      const url = new URL(location.href);
      if (activeLesson) url.searchParams.set('lesson', activeLesson);
      else url.searchParams.delete('lesson');
      url.searchParams.set('lang', lang);
      history.pushState(null, '', url);
    }

    renderChrome();
    mountCurrent();
  }

  function syncFromUrl() {
    const params = new URLSearchParams(location.search);
    const l = params.get('lesson');
    const qLang = params.get('lang') || store.get('lesson06-lang') || 'zh';
    navigate(l, qLang, false);
  }

  window.addEventListener('popstate', syncFromUrl);

  (async () => {
    refData = await loadOptionalReferenceData();
    syncFromUrl();
  })();
})();
