'use strict';

const $ = id => document.getElementById(id);

const LESSONS = {
  home: '科研绘图工作台',
  '4.5': '4.5 Nature 图片解析与组件',
  '4.6': '4.6 Matplotlib 复原与调试',
  '4.7': '4.7 分子结构与 NMR 谱图标注',
  '4.8': '4.8 图型、Colorbar 与 Seaborn 图库',
  '4.9': '4.9 连接 Origin 绘图',
};

let currentLesson = 'home';
let glassyData = null;
let teachingData = null;
let nmrCases = null;

// 4.5 Nature Figure state
const figureSource = new Image();
const figImg = document.createElement('canvas');
const FIGURE_PANEL = {x: 0, y: 640, width: 710, height: 525};
let figReady = false;
let figZoom = 1;
let figViewX = 0;
let figViewY = 0;
let activePart = 'Figure';
let figPointer = null;

const PARTS = {
  "Figure": {
    "label": "画布 / Figure",
    "boxes": [
      [
        0.0,
        0.0,
        1.0,
        1.0
      ]
    ],
    "desc": "重绘时容纳这一张图的整张画布。这里展示原论文 Fig. 1b 的裁切视图，完整 Fig. 1 另有其他面板。",
    "code": "fig, ax = plt.subplots(figsize=(6.4, 4.4))"
  },
  "Axes": {
    "label": "主绘图区 / Axes",
    "boxes": [
      [
        0.13943661971830987,
        0.07428571428571429,
        0.704225352112676,
        0.7695238095238095
      ]
    ],
    "desc": "包含曲线、X/Y 坐标轴和其他组件的区域。Axes 不是一根坐标轴。",
    "code": "ax.plot(x, y)\nax.set_xlim(0, 7)\nax.set_ylim(0, 80)"
  },
  "XAxis": {
    "label": "X 轴 / X-axis",
    "boxes": [
      [
        0.1352112676056338,
        0.8152380952380952,
        0.7112676056338029,
        0.03428571428571429
      ]
    ],
    "desc": "水平方向的应变尺度；Axis 是刻度与标签的管理对象。",
    "code": "ax.set_xlim(0, 7)\nax.set_xscale('linear')"
  },
  "YAxis": {
    "label": "Y 轴 / Y-axis",
    "boxes": [
      [
        0.1323943661971831,
        0.07047619047619047,
        0.022535211267605635,
        0.7771428571428571
      ]
    ],
    "desc": "竖直方向的应力尺度。修改显示范围不会修改数据。",
    "code": "ax.set_ylim(0, 80)\nax.set_yscale('linear')"
  },
  "XTicks": {
    "label": "X 刻度线 / X ticks",
    "boxes": [
      [
        0.1323943661971831,
        0.820952380952381,
        0.7169014084507043,
        0.02857142857142857
      ]
    ],
    "desc": "坐标轴上的短线，表示取值位置。",
    "code": "ax.set_xticks(range(0, 8))\nax.tick_params(axis='x', direction='in', length=4)"
  },
  "YTicks": {
    "label": "Y 刻度线 / Y ticks",
    "boxes": [
      [
        0.1352112676056338,
        0.07047619047619047,
        0.022535211267605635,
        0.7771428571428571
      ]
    ],
    "desc": "这里主刻度对应 0、20、40、60、80 MPa。",
    "code": "ax.set_yticks([0, 20, 40, 60, 80])\nax.tick_params(axis='y', direction='in', length=4)"
  },
  "XTickLabels": {
    "label": "X 刻度数字 / X tick labels",
    "boxes": [
      [
        0.11971830985915492,
        0.8590476190476191,
        0.7394366197183099,
        0.05523809523809524
      ]
    ],
    "desc": "短线旁的 0–7 数字，不是整根轴的名称。",
    "code": "ax.tick_params(axis='x', labelsize=10)"
  },
  "YTickLabels": {
    "label": "Y 刻度数字 / Y tick labels",
    "boxes": [
      [
        0.08028169014084507,
        0.05142857142857143,
        0.05211267605633803,
        0.8057142857142857
      ]
    ],
    "desc": "短线旁的应力数值；不要把刻度数字和单位混在一起。",
    "code": "ax.tick_params(axis='y', labelsize=10)"
  },
  "XLabel": {
    "label": "X 轴标与单位 / X-axis label",
    "boxes": [
      [
        0.252112676056338,
        0.92,
        0.4323943661971831,
        0.06666666666666667
      ]
    ],
    "desc": "Strain 是物理量名称，mm/mm 是单位表达。",
    "code": "ax.set_xlabel('Strain (mm/mm)')"
  },
  "YLabel": {
    "label": "Y 轴标与单位 / Y-axis label",
    "boxes": [
      [
        0.0028169014084507044,
        0.3142857142857143,
        0.04929577464788732,
        0.2914285714285714
      ]
    ],
    "desc": "Stress 是应力，MPa 是单位，竖排文字标明这根轴的含义。",
    "code": "ax.set_ylabel('Stress (MPa)')"
  },
  "Series": {
    "label": "数据曲线 / Data series",
    "boxes": [
      [
        0.39436619718309857,
        0.6190476190476191,
        0.2563380281690141,
        0.12571428571428572
      ],
      [
        0.6408450704225352,
        0.7295238095238096,
        0.18309859154929578,
        0.06666666666666667
      ]
    ],
    "desc": "不同颜色表示不同浓度。高亮框举例标出主图中的曲线片段；保留测量顺序。",
    "code": "ax.plot(x, y, color='#0072B2', linewidth=1.5,\n        linestyle='-', label='PAA-PP 5.5 M')"
  },
  "Legend": {
    "label": "图例 / Legend",
    "boxes": [
      [
        0.676056338028169,
        0.09142857142857143,
        0.30422535211267604,
        0.20952380952380953
      ]
    ],
    "desc": "把曲线的颜色与组别联系起来；先在 plot 中设置 label。",
    "code": "ax.legend(loc='upper right', frameon=False)"
  },
  "Inset": {
    "label": "局部插图 / Inset Axes",
    "boxes": [
      [
        0.2028169014084507,
        0.017142857142857144,
        0.4704225352112676,
        0.540952380952381
      ]
    ],
    "desc": "小图是另一个 Axes，读取相同数据，只将 X 显示范围缩小到 0–0.3。",
    "code": "inset = ax.inset_axes([0.23, 0.55, 0.50, 0.45])\ninset.plot(x, y)\ninset.set_xlim(0, 0.3)\ninset.set_ylim(0, 80)"
  },
  "Spines": {
    "label": "轴边框 / Spines",
    "boxes": [
      [
        0.13802816901408452,
        0.0761904761904762,
        0.005633802816901409,
        0.7657142857142857
      ],
      [
        0.13943661971830987,
        0.8342857142857143,
        0.704225352112676,
        0.009523809523809525
      ]
    ],
    "desc": "边框线是绘图区边缘；它与负责刻度、数字的 Axis 不是同一个对象。",
    "code": "ax.spines[['top', 'right']].set_visible(False)\nax.spines['bottom'].set_linewidth(1)\nax.spines['left'].set_linewidth(1)"
  },
  "PanelLabel": {
    "label": "子图编号 / Panel label",
    "boxes": [
      [
        0.0,
        0.01904761904761905,
        0.04225352112676056,
        0.08
      ]
    ],
    "desc": "这里的 b 是原论文子图编号，不是数据轴标题。",
    "code": "ax.text(-0.18, 1.02, 'b', transform=ax.transAxes,\n        fontweight='bold', fontsize=14)"
  }
};

function readLessonFromURL() {
  const param = new URLSearchParams(location.search).get('lesson');
  return LESSONS[param] ? param : 'home';
}

