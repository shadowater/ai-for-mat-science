'use strict';

const $ = id => document.getElementById(id);
const flags = {
  unchecked: '尚未核对',
  ok: '已核对',
  merged: '疑似合并',
  split: '疑似拆分',
  false_positive: '疑似误检',
  uncertain: '需要复核',
};

const PALETTE = {
  1: { name: '标签 1', rgb: [0, 180, 216] },
  2: { name: '标签 2', rgb: [244, 162, 97] },
  3: { name: '标签 3', rgb: [230, 57, 70] },
};

const LESSONS = {
  home: {
    title: '颗粒识别与测量工作台',
    heading: '原图与实例',
    hint: '',
    defaultMode: 'original',
    showInstanceId: false,
  },
  '4.1': {
    title: '4.1 位图与颗粒边界',
    heading: '真实原图与像素网格',
    hint: '滚轮缩放（无插值，高倍率显示像素网格），拖动平移，方向键逐格移动；可用“标记格子”给颗粒边界着色（独立教学标记，不改变原图或模型标签）。',
    defaultMode: 'original',
    showInstanceId: false,
  },
  '4.2': {
    title: '4.2 图像处理与逐像素分割',
    heading: '目标检测 vs 实例分割对照',
    hint: '左右两侧同步缩放与选区；切换“标记格子”可在右侧原图/标签上点击或拖涂演示逐像素打标签（不改原图与模型预测）。',
    defaultMode: 'labels',
    showInstanceId: true,
  },
  '4.3': {
    title: '4.3 Cellpose 与实际分割输出',
    heading: '保存的 Cellpose 分割输出',
    hint: '保存的 Cellpose 4.2.1 / cpsam 预测（背景为 0，不同颜色对应不同正整数实例编号）。点击颗粒突出其完整 Mask，可切换“二值掩膜”或“原图 + 轮廓”。',
    defaultMode: 'labels',
    showInstanceId: true,
  },
  '4.4': {
    title: '4.4 颗粒计数、测量与边缘筛除',
    heading: '原图、轮廓与测量核对',
    hint: '点击实例或表格行联动核对；滚轮可放大查看边界。',
    defaultMode: 'original',
    showInstanceId: true,
  },
};

let currentLesson = 'home';
let data, mask, base, selected = 0, px = 0, py = 0, notes = {}, caseNote = '', valid = true, generation = 0;
let zoom = 1, viewX = 0, viewY = 0, fitScale = 1;
let tool = 'inspect', activeLabel = 1;
let manualMask = null, undoStack = [];
let pointerState = null;

const offscreen = document.createElement('canvas');
const baseCanvas = document.createElement('canvas');
const manualCanvas = document.createElement('canvas');
const sessions = new Map();
const fmt = n => Number(n).toFixed(2);

function readLessonFromURL() {
  const param = new URLSearchParams(location.search).get('lesson');
  return LESSONS[param] ? param : 'home';
}

function applyLesson(lesson, push = false) {
  currentLesson = LESSONS[lesson] ? lesson : 'home';
  const cfg = LESSONS[currentLesson];
  document.body.dataset.lesson = currentLesson;
  document.title = cfg.title;
  $('page-title').textContent = cfg.title;
  $('image-heading').textContent = cfg.heading;
  $('canvas-hint').textContent = cfg.hint;

  document.querySelectorAll('.lesson-nav a[data-lesson-link]').forEach(a => {
    a.classList.toggle('active', a.dataset.lessonLink === currentLesson);
  });

  if (push) {
    const url = new URL(location.href);
    if (currentLesson === 'home') url.searchParams.delete('lesson');
    else url.searchParams.set('lesson', currentLesson);
    history.pushState(null, '', url);
  }

  // 4.1 锁定仅原图；4.2 默认彩色标签（检测框 vs 分割）；4.3 默认彩色标签（原图 vs Cellpose Mask）；4.4 仅观察
  if (currentLesson === '4.1') {
    $('mode').value = 'original';
  } else if (currentLesson === '4.2') {
    $('mode').value = 'labels';
    $('ref-title').textContent = '目标检测示意（外接矩形框）';
    $('ref-subtitle').textContent = '回答：颗粒大概在哪里？（框内含背景）';
    $('seg-title').textContent = '实例分割（逐像素标签）';
    $('seg-subtitle').textContent = '回答：哪些像素属于目标？';
  } else if (currentLesson === '4.3') {
    $('mode').value = 'labels';
    $('ref-title').textContent = '输入原图（ROI）';
    $('ref-subtitle').textContent = '对照颗粒真实边界';
    $('seg-title').textContent = 'Cellpose 保存的实例 Mask';
    $('seg-subtitle').textContent = 'Cellpose 4.2.1 / cpsam · 背景为 0';
    setTool('inspect', false);
  } else if (currentLesson !== 'home') {
    setTool('inspect', false);
  }

  if (currentLesson !== 'home' && !data) {
    load();
  } else if (data) {
    update();
  }
}

function setTool(nextTool, redraw = true) {
  tool = nextTool;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === tool));
  if (redraw && data) renderImage();
}

function settings() {
  const raw = $('scale').value.trim();
  const scale = raw === '' ? null : Number(raw);
  const min = Number($('min-area').value);
  if (
    $('scale').validity.badInput ||
    $('min-area').validity.badInput ||
    !Number.isFinite(min) ||
    min < 0 ||
    (scale !== null && (!Number.isFinite(scale) || scale <= 0))
  ) {
    throw Error('请输入有效的最小面积与正数标定值；不做标定时留空。');
  }
  return {
    scale_um_per_px: scale,
    min_area_px2: min,
    exclude_edge: $('edge').checked,
    scale_source: $('scale-source').value.trim(),
  };
}

function rows() {
  const s = settings();
  return data.particles.map(p => {
    const reasons = [];
    if (s.exclude_edge && p.touches_edge) reasons.push('edge');
    if (p.area_px2 < s.min_area_px2) reasons.push('small');
    return {
      ...p,
      kept: reasons.length === 0,
      excluded_reason: reasons.join(';'),
      area_um2: s.scale_um_per_px === null ? null : p.area_px2 * s.scale_um_per_px ** 2,
      perimeter_um: s.scale_um_per_px === null ? null : p.perimeter_px * s.scale_um_per_px,
      equivalent_diameter_um: s.scale_um_per_px === null ? null : p.equivalent_diameter_px * s.scale_um_per_px,
      ...(notes[p.label] || { flag: 'unchecked', note: '' }),
    };
  });
}

function serializeManualPixels() {
  if (!manualMask || !data) return [];
  const list = [];
  for (let i = 0; i < manualMask.length; i++) {
    if (manualMask[i] > 0) {
      list.push({ x: i % data.width, y: Math.floor(i / data.width), label: manualMask[i] });
    }
  }
  return list;
}

function syncManualCanvas() {
  if (!manualMask || !data) return;
  manualCanvas.width = data.width;
  manualCanvas.height = data.height;
  const ctx = manualCanvas.getContext('2d');
  const imgData = ctx.createImageData(data.width, data.height);
  for (let i = 0; i < manualMask.length; i++) {
    const lbl = manualMask[i];
    if (!lbl) continue;
    const rgb = PALETTE[lbl]?.rgb || [0, 180, 216];
    imgData.data[i * 4] = rgb[0];
    imgData.data[i * 4 + 1] = rgb[1];
    imgData.data[i * 4 + 2] = rgb[2];
    imgData.data[i * 4 + 3] = 128;
  }
  ctx.putImageData(imgData, 0, 0);
  updateEditButtons();
}

function updateEditButtons() {
  const hasAny = manualMask ? manualMask.some(v => v > 0) : false;
  $('undo-paint').disabled = undoStack.length === 0;
  $('clear-paint').disabled = !hasAny;
}