function applyLesson(lesson, push = false) {
  currentLesson = LESSONS[lesson] ? lesson : 'home';
  document.body.dataset.lesson = currentLesson;
  document.title = LESSONS[currentLesson];
  $('page-title').textContent = LESSONS[currentLesson];

  document.querySelectorAll('.lesson-nav a[data-lesson-link]').forEach(a => {
    a.classList.toggle('active', a.dataset.lessonLink === currentLesson);
  });

  if (push) {
    const url = new URL(location.href);
    if (currentLesson === 'home') url.searchParams.delete('lesson');
    else url.searchParams.set('lesson', currentLesson);
    history.pushState(null, '', url);
  }

  if (currentLesson === '4.5') drawFig();
  if (currentLesson === '4.6') drawChart();
  if (currentLesson === '4.7') showNmr();
  if (currentLesson === '4.8') drawColorbarDemo();
}

document.querySelectorAll('[data-lesson-link]').forEach(a => {
  a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    applyLesson(a.dataset.lessonLink, true);
  });
});

window.addEventListener('popstate', () => applyLesson(readLessonFromURL(), false));

// ---------------- 4.5 Nature Figure Inspection ----------------
function initParts() {
  const box = $('parts-list');
  Object.entries(PARTS).forEach(([key, info]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secondary';
    btn.textContent = info.label;
    btn.dataset.part = key;
    btn.onclick = () => {
      activePart = key;
      box.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      $('part-explain').textContent = `${info.label}：${info.desc}`;
      $('part-code').textContent = info.code;
      drawFig();
    };
    box.appendChild(btn);
  });
  const firstBtn = box.querySelector('button');
  if (firstBtn) firstBtn.click();
}

function clampFigView() {
  if (!figReady) return;
  const visW = figImg.width / figZoom;
  const visH = figImg.height / figZoom;
  figViewX = Math.max(0, Math.min(figImg.width - visW, figViewX));
  figViewY = Math.max(0, Math.min(figImg.height - visH, figViewY));
}

function zoomFig(factor, cx, cy) {
  if (!figReady) return;
  const canvas = $('fig-canvas');
  const tx = cx ?? canvas.width / 2;
  const ty = cy ?? canvas.height / 2;
  const oldScale = (canvas.width / figImg.width) * figZoom;
  const sx = figViewX + tx / oldScale;
  const sy = figViewY + ty / oldScale;

  figZoom = Math.max(1, Math.min(6, figZoom * factor));
  const newScale = (canvas.width / figImg.width) * figZoom;
  figViewX = sx - tx / newScale;
  figViewY = sy - ty / newScale;
  clampFigView();
  drawFig();
}

function drawFig() {
  if (!figReady) return;
  const canvas = $('fig-canvas');
  const ctx = canvas.getContext('2d');
  const scale = (canvas.width / figImg.width) * figZoom;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-figViewX * scale, -figViewY * scale);
  ctx.scale(scale, scale);
  ctx.drawImage(figImg, 0, 0);

  const part = PARTS[activePart];
  if (part && activePart !== 'Figure') {
    ctx.beginPath();
    ctx.rect(0, 0, figImg.width, figImg.height);
    for (const [nx, ny, nw, nh] of part.boxes) {
      ctx.rect(nx * figImg.width, ny * figImg.height, nw * figImg.width, nh * figImg.height);
    }
    ctx.fillStyle = 'rgba(14, 28, 32, 0.56)';
    ctx.fill('evenodd');
  }
  ctx.restore();

  $('fig-zoom-level').textContent = `${figZoom.toFixed(1)}×`;
  canvas.classList.toggle('zoomed', figZoom > 1);
}

$('fig-zoom-in').onclick = () => zoomFig(1.4);
$('fig-zoom-out').onclick = () => zoomFig(1 / 1.4);
$('fig-zoom-reset').onclick = () => {
  figZoom = 1;
  figViewX = 0;
  figViewY = 0;
  drawFig();
};

$('fig-canvas').addEventListener('wheel', e => {
  if (!figReady) return;
  e.preventDefault();
  const rect = e.currentTarget.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
  const cy = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
  zoomFig(e.deltaY < 0 ? 1.3 : 1 / 1.3, cx, cy);
}, { passive: false });

$('fig-canvas').addEventListener('pointerdown', e => {
  if (!figReady || e.button !== 0 || figZoom <= 1) return;
  e.currentTarget.setPointerCapture(e.pointerId);
  figPointer = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
  e.currentTarget.classList.add('panning');
});

$('fig-canvas').addEventListener('pointermove', e => {
  if (!figPointer || figPointer.id !== e.pointerId) return;
  const canvas = e.currentTarget;
  const rect = canvas.getBoundingClientRect();
  const scale = (canvas.width / figImg.width) * figZoom;
  const dx = ((e.clientX - figPointer.lastX) / rect.width) * canvas.width;
  const dy = ((e.clientY - figPointer.lastY) / rect.height) * canvas.height;
  figViewX -= dx / scale;
  figViewY -= dy / scale;
  clampFigView();
  drawFig();
  figPointer.lastX = e.clientX;
  figPointer.lastY = e.clientY;
});

function endFigPan(e) {
  if (!figPointer || figPointer.id !== e.pointerId) return;
  figPointer = null;
  e.currentTarget.classList.remove('panning');
}

$('fig-canvas').addEventListener('pointerup', endFigPan);
$('fig-canvas').addEventListener('pointercancel', endFigPan);

figureSource.onload = () => {
  const r = FIGURE_PANEL;
  figImg.width = r.width; figImg.height = r.height;
  figImg.getContext('2d').drawImage(figureSource, r.x, r.y, r.width, r.height, 0, 0, r.width, r.height);
  figReady = true;
  const canvas = $('fig-canvas');
  canvas.width = 900;
  canvas.height = Math.round((900 * figImg.height) / figImg.width);
  drawFig();
};
figureSource.src = '../references/glassy-fig1.png';

// ---------------- 4.6 Matplotlib Reproduction & Debugging ----------------
function defaultConfigObj() {
  return {
    schema_version: 2,
    source: 'data/glassy.json',
    kind: 'publisher_source_data',
    source_sha256: glassyData ? glassyData.sha256 : '',
    figure: { width_in: 7.1, height_in: 5.25, dpi: 150, facecolor: '#ffffff' },
    axes: { left: 0.140845, bottom: 0.158095, width: 0.701408, height: 0.765714, facecolor: '#ffffff' },
    xlim: [0.0, 7.0],
    ylim: [0.0, 80.0],
    ticks: {
      x: { step: 1.0, direction: 'in', length_pt: 4.0, width_pt: 1.0, labelsize_pt: 10.0, color: '#111111', pad_pt: 4.0 },
      y: { step: 20.0, direction: 'in', length_pt: 4.0, width_pt: 1.0, labelsize_pt: 10.0, color: '#111111', pad_pt: 4.0 },
    },
    labels: {
      font_family: 'DejaVu Sans',
      x: { text: 'Strain', unit: 'mm mm$^{-1}$', show_unit: true, fontsize_pt: 11.0, color: '#111111', pad_pt: 6.0 },
      y: { text: 'Stress', unit: 'MPa', show_unit: true, fontsize_pt: 11.0, color: '#111111', pad_pt: 6.0 },
    },
    curves: [
      { concentration_M: 5.0, label: 'PAA-PP-5.0 M', color: '#009E73', linewidth: 1.6, linestyle: '-', visible: true },
      { concentration_M: 5.5, label: 'PAA-PP-5.5 M', color: '#0072B2', linewidth: 1.6, linestyle: '-', visible: true },
      { concentration_M: 6.0, label: 'PAA-PP-6.0 M', color: '#56B4E9', linewidth: 1.6, linestyle: '-', visible: true },
      { concentration_M: 6.5, label: 'PAA-PP-6.5 M', color: '#D55E00', linewidth: 1.6, linestyle: '-', visible: true },
    ],
    legend: { show: true, x: 0.98, y: 0.97, fontsize_pt: 9.5, frameon: false, handlelength: 1.6, handletextpad: 0.8, borderaxespad: 0.5, labelspacing: 0.5 },
    inset: {
      show: true,
      bounds: [0.2289, 0.5398, 0.502, 0.5],
      xlim: [0.0, 0.3],
      ylim: [0.0, 80.0],
      xticks: [0.0, 0.1, 0.2, 0.3],
      yticks: [0.0, 20.0, 40.0, 60.0, 80.0],
      linewidth: 1.2,
      tick_labelsize_pt: 8.0,
      show_labels: true,
      xlabel: 'Strain (mm mm$^{-1}$)',
      ylabel: 'Stress (MPa)',
      label_fontsize_pt: 8.5,
    },
    spines: { top: false, right: false, left: true, bottom: true, linewidth: 1.0, color: '#111111' },
    panel_label: { show: true, text: 'b', x: -0.14, y: 1.03, fontsize_pt: 14.0, weight: 'bold', color: '#111111' },
  };
}