async function load() {
  const gen = ++generation;
  if (data) {
    sessions.set(data.id, {
      notes,
      caseNote,
      scale: $('scale').value,
      source: $('scale-source').value,
      min: $('min-area').value,
      edge: $('edge').checked,
      manualMask: manualMask ? new Uint8Array(manualMask) : null,
      undoStack: [...undoStack],
      zoom,
      viewX,
      viewY,
    });
  }
  $('status').textContent = '加载中…';
  try {
    const cid = $('case').value;
    if (!cid) return;
    const response = await fetch(`../data/${cid}/case.json`);
    if (!response.ok) throw Error('案例读取失败');
    const next = await response.json();
    const img = new Image();
    img.src = `../data/${cid}/${next.image}`;
    await img.decode();
    if (gen !== generation) return;

    data = next;
    mask = new Uint32Array(data.width * data.height);
    let offset = 0;
    for (const [value, count] of data.rle) {
      mask.fill(value, offset, offset + count);
      offset += count;
    }
    if (offset !== mask.length) throw Error('标签长度校验失败');

    const tmp = document.createElement('canvas');
    tmp.width = data.width;
    tmp.height = data.height;
    const ctx = tmp.getContext('2d');
    ctx.drawImage(img, 0, 0);
    base = ctx.getImageData(0, 0, data.width, data.height);

    const displayW = data.width >= 800 ? data.width : Math.ceil(800 / data.width) * data.width;
    const displayH = Math.round((displayW * data.height) / data.width);
    const canvas = $('image');
    canvas.width = displayW;
    canvas.height = displayH;
    const detectCv = $('detect-image');
    detectCv.width = displayW;
    detectCv.height = displayH;
    baseCanvas.width = data.width;
    baseCanvas.height = data.height;
    baseCanvas.getContext('2d').putImageData(base, 0, 0);
    fitScale = displayW / data.width;

    const saved = sessions.get(data.id);
    notes = saved?.notes || {};
    caseNote = saved?.caseNote || '';
    manualMask = saved?.manualMask ? new Uint8Array(saved.manualMask) : new Uint8Array(data.width * data.height);
    undoStack = saved?.undoStack ? [...saved.undoStack] : [];
    zoom = saved?.zoom ?? 1;
    viewX = saved?.viewX ?? 0;
    viewY = saved?.viewY ?? 0;

    $('scale').value = saved?.scale || '';
    $('scale-source').value = saved?.source || '';
    $('min-area').value = saved?.min || '0';
    $('edge').checked = saved?.edge ?? true;
    $('case-note').value = caseNote;
    $('provenance').textContent = data.provenance;
    $('roi').textContent = `分析区 ${data.width} × ${data.height} px；坐标从左上角 (0,0) 起`;
    $('scale-note').textContent = data.scale_note || '本例无真实物理标定，默认像素单位。';
    $('original-link').href = `../data/${cid}/${data.source ? 'original.tif' : data.image}`;
    $('selected').replaceChildren(...data.particles.map(p => new Option(String(p.label), p.label)));
    selected = data.particles[0]?.label || 0;
    centerSelected();
    syncManualCanvas();
    clampView();
    update();
  } catch (e) {
    $('status').textContent = e.message;
    valid = false;
  }
}

function centerSelected() {
  const p = data.particles.find(p => p.label === selected);
  if (p) {
    px = Math.round(p.centroid_x_px);
    py = Math.round(p.centroid_y_px);
  }
}

function choose(id, x, y) {
  selected = id;
  if (x === undefined) centerSelected();
  else {
    px = x;
    py = y;
  }
  $('selected').value = String(selected);
  update();
}

function clampView() {
  if (!data) return;
  const canvas = $('image');
  const pxSize = fitScale * zoom;
  const visW = canvas.width / pxSize;
  const visH = canvas.height / pxSize;
  viewX = Math.max(0, Math.min(Math.max(0, data.width - visW), viewX));
  viewY = Math.max(0, Math.min(Math.max(0, data.height - visH), viewY));
}

function zoomAt(factor, cx, cy) {
  if (!data) return;
  const canvas = $('image');
  const targetX = cx ?? canvas.width / 2;
  const targetY = cy ?? canvas.height / 2;
  const oldPxSize = fitScale * zoom;
  const sx = viewX + targetX / oldPxSize;
  const sy = viewY + targetY / oldPxSize;
  const maxZoom = Math.max(4, 48 / fitScale);
  zoom = Math.max(1, Math.min(maxZoom, zoom * factor));
  const newPxSize = fitScale * zoom;
  viewX = sx - targetX / newPxSize;
  viewY = sy - targetY / newPxSize;
  clampView();
  renderImage();
}

function update() {
  if (!data) return;
  let rr;
  try {
    rr = rows();
    valid = true;
    $('status').textContent = '';
  } catch (e) {
    valid = false;
    $('status').textContent = e.message;
    return;
  }
  $('counts').textContent = `全部 ${rr.length} · 保留 ${rr.filter(p => p.kept).length} · 排除 ${rr.filter(p => !p.kept).length}`;
  buildSourceLayer(rr);
  renderImage(rr);
  drawHist(rr);
  detail(rr);
  updatePixelReadout();
  table(rr);
}