let reproductionDefaults = null;
let configState = defaultConfigObj();

function getByPath(obj, path) {
  return path.split('.').reduce((acc, k) => acc[isNaN(k) ? k : Number(k)], obj);
}

function setByPath(obj, path, value) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    cur = cur[isNaN(keys[i]) ? keys[i] : Number(keys[i])];
  }
  const last = keys[keys.length - 1];
  cur[isNaN(last) ? last : Number(last)] = value;
}

const SCHEMA_GROUPS = [
  {
    title: '画布与 Axes 布局 / Figure & Axes',
    fields: [
      { path: 'figure.width_in', label: '画布宽 / width_in', type: 'number', min: 2, max: 20, step: 0.1 },
      { path: 'figure.height_in', label: '画布高 / height_in', type: 'number', min: 2, max: 20, step: 0.05 },
      { path: 'figure.dpi', label: '分辨率 / dpi', type: 'number', min: 72, max: 600, step: 10 },
      { path: 'figure.facecolor', label: '画布背景 / figure.facecolor', type: 'color' },
      { path: 'axes.left', label: 'Axes 左 / left', type: 'number', min: 0.02, max: 0.5, step: 0.01 },
      { path: 'axes.bottom', label: 'Axes 底 / bottom', type: 'number', min: 0.02, max: 0.5, step: 0.01 },
      { path: 'axes.width', label: 'Axes 宽 / width', type: 'number', min: 0.2, max: 0.95, step: 0.01 },
      { path: 'axes.height', label: 'Axes 高 / height', type: 'number', min: 0.2, max: 0.95, step: 0.01 },
      { path: 'axes.facecolor', label: '绘图区背景 / axes.facecolor', type: 'color' },
    ],
  },
  {
    title: '坐标轴范围 / X & Y Limits',
    fields: [
      { path: 'xlim.0', label: 'X 下限 / xlim[0]', type: 'number', min: -5, max: 10, step: 0.5 },
      { path: 'xlim.1', label: 'X 上限 / xlim[1]', type: 'number', min: 0.5, max: 20, step: 0.5 },
      { path: 'ylim.0', label: 'Y 下限 / ylim[0]', type: 'number', min: -20, max: 50, step: 1 },
      { path: 'ylim.1', label: 'Y 上限 / ylim[1]', type: 'number', min: 10, max: 200, step: 5 },
    ],
  },
  {
    title: 'X / Y 刻度独立控制 / Ticks',
    fields: [
      { path: 'ticks.x.step', label: 'X 刻度间距 / x.step', type: 'number', min: 0.1, max: 100, step: 0.5 },
      { path: 'ticks.y.step', label: 'Y 刻度间距 / y.step', type: 'number', min: 0.1, max: 100, step: 5 },
      { path: 'ticks.x.direction', label: 'X 刻度方向 / x.direction', type: 'select', options: [['in', '向内 in'], ['out', '向外 out'], ['inout', '双向 inout']] },
      { path: 'ticks.y.direction', label: 'Y 刻度方向 / y.direction', type: 'select', options: [['in', '向内 in'], ['out', '向外 out'], ['inout', '双向 inout']] },
      { path: 'ticks.x.length_pt', label: 'X 刻度长 / x.length_pt', type: 'number', min: 0, max: 14, step: 0.5 },
      { path: 'ticks.y.length_pt', label: 'Y 刻度长 / y.length_pt', type: 'number', min: 0, max: 14, step: 0.5 },
      { path: 'ticks.x.width_pt', label: 'X 刻度宽 / x.width_pt', type: 'number', min: 0.2, max: 5, step: 0.2 },
      { path: 'ticks.y.width_pt', label: 'Y 刻度宽 / y.width_pt', type: 'number', min: 0.2, max: 5, step: 0.2 },
      { path: 'ticks.x.labelsize_pt', label: 'X 刻度字号 / x.labelsize_pt', type: 'number', min: 5, max: 24, step: 0.5 },
      { path: 'ticks.y.labelsize_pt', label: 'Y 刻度字号 / y.labelsize_pt', type: 'number', min: 5, max: 24, step: 0.5 },
      { path: 'ticks.x.pad_pt', label: 'X 刻度间距 / x.pad_pt', type: 'number', min: 0, max: 20, step: 0.5 },
      { path: 'ticks.y.pad_pt', label: 'Y 刻度间距 / y.pad_pt', type: 'number', min: 0, max: 20, step: 0.5 },
      { path: 'ticks.x.color', label: 'X 刻度颜色 / x.color', type: 'color' },
      { path: 'ticks.y.color', label: 'Y 刻度颜色 / y.color', type: 'color' },
    ],
  },
  {
    title: 'X / Y 轴标与字体 / Labels',
    fields: [
      { path: 'labels.font_family', label: '字体 / font_family', type: 'select', options: [['Nimbus Sans', 'Nimbus Sans'], ['DejaVu Sans', 'DejaVu Sans'], ['Arial', 'Arial'], ['sans-serif', 'sans-serif']] },
      { path: 'labels.x.text', label: 'X 轴文字 / x.text', type: 'text' },
      { path: 'labels.y.text', label: 'Y 轴文字 / y.text', type: 'text' },
      { path: 'labels.x.unit', label: 'X 单位 / x.unit', type: 'text' },
      { path: 'labels.y.unit', label: 'Y 单位 / y.unit', type: 'text' },
      { path: 'labels.x.show_unit', label: '显示 X 单位 / x.show_unit', type: 'checkbox' },
      { path: 'labels.y.show_unit', label: '显示 Y 单位 / y.show_unit', type: 'checkbox' },
      { path: 'labels.x.fontsize_pt', label: 'X 轴标字号 / x.fontsize_pt', type: 'number', min: 6, max: 28, step: 0.5 },
      { path: 'labels.y.fontsize_pt', label: 'Y 轴标字号 / y.fontsize_pt', type: 'number', min: 6, max: 28, step: 0.5 },
      { path: 'labels.x.pad_pt', label: 'X 轴标间距 / x.pad_pt', type: 'number', min: 0, max: 30, step: 1 },
      { path: 'labels.y.pad_pt', label: 'Y 轴标间距 / y.pad_pt', type: 'number', min: 0, max: 30, step: 1 },
      { path: 'labels.x.color', label: 'X 轴标颜色 / x.color', type: 'color' },
      { path: 'labels.y.color', label: 'Y 轴标颜色 / y.color', type: 'color' },
    ],
  },
  {
    title: '四条曲线独立控制 / Curves',
    fields: [0, 1, 2, 3].flatMap(i => [
      { path: `curves.${i}.visible`, label: `显示 ${5 + i * 0.5} M / visible`, type: 'checkbox' },
      { path: `curves.${i}.label`, label: `图例名 ${5 + i * 0.5} M / label`, type: 'text' },
      { path: `curves.${i}.color`, label: `颜色 ${5 + i * 0.5} M / color`, type: 'color' },
      { path: `curves.${i}.linewidth`, label: `线宽 ${5 + i * 0.5} M / linewidth`, type: 'number', min: 0.2, max: 10, step: 0.2 },
      { path: `curves.${i}.linestyle`, label: `线型 ${5 + i * 0.5} M / linestyle`, type: 'select', options: [['-', '实线 -'], ['--', '虚线 --'], [':', '点线 :'], ['-.', '点划线 -.']] },
    ]),
  },
  {
    title: '图例与插图 / Legend & Inset',
    fields: [
      { path: 'legend.show', label: '显示图例 / legend.show', type: 'checkbox' },
      { path: 'legend.frameon', label: '图例边框 / legend.frameon', type: 'checkbox' },
      { path: 'legend.x', label: '图例 X / legend.x', type: 'number', min: 0, max: 1.2, step: 0.02 },
      { path: 'legend.y', label: '图例 Y / legend.y', type: 'number', min: 0, max: 1.2, step: 0.02 },
      { path: 'legend.fontsize_pt', label: '图例字号 / legend.fontsize_pt', type: 'number', min: 6, max: 24, step: 0.5 },
      { path: 'legend.handlelength', label: '图例线长 / handlelength', type: 'number', min: 0.4, max: 5, step: 0.1 },
      { path: 'legend.handletextpad', label: '图例线距 / handletextpad', type: 'number', min: 0.1, max: 3, step: 0.1 },
      { path: 'legend.borderaxespad', label: '图例边距 / borderaxespad', type: 'number', min: 0, max: 3, step: 0.1 },
      { path: 'legend.labelspacing', label: '图例行距 / labelspacing', type: 'number', min: 0, max: 2, step: 0.1 },
      { path: 'inset.show', label: '显示插图 / inset.show', type: 'checkbox' },
      { path: 'inset.show_labels', label: '插图轴标 / inset.show_labels', type: 'checkbox' },
      { path: 'inset.bounds.0', label: '插图左 / bounds[0]', type: 'number', min: 0, max: 0.9, step: 0.02 },
      { path: 'inset.bounds.1', label: '插图底 / bounds[1]', type: 'number', min: 0, max: 0.9, step: 0.02 },
      { path: 'inset.bounds.2', label: '插图宽 / bounds[2]', type: 'number', min: 0.1, max: 0.9, step: 0.02 },
      { path: 'inset.bounds.3', label: '插图高 / bounds[3]', type: 'number', min: 0.1, max: 0.9, step: 0.02 },
      { path: 'inset.xlim.0', label: '插图 X 下限 / inset.xlim[0]', type: 'number', min: 0, max: 1, step: 0.05 },
      { path: 'inset.xlim.1', label: '插图 X 上限 / inset.xlim[1]', type: 'number', min: 0.1, max: 2, step: 0.05 },
      { path: 'inset.ylim.0', label: '插图 Y 下限 / inset.ylim[0]', type: 'number', min: -10, max: 50, step: 5 },
      { path: 'inset.ylim.1', label: '插图 Y 上限 / inset.ylim[1]', type: 'number', min: 10, max: 120, step: 5 },
      { path: 'inset.xticks', label: '插图 X 刻度 / inset.xticks', type: 'numlist' },
      { path: 'inset.yticks', label: '插图 Y 刻度 / inset.yticks', type: 'numlist' },
      { path: 'inset.linewidth', label: '插图线宽 / inset.linewidth', type: 'number', min: 0.2, max: 8, step: 0.2 },
      { path: 'inset.tick_labelsize_pt', label: '插图刻度字号 / tick_labelsize_pt', type: 'number', min: 5, max: 20, step: 0.5 },
      { path: 'inset.xlabel', label: '插图 X 轴标 / inset.xlabel', type: 'text' },
      { path: 'inset.ylabel', label: '插图 Y 轴标 / inset.ylabel', type: 'text' },
      { path: 'inset.label_fontsize_pt', label: '插图轴标字号 / label_fontsize_pt', type: 'number', min: 5, max: 20, step: 0.5 },
    ],
  },
  {
    title: '轴边框与子图编号 / Spines & Panel Label',
    fields: [
      { path: 'spines.top', label: '上边框 / spines.top', type: 'checkbox' },
      { path: 'spines.right', label: '右边框 / spines.right', type: 'checkbox' },
      { path: 'spines.left', label: '左边框 / spines.left', type: 'checkbox' },
      { path: 'spines.bottom', label: '下边框 / spines.bottom', type: 'checkbox' },
      { path: 'spines.linewidth', label: '边框线宽 / spines.linewidth', type: 'number', min: 0.2, max: 5, step: 0.2 },
      { path: 'spines.color', label: '边框颜色 / spines.color', type: 'color' },
      { path: 'panel_label.show', label: '显示编号 / panel_label.show', type: 'checkbox' },
      { path: 'panel_label.text', label: '编号文字 / panel_label.text', type: 'text' },
      { path: 'panel_label.x', label: '编号 X / panel_label.x', type: 'number', min: -0.5, max: 1.2, step: 0.02 },
      { path: 'panel_label.y', label: '编号 Y / panel_label.y', type: 'number', min: -0.2, max: 1.3, step: 0.02 },
      { path: 'panel_label.fontsize_pt', label: '编号字号 / panel_label.fontsize_pt', type: 'number', min: 6, max: 30, step: 1 },
      { path: 'panel_label.weight', label: '编号字重 / panel_label.weight', type: 'select', options: [['bold', '粗体 bold'], ['normal', '常规 normal']] },
      { path: 'panel_label.color', label: '编号颜色 / panel_label.color', type: 'color' },
    ],
  },
];