function buildSourceLayer(rr) {
  offscreen.width = data.width;
  offscreen.height = data.height;
  const ctx = offscreen.getContext('2d');
  const pixels = new Uint8ClampedArray(base.data);
  const mode = currentLesson === '4.1' ? 'original' : $('mode').value;
  const opacity = Number($('opacity').value);
  const kept = new Set(rr.filter(p => p.kept).map(p => p.label));

  for (let i = 0; i < mask.length; i++) {
    const id = mask[i];
    const x = i % data.width;
    const y = Math.floor(i / data.width);
    let color = null;
    let a = opacity;

    if (mode === 'mask') {
      color = id === selected && id > 0 ? [255, 255, 255] : [0, 0, 0];
      a = 1;
    } else if (mode === 'labels') {
      color = id ? [50 + (id * 71) % 180, 50 + (id * 113) % 180, 50 + (id * 173) % 180] : [20, 32, 34];
      a = 1;
    } else if (mode === 'overlay' && id) {
      const edge = x === 0 || y === 0 || x === data.width - 1 || y === data.height - 1 ||
        mask[i - 1] !== id || mask[i + 1] !== id || mask[i - data.width] !== id || mask[i + data.width] !== id;
      if (edge) color = kept.has(id) ? [0, 230, 180] : [255, 100, 75];
    }

    if (id && id === selected && mode !== 'original' && mode !== 'mask') {
      const edge = x === 0 || y === 0 || x === data.width - 1 || y === data.height - 1 ||
        mask[i - 1] !== id || mask[i + 1] !== id || mask[i - data.width] !== id || mask[i + data.width] !== id;
      if (edge) {
        color = [255, 255, 255];
        a = 1;
      }
    }

    if (color) {
      for (let c = 0; c < 3; c++) {
        pixels[i * 4 + c] = pixels[i * 4 + c] * (1 - a) + color[c] * a;
      }
    }
  }
  ctx.putImageData(new ImageData(pixels, data.width, data.height), 0, 0);
}

function drawViewportGrid(ctx, canvas, pxSize) {
  if (pxSize < 10) return;
  const xStart = Math.max(0, Math.floor(viewX));
  const xEnd = Math.min(data.width, Math.ceil(viewX + canvas.width / pxSize));
  const yStart = Math.max(0, Math.floor(viewY));
  const yEnd = Math.min(data.height, Math.ceil(viewY + canvas.height / pxSize));

  ctx.strokeStyle = 'rgba(140, 175, 175, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = xStart; x <= xEnd; x++) {
    const gx = Math.round((x - viewX) * pxSize) + 0.5;
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, canvas.height);
  }
  for (let y = yStart; y <= yEnd; y++) {
    const gy = Math.round((y - viewY) * pxSize) + 0.5;
    ctx.moveTo(0, gy);
    ctx.lineTo(canvas.width, gy);
  }
  ctx.stroke();
}

function drawCursorPixel(ctx, pxSize) {
  if (pxSize < 6) return;
  const rx = (px - viewX) * pxSize;
  const ry = (py - viewY) * pxSize;
  ctx.strokeStyle = '#ff4d63';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx + 1, ry + 1, Math.max(2, pxSize - 2), Math.max(2, pxSize - 2));
}

function renderDetect(list, pxSize) {
  const canvas = $('detect-image');
  if (!canvas || (currentLesson !== '4.2' && currentLesson !== '4.3')) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-viewX * pxSize, -viewY * pxSize);
  ctx.scale(pxSize, pxSize);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(baseCanvas, 0, 0);
  ctx.restore();

  drawViewportGrid(ctx, canvas, pxSize);

  if (currentLesson === '4.2') {
    for (const item of list) {
      const isSel = item.label === selected;
      ctx.strokeStyle = isSel ? '#ffbe0b' : 'rgba(0, 230, 180, 0.85)';
      ctx.lineWidth = isSel ? 2.5 : 1.25;
      ctx.strokeRect(
        (item.bbox[0] - viewX) * pxSize,
        (item.bbox[1] - viewY) * pxSize,
        (item.bbox[2] - item.bbox[0] + 1) * pxSize,
        (item.bbox[3] - item.bbox[1] + 1) * pxSize
      );
    }
  } else if (currentLesson === '4.3') {
    const p = list.find(item => item.label === selected);
    if (p) {
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        (p.bbox[0] - viewX) * pxSize,
        (p.bbox[1] - viewY) * pxSize,
        (p.bbox[2] - p.bbox[0] + 1) * pxSize,
        (p.bbox[3] - p.bbox[1] + 1) * pxSize
      );
    }
  }

  drawCursorPixel(ctx, pxSize);
  canvas.classList.toggle('zoomed', zoom > 1);
}

function renderImage(rr) {
  if (!data || !base) return;
  const list = rr || rows();
  const canvas = $('image');
  const ctx = canvas.getContext('2d');
  const pxSize = fitScale * zoom;
  const canPaintHere = currentLesson === '4.1' || currentLesson === '4.2';

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-viewX * pxSize, -viewY * pxSize);
  ctx.scale(pxSize, pxSize);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offscreen, 0, 0);
  if (canPaintHere && manualMask && manualMask.some(v => v > 0)) {
    ctx.drawImage(manualCanvas, 0, 0);
  }
  ctx.restore();

  drawViewportGrid(ctx, canvas, pxSize);

  const p = list.find(item => item.label === selected);
  if (p && currentLesson !== '4.1' && $('mode').value !== 'original' && data.width > 50) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      (p.bbox[0] - viewX) * pxSize,
      (p.bbox[1] - viewY) * pxSize,
      (p.bbox[2] - p.bbox[0] + 1) * pxSize,
      (p.bbox[3] - p.bbox[1] + 1) * pxSize
    );
  }

  drawCursorPixel(ctx, pxSize);
  renderDetect(list, pxSize);

  $('zoom-level').textContent = `${zoom.toFixed(1)}×`;
  canvas.classList.toggle('zoomed', zoom > 1);
  canvas.classList.toggle('painting', canPaintHere && tool !== 'inspect');
}

function updatePixelReadout() {
  if (!data || !base) return;
  const index = py * data.width + px;
  const rgb = Array.from(base.data.slice(index * 4, index * 4 + 3));
  const intensity = rgb.every(v => v === rgb[0])
    ? `灰度 ${rgb[0]}（0 黑，255 白）`
    : `RGB ${rgb.join(', ')}`;
  const cfg = LESSONS[currentLesson] || LESSONS.home;
  const idPart = cfg.showInstanceId ? ` · 实例编号 ${mask[index]}` : '';
  const m = (currentLesson === '4.1' || currentLesson === '4.2') && manualMask ? manualMask[index] : 0;
  const manualPart = m ? ` · 手动标记：${PALETTE[m]?.name || m}` : '';
  $('pixel-readout').textContent = `x=${px}, y=${py} · ${intensity}${idPart}${manualPart}`;
}

function detail(rr) {
  const p = rr.find(p => p.label === selected);
  const s = settings();
  $('selected').value = p ? String(selected) : '';

  if (currentLesson === '4.3') {
    $('metrics').innerHTML = p
      ? `<p>编号 <b>${p.label}</b> · ${p.touches_edge ? '接触分析区边缘' : '内部实例'}</p>`
      : '<p>当前位置为背景（编号 0）。</p>';
  } else if (!p) {
    $('metrics').innerHTML = '<p>当前位置为背景（编号 0）。漏检可写入整图备注。</p>';
  } else {
    const unit = s.scale_um_per_px === null ? 'px' : 'μm';
    const area = s.scale_um_per_px === null ? p.area_px2 : fmt(p.area_um2);
    const perim = s.scale_um_per_px === null ? fmt(p.perimeter_px) : fmt(p.perimeter_um);
    const diam = s.scale_um_per_px === null ? fmt(p.equivalent_diameter_px) : fmt(p.equivalent_diameter_um);
    $('metrics').innerHTML =
      `<p>编号 <b>${p.label}</b> · ${p.kept ? '保留' : '排除：' + p.excluded_reason}</p>` +
      `<div class="metrics-grid">` +
      `<div class="metric-chip"><span>面积</span><b>${area}</b> ${unit}²</div>` +
      `<div class="metric-chip"><span>周长</span><b>${perim}</b> ${unit}</div>` +
      `<div class="metric-chip"><span>等效圆直径</span><b>${diam}</b> ${unit}</div>` +
      `</div>`;
  }

  $('flag').disabled = !p;
  $('note').disabled = !p;
  $('flag').value = notes[selected]?.flag || 'unchecked';
  $('note').value = notes[selected]?.note || '';

  if (currentLesson === '4.2') {
    if (p) {
      const bw = p.bbox[2] - p.bbox[0] + 1;
      const bh = p.bbox[3] - p.bbox[1] + 1;
      $('compare-readout').textContent =
        `当前实例 编号 ${p.label}：矩形框 ${bw} × ${bh} = ${bw * bh} px²（含框内背景） vs 分割实际占 ${p.area_px2} px² · ` +
        `说明：左图矩形框由已保存的分割标签外接框生成示意，未运行独立目标检测模型。`;
    } else {
      $('compare-readout').textContent =
        '当前位置为背景（编号 0）；点击任意颗粒可对比其矩形框面积与分割像素面积。说明：左图矩形框由已保存的分割标签外接框生成示意，未运行独立目标检测模型。';
    }
  }
}