function isValidFieldValue(field, val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return false;
  if (field.min !== undefined && val < field.min) return false;
  if (field.max !== undefined && val > field.max) return false;
  const path = field.path;
  if (path === 'inset.bounds.2' || path === 'inset.bounds.3') return val > 0;
  if (path === 'xlim.0') return val < configState.xlim[1];
  if (path === 'xlim.1') return val > configState.xlim[0];
  if (path === 'ylim.0') return val < configState.ylim[1];
  if (path === 'ylim.1') return val > configState.ylim[0];
  if (path === 'inset.xlim.0') return val < configState.inset.xlim[1];
  if (path === 'inset.xlim.1') return val > configState.inset.xlim[0];
  if (path === 'inset.ylim.0') return val < configState.inset.ylim[1];
  if (path === 'inset.ylim.1') return val > configState.inset.ylim[0];
  return true;
}

function buildConfigForm() {
  const container = $('config-groups');
  if (!container) return;
  container.replaceChildren();
  SCHEMA_GROUPS.forEach((group, gi) => {
    const details = document.createElement('details');
    details.className = 'config-group';
    if (gi === 0) details.open = false;
    const summary = document.createElement('summary');
    summary.textContent = group.title;
    const grid = document.createElement('div');
    grid.className = 'control-grid';

    group.fields.forEach(f => {
      const label = document.createElement('label');
      let input;
      if (f.type === 'select') {
        input = document.createElement('select');
        f.options.forEach(([v, t]) => input.add(new Option(t, v)));
      } else {
        input = document.createElement('input');
        input.type = f.type === 'numlist' ? 'text' : f.type;
        if (f.min !== undefined) input.min = String(f.min);
        if (f.max !== undefined) input.max = String(f.max);
        if (f.step !== undefined) input.step = String(f.step);
      }
      input.dataset.configPath = f.path;
      const handler = () => {
        if (f.type === 'checkbox') {
          setByPath(configState, f.path, input.checked);
          drawChart();
          return;
        }
        if (f.type === 'number') {
          const raw = input.value.trim();
          if (raw === '' || raw === '-' || raw === '.' || raw === '-.') {
            input.classList.add('input-invalid');
            return;
          }
          const val = Number(raw);
          if (!isValidFieldValue(f, val)) {
            input.classList.add('input-invalid');
            return;
          }
          input.classList.remove('input-invalid');
          setByPath(configState, f.path, val);
          drawChart();
          return;
        }
        if (f.type === 'numlist') {
          const rawStr = input.value.trim();
          const rawTokens = rawStr === '' ? [] : input.value.split(',').map(s => s.trim());
          const hasBadToken = rawTokens.some(s => s === '' || s === '-' || s === '.' || s === '-.' || !Number.isFinite(Number(s)));
          const nums = hasBadToken ? [] : rawTokens.map(Number);
          const validList = nums.length >= 1 && nums.length <= 30;
          input.classList.toggle('input-invalid', !validList);
          if (!validList) return;
          setByPath(configState, f.path, nums);
          drawChart();
          return;
        }
        setByPath(configState, f.path, input.value);
        drawChart();
      };
      input.addEventListener(f.type === 'checkbox' || f.type === 'select' ? 'change' : 'input', handler);
      if (f.type === 'number' || f.type === 'numlist') {
        const restoreIfInvalid = () => {
          if (input.classList.contains('input-invalid')) {
            const cur = getByPath(configState, f.path);
            input.value = Array.isArray(cur) ? cur.join(', ') : String(cur);
            input.classList.remove('input-invalid');
          }
        };
        input.addEventListener('blur', restoreIfInvalid);
        input.addEventListener('keydown', e => {
          if (e.key === 'Enter') {
            handler();
            restoreIfInvalid();
          }
        });
      }

      if (f.type === 'checkbox') {
        label.className = 'check';
        label.append(input, f.label);
      } else {
        label.textContent = f.label;
        label.appendChild(input);
      }
      grid.appendChild(label);
    });

    details.append(summary, grid);
    container.appendChild(details);
  });
  syncFormFromConfig();
}