function table(rr) {
  $('rows').innerHTML = rr.map(p =>
    `<tr data-id="${p.label}" class="${p.label === selected ? 'active' : ''}">` +
    `<td>${p.label}</td><td>${p.area_px2}</td><td>${fmt(p.perimeter_px)}</td>` +
    `<td>${fmt(p.equivalent_diameter_px)}</td><td>${p.touches_edge ? '是' : '否'}</td>` +
    `<td>${p.kept ? '是' : '否'}</td><td>${flags[p.flag]}</td></tr>`
  ).join('');
}

function drawHist(rr) {
  const cv = $('hist');
  const ctx = cv.getContext('2d');
  const s = settings();
  const values = rr.filter(r => r.kept).map(r => r.equivalent_diameter_px * (s.scale_um_per_px ?? 1));
  ctx.clearRect(0, 0, 700, 170);
  ctx.font = '13px Microsoft YaHei';
  ctx.fillStyle = '#526a65';
  if (!values.length) {
    ctx.fillText('筛选后没有实例', 20, 60);
    return;
  }
  const max = Math.max(...values);
  const bins = Array(10).fill(0);
  values.forEach(v => bins[Math.min(9, Math.floor((v / max) * 10))]++);
  const peak = Math.max(...bins);
  bins.forEach((v, i) => {
    ctx.fillStyle = '#087e83';
    ctx.fillRect(40 + i * 61, 130 - (v / peak) * 96, 53, (v / peak) * 96);
    ctx.fillStyle = '#526a65';
    ctx.fillText(String(v), 43 + i * 61, 125 - (v / peak) * 96);
  });
  ctx.fillText('0', 40, 153);
  ctx.fillText(`${fmt(max)} ${s.scale_um_per_px === null ? 'px' : 'μm'}`, 595, 153);
  ctx.fillText('实例数（10 个等宽区间）', 40, 17);
}

function download(name, text, type) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function checkExport() {
  update();
  if (!valid) return false;
  if (settings().scale_um_per_px !== null && !settings().scale_source) {
    $('status').textContent = '导出物理量前，请填写标定依据。';
    return false;
  }
  return true;
}

function csvCell(value) {
  let str = String(value ?? '');
  if (/^[=+@\-\t\r]/.test(str)) str = "'" + str;
  return '"' + str.replaceAll('"', '""') + '"';
}

$('export-csv').onclick = () => {
  if (!checkExport()) return;
  const s = settings();
  const fields = [
    'case', 'label', 'area_px2', 'perimeter_px', 'equivalent_diameter_px',
    'touches_edge', 'kept', 'excluded_reason', 'scale_um_per_px', 'scale_source',
    'area_um2', 'perimeter_um', 'equivalent_diameter_um', 'flag', 'note',
  ];
  const records = rows().map(p => ({ case: data.id, ...p, ...s }));
  const content = [fields, ...records.map(r => fields.map(f => r[f]))]
    .map(r => r.map(csvCell).join(','))
    .join('\r\n');
  download(`${data.id}_particles.csv`, '\uFEFF' + content, 'text/csv;charset=utf-8');
};

function exportManualPayload() {
  return {
    case: data.id,
    roi: data.roi,
    manual_pixel_labels: {
      note: '手动教学标记，不影响原始图像与 Cellpose 预测 mask',
      palette: PALETTE,
      pixels: serializeManualPixels(),
    },
  };
}

$('export-manual-json').onclick = () => {
  if (!data) return;
  download(`${data.id}_manual_labels.json`, JSON.stringify(exportManualPayload(), null, 2), 'application/json');
};