function syncFormFromConfig() {
  document.querySelectorAll('[data-config-path]').forEach(el => {
    const val = getByPath(configState, el.dataset.configPath);
    if (el.type === 'checkbox') el.checked = Boolean(val);
    else if (Array.isArray(val)) el.value = val.join(', ');
    else el.value = String(val);
  });
}

function settings() {
  if (glassyData) configState.source_sha256 = glassyData.sha256;
  return JSON.parse(JSON.stringify(configState));
}

function dashPattern(ls) {
  if (ls === '--') return [8, 4];
  if (ls === ':') return [2, 3];
  if (ls === '-.') return [10, 3, 2, 3];
  return [];
}

function formatUnitText(text, unit, showUnit) {
  const cleanUnit = String(unit || '').replace('$^{-1}$', '⁻¹');
  return showUnit && cleanUnit ? `${text} (${cleanUnit})` : text;
}

function drawChart() {
  if (!glassyData) return;
  const cfg = settings();
  const cv = $('chart');
  cv.width = 900;
  cv.height = Math.round(900 * (cfg.figure.height_in / cfg.figure.width_in));
  const ctx = cv.getContext('2d');
  const pxScale = cv.width / (cfg.figure.width_in * 72);
  const fontFam = cfg.labels.font_family || 'DejaVu Sans';

  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = cfg.figure.facecolor;
  ctx.fillRect(0, 0, cv.width, cv.height);

  const axX = cfg.axes.left * cv.width;
  const axW = cfg.axes.width * cv.width;
  const axH = cfg.axes.height * cv.height;
  const axY = (1 - cfg.axes.bottom - cfg.axes.height) * cv.height;
  const [xMin, xMax] = cfg.xlim;
  const [yMin, yMax] = cfg.ylim;
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;
  if (!(xSpan > 0) || !(ySpan > 0)) return;

  ctx.fillStyle = cfg.axes.facecolor;
  ctx.fillRect(axX, axY, axW, axH);

  const X = x => axX + ((x - xMin) / xSpan) * axW;
  const Y = y => axY + axH - ((y - yMin) / ySpan) * axH;

  // Spines
  ctx.strokeStyle = cfg.spines.color;
  ctx.lineWidth = cfg.spines.linewidth * pxScale;
  ctx.beginPath();
  if (cfg.spines.left) { ctx.moveTo(axX, axY); ctx.lineTo(axX, axY + axH); }
  if (cfg.spines.bottom) { ctx.moveTo(axX, axY + axH); ctx.lineTo(axX + axW, axY + axH); }
  if (cfg.spines.top) { ctx.moveTo(axX, axY); ctx.lineTo(axX + axW, axY); }
  if (cfg.spines.right) { ctx.moveTo(axX + axW, axY); ctx.lineTo(axX + axW, axY + axH); }
  ctx.stroke();

  // X Ticks & labels
  const tkx = cfg.ticks.x;
  const tky = cfg.ticks.y;
  const stepX = Math.max(tkx.step || 1, xSpan / 200);
  const stepY = Math.max(tky.step || 1, ySpan / 200);
  const tickLenX = tkx.length_pt * pxScale * (tkx.direction === 'in' ? -1 : 1);
  const tickLenY = tky.length_pt * pxScale * (tky.direction === 'in' ? -1 : 1);
  const tickPxX = Math.round(tkx.labelsize_pt * pxScale);
  const tickPxY = Math.round(tky.labelsize_pt * pxScale);

  ctx.strokeStyle = tkx.color;
  ctx.lineWidth = tkx.width_pt * pxScale;
  ctx.font = `${tickPxX}px "${fontFam}", Arial, sans-serif`;
  ctx.fillStyle = tkx.color;
  ctx.textAlign = 'center';
  for (let x = xMin, iter = 0; x <= xMax + 1e-6 && iter < 250; x += stepX, iter++) {
    const px = X(x);
    ctx.beginPath();
    ctx.moveTo(px, axY + axH);
    ctx.lineTo(px, axY + axH + tickLenX);
    ctx.stroke();
    ctx.fillText(Number(x.toFixed(2)).toString(), px, axY + axH + tickPxX + tkx.pad_pt * pxScale);
  }

  // Y Ticks & labels
  ctx.strokeStyle = tky.color;
  ctx.lineWidth = tky.width_pt * pxScale;
  ctx.font = `${tickPxY}px "${fontFam}", Arial, sans-serif`;
  ctx.fillStyle = tky.color;
  ctx.textAlign = 'right';
  for (let y = yMin, iter = 0; y <= yMax + 1e-6 && iter < 250; y += stepY, iter++) {
    const py = Y(y);
    ctx.beginPath();
    ctx.moveTo(axX, py);
    ctx.lineTo(axX - tickLenY, py);
    ctx.stroke();
    ctx.fillText(Number(y.toFixed(2)).toString(), axX - tky.pad_pt * pxScale - 2, py + tickPxY * 0.35);
  }

  // Axis labels
  const lblPxX = Math.round(cfg.labels.x.fontsize_pt * pxScale);
  const lblPxY = Math.round(cfg.labels.y.fontsize_pt * pxScale);
  ctx.font = `${lblPxX}px "${fontFam}", Arial, sans-serif`;
  ctx.fillStyle = cfg.labels.x.color;
  ctx.textAlign = 'center';
  ctx.fillText(
    formatUnitText(cfg.labels.x.text, cfg.labels.x.unit, cfg.labels.x.show_unit),
    axX + axW / 2,
    axY + axH + tickPxX + tkx.pad_pt * pxScale + lblPxX + cfg.labels.x.pad_pt * pxScale
  );
  ctx.save();
  ctx.font = `${lblPxY}px "${fontFam}", Arial, sans-serif`;
  ctx.fillStyle = cfg.labels.y.color;
  ctx.translate(Math.max(16, axX - tickPxY * 2.2 - cfg.labels.y.pad_pt * pxScale), axY + axH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(formatUnitText(cfg.labels.y.text, cfg.labels.y.unit, cfg.labels.y.show_unit), 0, 0);
  ctx.restore();

  // Curves
  glassyData.curves.forEach((c, i) => {
    const cCfg = cfg.curves[i];
    if (!cCfg.visible) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(axX, axY, axW, axH);
    ctx.clip();
    ctx.strokeStyle = cCfg.color;
    ctx.lineWidth = cCfg.linewidth * pxScale;
    ctx.setLineDash(dashPattern(cCfg.linestyle));
    ctx.beginPath();
    c.points.forEach((p, j) => (j ? ctx.lineTo(X(p.strain), Y(p.stress_MPa)) : ctx.moveTo(X(p.strain), Y(p.stress_MPa))));
    ctx.stroke();
    ctx.restore();
  });

  // Legend (right-aligned at bbox_to_anchor=(x, y), matching Matplotlib loc='upper right')
  if (cfg.legend.show) {
    const visible = cfg.curves.filter(c => c.visible);
    if (visible.length) {
      const legPx = Math.round(cfg.legend.fontsize_pt * pxScale);
      const hLen = (cfg.legend.handlelength ?? 1.6) * 14 * pxScale;
      const hPad = (cfg.legend.handletextpad ?? 0.8) * 10 * pxScale;
      const rowStep = legPx + (cfg.legend.labelspacing ?? 0.5) * 14 * pxScale;
      ctx.font = `${legPx}px "${fontFam}", Arial, sans-serif`;
      const maxTextW = Math.max(...visible.map(c => ctx.measureText(c.label).width));
      const lx = axX + cfg.legend.x * axW;
      const lyStart = axY + (1 - cfg.legend.y) * axH + legPx * 0.85;
      const textX = lx - maxTextW;
      if (cfg.legend.frameon) {
        const boxX = textX - hPad - hLen - 6;
        const boxW = lx - boxX + 6;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.strokeStyle = '#999999';
        ctx.lineWidth = 1;
        ctx.fillRect(boxX, lyStart - legPx, boxW, visible.length * rowStep + 8);
        ctx.strokeRect(boxX, lyStart - legPx, boxW, visible.length * rowStep + 8);
      }
      visible.forEach((cCfg, row) => {
        const ly = lyStart + row * rowStep;
        ctx.strokeStyle = cCfg.color;
        ctx.lineWidth = cCfg.linewidth * pxScale;
        ctx.setLineDash(dashPattern(cCfg.linestyle));
        ctx.beginPath();
        ctx.moveTo(textX - hPad - hLen, ly - legPx * 0.3);
        ctx.lineTo(textX - hPad, ly - legPx * 0.3);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#111111';
        ctx.textAlign = 'left';
        ctx.fillText(cCfg.label, textX, ly);
      });
    }
  }

  // Inset axes (with X/Y ticks and labels matching Matplotlib)
  if (cfg.inset.show && cfg.inset.xlim[1] > cfg.inset.xlim[0] && cfg.inset.ylim[1] > cfg.inset.ylim[0]) {
    const [ibx, iby, ibw, ibh] = cfg.inset.bounds;
    const ix = axX + ibx * axW;
    const iw = ibw * axW;
    const ih = ibh * axH;
    const iy = axY + (1 - iby - ibh) * axH;
    const [ixMin, ixMax] = cfg.inset.xlim;
    const [iyMin, iyMax] = cfg.inset.ylim;
    const IX = x => ix + ((x - ixMin) / (ixMax - ixMin)) * iw;
    const IY = y => iy + ih - ((y - iyMin) / (iyMax - iyMin)) * ih;

    ctx.fillStyle = cfg.axes.facecolor;
    ctx.fillRect(ix, iy, iw, ih);
    ctx.strokeStyle = cfg.spines.color;
    ctx.lineWidth = Math.max(1, cfg.spines.linewidth * 0.8 * pxScale);
    ctx.beginPath();
    if (cfg.spines.left) { ctx.moveTo(ix, iy); ctx.lineTo(ix, iy + ih); }
    if (cfg.spines.bottom) { ctx.moveTo(ix, iy + ih); ctx.lineTo(ix + iw, iy + ih); }
    if (cfg.spines.top) { ctx.moveTo(ix, iy); ctx.lineTo(ix + iw, iy); }
    if (cfg.spines.right) { ctx.moveTo(ix + iw, iy); ctx.lineTo(ix + iw, iy + ih); }
    ctx.stroke();

    glassyData.curves.forEach((c, i) => {
      const cCfg = cfg.curves[i];
      if (!cCfg.visible) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(ix, iy, iw, ih);
      ctx.clip();
      ctx.strokeStyle = cCfg.color;
      ctx.lineWidth = cfg.inset.linewidth * pxScale;
      ctx.setLineDash(dashPattern(cCfg.linestyle));
      ctx.beginPath();
      c.points.forEach((p, j) => (j ? ctx.lineTo(IX(p.strain), IY(p.stress_MPa)) : ctx.moveTo(IX(p.strain), IY(p.stress_MPa))));
      ctx.stroke();
      ctx.restore();
    });

    const insTickPx = Math.round(cfg.inset.tick_labelsize_pt * pxScale);
    const insTickLen = Math.max(2, tkx.length_pt * 0.75 * pxScale) * (tkx.direction === 'in' ? -1 : 1);
    ctx.font = `${insTickPx}px "${fontFam}", Arial, sans-serif`;
    ctx.fillStyle = tkx.color;
    ctx.textAlign = 'center';
    const xTicksIns = Array.isArray(cfg.inset.xticks) && cfg.inset.xticks.length ? cfg.inset.xticks : [ixMin, (ixMin + ixMax) / 2, ixMax];
    xTicksIns.forEach(xv => {
      if (xv < ixMin - 1e-6 || xv > ixMax + 1e-6) return;
      const px = IX(xv);
      ctx.beginPath(); ctx.moveTo(px, iy + ih); ctx.lineTo(px, iy + ih + insTickLen); ctx.stroke();
      ctx.fillText(Number(xv.toFixed(2)).toString(), px, iy + ih + insTickPx + 3);
    });
    ctx.fillStyle = tky.color;
    ctx.textAlign = 'right';
    const yTicksIns = Array.isArray(cfg.inset.yticks) && cfg.inset.yticks.length
      ? cfg.inset.yticks
      : Array.from({ length: 5 }, (_, k) => iyMin + k * ((iyMax - iyMin) / 4));
    yTicksIns.forEach(yv => {
      if (yv < iyMin - 1e-6 || yv > iyMax + 1e-6) return;
      const py = IY(yv);
      ctx.beginPath(); ctx.moveTo(ix, py); ctx.lineTo(ix - insTickLen, py); ctx.stroke();
      ctx.fillText(Number(yv.toFixed(0)).toString(), ix - 4, py + insTickPx * 0.35);
    });

    if (cfg.inset.show_labels) {
      const insLblPx = Math.round(cfg.inset.label_fontsize_pt * pxScale);
      ctx.font = `${insLblPx}px "${fontFam}", Arial, sans-serif`;
      ctx.fillStyle = cfg.labels.x.color;
      ctx.textAlign = 'center';
      ctx.fillText(cfg.inset.xlabel.replace('$^{-1}$', '⁻¹'), ix + iw / 2, iy + ih + insTickPx + insLblPx + 5);
      ctx.save();
      ctx.fillStyle = cfg.labels.y.color;
      ctx.translate(ix - insTickPx * 2.1, iy + ih / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(cfg.inset.ylabel, 0, 0);
      ctx.restore();
    }
  }

  // Panel label
  if (cfg.panel_label.show && cfg.panel_label.text) {
    const plPx = Math.round(cfg.panel_label.fontsize_pt * pxScale);
    ctx.font = `${cfg.panel_label.weight} ${plPx}px "${fontFam}", Arial, sans-serif`;
    ctx.fillStyle = cfg.panel_label.color;
    ctx.textAlign = 'left';
    ctx.fillText(cfg.panel_label.text, axX + cfg.panel_label.x * axW, axY + (1 - cfg.panel_label.y) * axH);
  }

  $('widthValue').value = $('width').value;
}

$('width').addEventListener('input', () => {
  const w = Number($('width').value);
  configState.curves.forEach(c => { c.linewidth = w; });
  syncFormFromConfig();
  drawChart();
});

$('palette').addEventListener('change', () => {
  const gray = $('palette').value === 'gray';
  const styles = ['-', '--', ':', '-.'];
  const baseCurves = defaultConfigObj().curves;
  configState.curves.forEach((c, i) => {
    c.color = gray ? '#333333' : baseCurves[i].color;
    c.linestyle = gray ? styles[i] : '-';
  });
  syncFormFromConfig();
  drawChart();
});

function resetToDefaults() {
  const base = reproductionDefaults ? JSON.parse(JSON.stringify(reproductionDefaults)) : defaultConfigObj();
  configState = base;
  $('width').value = String(base.curves?.[0]?.linewidth ?? 1.6);
  $('palette').value = 'color';
  syncFormFromConfig();
  drawChart();
}

$('reset').onclick = resetToDefaults;

buildConfigForm();

$('download').onclick = () => {
  if (!glassyData) return;
  const a = document.createElement('a');
  const u = URL.createObjectURL(new Blob([JSON.stringify(settings(), null, 2)], { type: 'application/json' }));
  a.href = u;
  a.download = 'plot-request.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
};

// ---------------- 4.7 Molecular Structure & NMR ----------------
function showNmr() {
  if (!nmrCases) return;
  const c = nmrCases[Number($('molecule').value)] || nmrCases[0];
  if (!c) return;
  const isExp = c.kind === 'experimental';
  const badge = $('nmr-kind-badge');
  if (badge) {
    badge.textContent = isExp ? `实测数据 · ${c.frequency_MHz} MHz (${c.solvent || ''})` : `教学模拟谱 · ${c.frequency_MHz} MHz`;
    badge.classList.toggle('synthetic', !isExp);
  }
  const prov = $('nmr-provenance');
  if (prov) {
    if (isExp) {
      prov.innerHTML = '';
      const meta = [
        c.source_author || '实测数据库',
        c.database_id || '',
        `${c.frequency_MHz} MHz`,
        c.solvent ? `溶剂 ${c.solvent}` : '',
        `${c.ppm.length} 点`,
        c.license ? `许可 ${c.license}` : '',
      ].filter(Boolean).join('，');
      prov.append(`实测谱来源：${meta}`);
      if (c.source_url) {
        prov.append(' · ');
        const a = document.createElement('a');
        a.href = c.source_url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = '原始数据源 ↗';
        prov.append(a);
      }
    } else {
      prov.textContent = `教学模拟谱（${c.frequency_MHz} MHz）：由一阶裂分公式生成，仅用于对照理解，非实测仪器数据。`;
    }
  }
  const rawRef = $('nmr-raw-ref');
  if (rawRef) {
    const hasRaw = isExp && Boolean(c.source_spectrum);
    rawRef.hidden = !hasRaw;
    if (hasRaw) {
      if ($('nmr-raw-img')) $('nmr-raw-img').src = `../${c.source_spectrum}`;
      if ($('nmr-raw-link')) $('nmr-raw-link').href = c.source_spectrum_url || `../${c.source_spectrum}`;
    }
  }
  const srcRef = $('nmr-source-ref');
  if (srcRef) {
    const hasQr = isExp && Boolean(c.quality_report);
    srcRef.hidden = !hasQr;
    if (hasQr) {
      if ($('nmr-quality-link')) $('nmr-quality-link').href = `../${c.quality_report}`;
      if ($('nmr-source-img')) $('nmr-source-img').src = `../${c.quality_report}`;
    }
  }
  const csvPath = c.source_csv || (c.id === 'ethyl-acetate-experimental' ? 'data/ethyl-acetate-experimental.csv' : '');
  const csvLink = $('nmrCsv');
  if (csvLink) {
    csvLink.hidden = !isExp || !csvPath;
    if (csvPath) {
      csvLink.href = csvPath.startsWith('../') ? csvPath : `../${csvPath}`;
      csvLink.textContent = `下载实测 ${c.ppm ? c.ppm.length : ''} 点 CSV`;
    }
  }

  const assetPrefix = c.asset_prefix || c.id;
  loadInteractiveNmr(c);
  $('nmr').src = `../assets/${assetPrefix}_nmr.png`;
  $('nmrVector').href = `../assets/${assetPrefix}_nmr.svg`;
  $('nmrVector').download = `${assetPrefix}_nmr.svg`;
  $('mapping').replaceChildren();
  $('groupInfo').textContent = '选择一行、结构归属字母或谱峰检查同名标签映射。';

  const formatShift = g => {
    if (Array.isArray(g.shift_values) && g.shift_values.length) {
      return g.shift_values.map(v => Number(v).toFixed(3)).join(' / ');
    }
    return Math.abs(g.ppm * 100 - Math.round(g.ppm * 100)) > 1e-6 ? g.ppm.toFixed(3) : g.ppm.toFixed(2);
  };

  c.groups.forEach(g => {
    const shiftText = formatShift(g);
    const tr = document.createElement('tr');
    for (const v of [g.label, g.atom_maps.join(', '), shiftText, g.nH, g.multiplicity]) {
      const td = document.createElement('td');
      td.textContent = v;
      tr.append(td);
    }
    tr.tabIndex = 0;
    tr.dataset.label = g.label;
    const select = () => {
      $('mapping').querySelectorAll('tr').forEach(x => x.classList.toggle('active', x === tr));
      const jPart = g.multiplicity === 's' || !g.J_Hz ? '' : `，J=${g.J_Hz} Hz`;
      if (isExp) {
        const reg = g.region_ppm ? ` · 显示选区 ${g.region_ppm[0]}–${g.region_ppm[1]} ppm（非积分结果）` : '';
        const notePart = g.assignment_note ? ` · ${g.assignment_note}` : '';
        const srcName = c.assignment_source || `${c.source_author || '实测数据源'} 原始归属`;
        $('groupInfo').textContent = `标签 ${g.label} → atom-map ${g.atom_maps.join(', ')} → ${shiftText} ppm，${g.nH}H（${g.multiplicity}${jPart}${reg}）${notePart}。归属来源：${srcName}；atom-map 编号由课程对应。`;
      } else {
        $('groupInfo').textContent = `标签 ${g.label} → atom-map ${g.atom_maps.join(', ')} → ${shiftText} ppm，${g.nH}H（${g.multiplicity}${jPart}）。映射来自教学配置，不由自动找峰推断。`;
      }
    };
    const linkedSelect = () => {
      select();
      highlightNmr(g.label);
    };
    tr.onclick = linkedSelect;
    tr.onkeydown = e => {
      if (e.key === 'Enter') linkedSelect();
    };
    $('mapping').append(tr);
  });
}

$('molecule').onchange = showNmr;

// ---------------- 4.8 Colorbar vs Legend & Seaborn Gallery ----------------
function viridisColor(t) {
  const stops = [
    [68, 1, 84],
    [59, 82, 139],
    [33, 145, 140],
    [94, 201, 98],
    [253, 231, 37],
  ];
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const rgb = stops[idx].map((c, k) => Math.round(c + (stops[idx + 1][k] - c) * frac));
  return `rgb(${rgb.join(',')})`;
}

let lastCbRange = { vmin: -4, vmax: 4 };

function drawColorbarDemo() {
  if (!teachingData) return;
  const cv = $('cb-canvas');
  const ctx = cv.getContext('2d');
  const rawMin = $('cb-vmin').value.trim();
  const rawMax = $('cb-vmax').value.trim();
  let vmin = rawMin === '' ? lastCbRange.vmin : Number(rawMin);
  let vmax = rawMax === '' ? lastCbRange.vmax : Number(rawMax);
  if (!Number.isFinite(vmin)) vmin = lastCbRange.vmin;
  if (!Number.isFinite(vmax)) vmax = lastCbRange.vmax;
  if (vmax <= vmin) { vmax = Math.min(6, vmin + 0.1); $('cb-vmax').value = vmax; }
  lastCbRange = { vmin, vmax };
  $('vminValue').value = vmin.toFixed(1);
  $('vmaxValue').value = vmax.toFixed(1);
  const clipNote = $('cb-clip-note');
  if (clipNote) {
    const clipped = vmin > -3.69 || vmax < 3.14;
    clipNote.textContent = clipped
      ? '当前范围已触发饱和截断：超出 [vmin, vmax] 的点被映射为色条两端极值颜色，原始 y 值未改变。'
      : '当前范围完整覆盖散点 y 值（约 -3.7 – 3.1 模拟 a.u.）。';
  }

  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cv.width, cv.height);

  const lx0 = 60, ly0 = 40, lw = 280, lh = 310;
  ctx.strokeStyle = '#173438';
  ctx.lineWidth = 1;
  ctx.strokeRect(lx0, ly0, lw, lh);
  ctx.font = '14px Microsoft YaHei';
  ctx.fillStyle = '#173438';
  ctx.textAlign = 'center';
  ctx.fillText('颜色表示 Y 数值 (a.u.) → Colorbar', lx0 + lw / 2, 24);
  ctx.fillText('X (a.u.)', lx0 + lw / 2, ly0 + lh + 34);

  const sx = teachingData.scatter.x;
  const sy = teachingData.scatter.y;
  const xMin = Math.min(...sx) - 0.1, xMax = Math.max(...sx) + 0.1;
  const yMin = Math.min(...sy) - 0.1, yMax = Math.max(...sy) + 0.1;

  for (let i = 0; i < sx.length; i++) {
    const px = lx0 + ((sx[i] - xMin) / (xMax - xMin)) * lw;
    const py = ly0 + lh - ((sy[i] - yMin) / (yMax - yMin)) * lh;
    const t = (sy[i] - vmin) / (vmax - vmin);
    ctx.fillStyle = viridisColor(t);
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#173438';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const barX = lx0 + lw + 14, barW = 18;
  for (let row = 0; row < lh; row++) {
    ctx.fillStyle = viridisColor(1 - row / lh);
    ctx.fillRect(barX, ly0 + row, barW, 1);
  }
  ctx.strokeRect(barX, ly0, barW, lh);
  ctx.font = '12px Arial';
  ctx.fillStyle = '#173438';
  ctx.textAlign = 'left';
  ctx.fillText(vmax.toFixed(1), barX + barW + 6, ly0 + 10);
  ctx.fillText(((vmin + vmax) / 2).toFixed(1), barX + barW + 6, ly0 + lh / 2 + 4);
  ctx.fillText(vmin.toFixed(1), barX + barW + 6, ly0 + lh);

  const rx0 = 470, ry0 = 40, rw = 290, rh = 310;
  ctx.strokeRect(rx0, ry0, rw, rh);
  ctx.font = '14px Microsoft YaHei';
  ctx.textAlign = 'center';
  ctx.fillText('离散类别 → Legend 图例', rx0 + rw / 2, 24);
  ctx.fillText('样品组别（无大小顺序）', rx0 + rw / 2, ry0 + rh + 34);

  const gEntries = Object.entries(teachingData.groups);
  const gColors = ['#009E73', '#0072B2', '#D55E00'];
  gEntries.forEach(([name, vals], gi) => {
    const cx = rx0 + ((gi + 0.5) / gEntries.length) * rw;
    ctx.fillStyle = gColors[gi % gColors.length];
    vals.forEach((v, vi) => {
      const jitter = ((vi % 5) - 2) * 8;
      const py = ry0 + rh - (v / 45) * rh;
      ctx.beginPath();
      ctx.arc(cx + jitter, py, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#173438';
    ctx.font = '12px Microsoft YaHei';
    ctx.fillText(name, cx, ry0 + rh + 16);
    ctx.fillStyle = gColors[gi % gColors.length];
    ctx.fillRect(rx0 + 14 + gi * 90, ry0 + 10, 12, 12);
    ctx.fillStyle = '#173438';
    ctx.textAlign = 'left';
    ctx.fillText(name, rx0 + 30 + gi * 90, ry0 + 21);
    ctx.textAlign = 'center';
  });
}

['cb-vmin', 'cb-vmax'].forEach(id => $(id).addEventListener('input', drawColorbarDemo));
$('cb-reset').onclick = () => {
  $('cb-vmin').value = '-4';
  $('cb-vmax').value = '4';
  drawColorbarDemo();
};

function renderSeabornGallery(items) {
  const grid = $('seaborn-grid');
  grid.replaceChildren();
  items.forEach(item => {
    const card = document.createElement('article');
    card.className = 'seaborn-card';

    const head = document.createElement('div');
    head.className = 'seaborn-head';
    const title = document.createElement('strong');
    title.textContent = item.title;
    const badge = document.createElement('span');
    badge.className = 'badge-sim';
    badge.textContent = '模拟教学数据';
    head.append(title, badge);

    const img = document.createElement('img');
    img.src = `../${item.image}`;
    img.alt = item.title;

    const desc = document.createElement('p');
    desc.className = 'muted';
    desc.textContent = item.description;

    const pre = document.createElement('pre');
    const code = document.createElement('code');
    code.textContent = item.code;
    pre.appendChild(code);

    card.append(head, img, desc, pre);
    grid.appendChild(card);
  });
}

// ---------------- 4.9 Origin CSV Download ----------------
$('download-origin-csv').onclick = () => {
  if (!glassyData) return;
  const curve = glassyData.curves[0];
  const lines = ['Strain (mm/mm),Stress (MPa)', ...curve.points.map(p => `${p.strain},${p.stress_MPa}`)];
  const a = document.createElement('a');
  const u = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.href = u;
  a.download = 'glassy_5.0M_origin_input.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
};

// ---------------- Init ----------------
initParts();
applyLesson(readLessonFromURL(), false);

function loadExperimentalCases() {
  return fetch('../data/nmr_experimental_cases.json')
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null)
    .then(paths => {
      if (Array.isArray(paths) && paths.length) {
        return Promise.all(
          paths.map(p => {
            const url = p.startsWith('../') || p.startsWith('/') ? p : `../${p}`;
            return fetch(url).then(r => (r.ok ? r.json() : null)).catch(() => null);
          })
        ).then(list => list.filter(Boolean));
      }
      return fetch('../data/nmr_experimental.json')
        .then(r => (r.ok ? [r.json()] : []))
        .then(arr => Promise.all(arr))
        .catch(() => []);
    });
}

Promise.all([
  fetch('../data/glassy.json').then(r => { if (!r.ok) throw Error('glassy.json 加载失败'); return r.json(); }),
  fetch('../data/teaching.json').then(r => { if (!r.ok) throw Error('teaching.json 加载失败'); return r.json(); }),
  fetch('../data/nmr.json').then(r => { if (!r.ok) throw Error('nmr.json 加载失败'); return r.json(); }),
  loadExperimentalCases(),
  fetch('../data/reproduction-defaults.json').then(r => (r.ok ? r.json() : null)).catch(() => null),
]).then(([g, t, n, expList, repDefaults]) => {
  glassyData = g;
  teachingData = t;
  if (repDefaults) {
    reproductionDefaults = repDefaults;
    configState = JSON.parse(JSON.stringify(repDefaults));
    $('width').value = String(configState.curves?.[0]?.linewidth ?? 1.6);
    syncFormFromConfig();
  }
  nmrCases = [...expList, ...n];
  if (expList.length && $('nmr-subtitle')) {
    const first = expList[0];
    $('nmr-subtitle').textContent = `默认展示实测 ¹H NMR 谱（${first.name}，${first.frequency_MHz} MHz ${first.solvent || ''}，${first.ppm.length} 点），并可切换其他实测或教学模拟样例。`;
  }
  nmrCases.forEach((c, i) => {
    const tag = c.kind === 'experimental' ? '【实测】' : '【模拟】';
    $('molecule').add(new Option(`${tag}${c.name}`, i));
  });
  $('provenance').textContent = `作者 Source Data · ${g.curves.map(c => c.points.length).join(' / ')} 点 · 不平滑、不删负值`;
  $('origin-csv-info').textContent = `共 ${g.curves[0].points.length} 行数据点，可直接导入 Origin。`;
  drawChart();
  showNmr();
  drawColorbarDemo();
}).catch(e => {
  $('provenance').textContent = `${e.message}，请通过本地 HTTP 服务打开页面。`;
});

fetch('../data/seaborn_gallery.json')
  .then(r => {
    if (!r.ok) throw Error('seaborn_gallery.json 尚未生成');
    return r.json();
  })
  .then(items => {
    $('seaborn-status').textContent = `共收录 ${items.length} 张随课示例图（均基于模拟教学数据生成）。`;
    renderSeabornGallery(items);
  })
  .catch(() => {
    $('seaborn-status').textContent = 'Seaborn 图库加载失败，请检查本地数据文件并刷新。';
  });