$('export-json').onclick = () => {
  if (!checkExport()) return;
  const payload = {
    case: data.id,
    provenance: data.provenance,
    mask_sha256: data.mask_sha256,
    roi: data.roi,
    perimeter_method: data.perimeter_method,
    settings: settings(),
    case_note: caseNote,
    manual_pixel_labels: exportManualPayload().manual_pixel_labels,
    particles: rows(),
  };
  download(`${data.id}_review.json`, JSON.stringify(payload, null, 2), 'application/json');
};

function eventToSource(e, canvas = $('image')) {
  const rect = canvas.getBoundingClientRect();
  const pxSize = fitScale * zoom;
  const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
  const sx = Math.max(0, Math.min(data.width - 1, Math.floor(viewX + cx / pxSize)));
  const sy = Math.max(0, Math.min(data.height - 1, Math.floor(viewY + cy / pxSize)));
  return { cx, cy, sx, sy, rect };
}

function paintLine(x0, y0, x1, y1, value, stroke) {
  let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let changed = false;

  while (true) {
    const key = `${x0},${y0}`;
    if (!stroke.seen.has(key)) {
      stroke.seen.add(key);
      const idx = y0 * data.width + x0;
      const prev = manualMask[idx];
      if (prev !== value) {
        manualMask[idx] = value;
        stroke.edits.push({ idx, prev, next: value });
        changed = true;
      }
    }
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
  return changed;
}

function bindCanvasPointer(canvas, allowPaint) {
  canvas.addEventListener('wheel', e => {
    if (!data) return;
    e.preventDefault();
    const { cx, cy } = eventToSource(e, canvas);
    zoomAt(e.deltaY < 0 ? 1.35 : 1 / 1.35, cx, cy);
  }, { passive: false });

  canvas.addEventListener('pointerdown', e => {
    if (!data || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    const { sx, sy } = eventToSource(e, canvas);
    const canPaintNow = allowPaint && (currentLesson === '4.1' || currentLesson === '4.2') && tool !== 'inspect';

    if (!canPaintNow) {
      pointerState = {
        type: 'pan',
        id: e.pointerId,
        canvas,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false,
      };
    } else {
      const val = tool === 'paint' ? activeLabel : 0;
      const stroke = { seen: new Set(), edits: [] };
      const changed = paintLine(sx, sy, sx, sy, val, stroke);
      px = sx;
      py = sy;
      if (changed) {
        syncManualCanvas();
        renderImage();
      }
      updatePixelReadout();
      pointerState = {
        type: 'paint',
        id: e.pointerId,
        canvas,
        val,
        lastSx: sx,
        lastSy: sy,
        stroke,
      };
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (!data || !pointerState || pointerState.id !== e.pointerId || pointerState.canvas !== canvas) return;
    if (pointerState.type === 'pan') {
      const dx = e.clientX - pointerState.lastX;
      const dy = e.clientY - pointerState.lastY;
      if (Math.hypot(e.clientX - pointerState.startX, e.clientY - pointerState.startY) > 4) {
        pointerState.moved = true;
        canvas.classList.add('panning');
      }
      if (pointerState.moved && zoom > 1) {
        const rect = canvas.getBoundingClientRect();
        const pxSize = fitScale * zoom;
        viewX -= ((dx / rect.width) * canvas.width) / pxSize;
        viewY -= ((dy / rect.height) * canvas.height) / pxSize;
        clampView();
        renderImage();
      }
      pointerState.lastX = e.clientX;
      pointerState.lastY = e.clientY;
    } else if (pointerState.type === 'paint') {
      const { sx, sy } = eventToSource(e, canvas);
      const changed = paintLine(pointerState.lastSx, pointerState.lastSy, sx, sy, pointerState.val, pointerState.stroke);
      pointerState.lastSx = sx;
      pointerState.lastSy = sy;
      px = sx;
      py = sy;
      if (changed) {
        syncManualCanvas();
        renderImage();
      }
      updatePixelReadout();
    }
  });

  function finishPointer(e) {
    if (!pointerState || pointerState.id !== e.pointerId || pointerState.canvas !== canvas) return;
    const state = pointerState;
    pointerState = null;
    canvas.classList.remove('panning');
    if (state.type === 'pan' && !state.moved) {
      const { sx, sy } = eventToSource(e, canvas);
      if (currentLesson === '4.1') {
        px = sx;
        py = sy;
        renderImage();
        updatePixelReadout();
      } else {
        choose(mask[sy * data.width + sx], sx, sy);
      }
    } else if (state.type === 'paint' && state.stroke.edits.length > 0) {
      undoStack.push(state.stroke.edits);
      updateEditButtons();
    }
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);
}

bindCanvasPointer($('image'), true);
bindCanvasPointer($('detect-image'), false);

$('image').addEventListener('keydown', e => {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!step || !data) return;
  e.preventDefault();
  const x = Math.max(0, Math.min(data.width - 1, px + step[0]));
  const y = Math.max(0, Math.min(data.height - 1, py + step[1]));
  if (currentLesson === '4.1') {
    px = x;
    py = y;
    renderImage();
    updatePixelReadout();
  } else {
    choose(mask[y * data.width + x], x, y);
  }
});

document.querySelectorAll('.tool-btn').forEach(btn => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});

document.querySelectorAll('.swatch').forEach(btn => {
  btn.addEventListener('click', () => {
    activeLabel = Number(btn.dataset.label);
    document.querySelectorAll('.swatch').forEach(b => b.classList.toggle('active', b === btn));
    if (tool === 'erase') setTool('paint');
  });
});

$('undo-paint').onclick = () => {
  if (!undoStack.length) return;
  const edits = undoStack.pop();
  for (let i = edits.length - 1; i >= 0; i--) {
    manualMask[edits[i].idx] = edits[i].prev;
  }
  syncManualCanvas();
  renderImage();
  updatePixelReadout();
};

$('clear-paint').onclick = () => {
  if (!manualMask) return;
  const edits = [];
  for (let i = 0; i < manualMask.length; i++) {
    if (manualMask[i] > 0) {
      edits.push({ idx: i, prev: manualMask[i], next: 0 });
      manualMask[i] = 0;
    }
  }
  if (edits.length) {
    undoStack.push(edits);
    syncManualCanvas();
    renderImage();
    updatePixelReadout();
  }
};

$('zoom-in').onclick = () => zoomAt(1.5);
$('zoom-out').onclick = () => zoomAt(1 / 1.5);
$('zoom-reset').onclick = () => {
  zoom = 1;
  viewX = 0;
  viewY = 0;
  renderImage();
};

$('case').onchange = load;
$('selected').onchange = () => choose(Number($('selected').value));
$('rows').onclick = e => {
  const tr = e.target.closest('tr');
  if (tr) choose(Number(tr.dataset.id));
};

['edge', 'min-area', 'scale', 'mode', 'opacity'].forEach(id => $(id).addEventListener('input', update));

$('flag').onchange = () => {
  notes[selected] = { flag: $('flag').value, note: $('note').value };
  table(rows());
};
$('note').oninput = () => {
  notes[selected] = { flag: $('flag').value, note: $('note').value };
};
$('case-note').oninput = () => {
  caseNote = $('case-note').value;
};

$('reset').onclick = () => {
  notes = {};
  caseNote = '';
  $('case-note').value = '';
  $('scale').value = '';
  $('scale-source').value = '';
  $('min-area').value = '0';
  $('edge').checked = true;
  $('mode').value = LESSONS[currentLesson]?.defaultMode || 'original';
  $('opacity').value = '0.8';
  zoom = 1;
  viewX = 0;
  viewY = 0;
  if (manualMask) manualMask.fill(0);
  undoStack = [];
  syncManualCanvas();
  update();
};

document.querySelectorAll('[data-lesson-link]').forEach(a => {
  a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    applyLesson(a.dataset.lessonLink, true);
  });
});

window.addEventListener('popstate', () => applyLesson(readLessonFromURL(), false));

fetch('../data/manifest.json')
  .then(r => {
    if (!r.ok) throw Error('无法读取案例目录');
    return r.json();
  })
  .then(list => {
    const realIds = new Set(['sem09', 'sem10', 'tsem11']);
    const realCases = list.filter(c => realIds.has(c.id));
    $('case').replaceChildren(...realCases.map(c => new Option(c.title, c.id)));
    $('case').value = 'sem09';
    applyLesson(readLessonFromURL(), false);
  })
  .catch(e => {
    $('status').textContent = `${e.message}。请通过本地 HTTP 服务打开页面，勿直接双击 HTML。`;
  });
