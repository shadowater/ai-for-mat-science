/* 实测与教学模拟 ¹H NMR 交互渲染；结构点击采用透明命中区与归属字母高亮。 */
let nmrLoadVersion = 0;
let nmrRangeMode = 'focus';
let currentNmrCase = null;
const svgNS = 'http://www.w3.org/2000/svg';

function svgNode(tag, attrs = {}) {
  const n = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

function highlightNmr(label) {
  for (const el of document.querySelectorAll('[data-nmr-label]')) {
    const active = el.dataset.nmrLabel === label;
    el.classList.toggle('selected-group', active);
    if (el.classList.contains('note')) {
      el.setAttribute('fill', active ? '#b85b00' : '#000000');
      el.setAttribute('stroke', active ? '#b85b00' : 'none');
      el.setAttribute('stroke-width', active ? '0.8' : '0');
    }
    if (el.classList.contains('peak-path')) {
      el.setAttribute('stroke-width', active ? '2.6' : '1.1');
      el.setAttribute('opacity', active ? '1' : '0.25');
    }
  }
  document.getElementById('spectrum').dataset.selected = label;
  document.getElementById('structure').dataset.selected = label;
}

function selectNmrLabel(label) {
  document.querySelector(`#mapping tr[data-label="${label}"]`)?.click();
}

// 将实测 65536 点按像素列做 min/max 包络抽样，保留所有尖峰高度且不改变原始数组。
function bucketExperimental(ppm, intensity, lo, hi, maxBuckets = 1100) {
  const pts = [];
  for (let i = 0; i < ppm.length; i++) {
    const x = ppm[i];
    if (x >= lo && x <= hi) pts.push([x, intensity[i]]);
  }
  if (pts.length <= maxBuckets * 2) return pts;
  const out = [];
  const step = pts.length / maxBuckets;
  for (let b = 0; b < maxBuckets; b++) {
    const start = Math.floor(b * step);
    const end = Math.min(pts.length, Math.floor((b + 1) * step));
    let minP = pts[start], maxP = pts[start];
    for (let k = start + 1; k < end; k++) {
      if (pts[k][1] < minP[1]) minP = pts[k];
      if (pts[k][1] > maxP[1]) maxP = pts[k];
    }
    if (minP[0] >= maxP[0]) out.push(minP, maxP);
    else out.push(maxP, minP);
  }
  return out;
}

function drawSpectrum(c) {
  const plot = document.getElementById('spectrum');
  plot.replaceChildren();
  const isExp = c.kind === 'experimental';
  const rangeBtns = document.getElementById('nmr-range-controls');
  if (rangeBtns) rangeBtns.style.display = isExp ? 'flex' : 'none';

  const heading = document.getElementById('spectrum-heading');
  if (heading) {
    heading.textContent = isExp ? `实测 ¹H NMR 谱（${c.frequency_MHz} MHz · ${c.solvent || ''}）` : '教学模拟 ¹H NMR 谱';
  }

  let ppmLo = 0;
  let ppmHi = 5;
  let fullPts = null;
  const GROUP_COLORS = ['#009E73', '#0072B2', '#56B4E9', '#D55E00', '#CC79A7'];

  if (isExp) {
    const minPpm = Math.min(...c.ppm);
    const maxPpm = Math.max(...c.ppm);
    const [fLo, fHi] = Array.isArray(c.focus_range_ppm) && c.focus_range_ppm.length === 2 ? c.focus_range_ppm : [0, 5];
    const focusBtn = document.getElementById('nmr-range-focus');
    if (focusBtn) focusBtn.textContent = `聚焦 ${fLo}–${fHi} ppm`;
    if (nmrRangeMode === 'full') {
      ppmLo = minPpm;
      ppmHi = maxPpm;
    } else {
      ppmLo = fLo;
      ppmHi = fHi;
    }
    fullPts = bucketExperimental(c.ppm, c.intensity, ppmLo, ppmHi);
    const maxY = Math.max(...fullPts.map(p => p[1])) || 1;
    const minY = Math.min(...fullPts.map(p => p[1]));
    const ySpan = maxY - minY || 1;
    const X = v => 55 + ((ppmHi - v) / (ppmHi - ppmLo)) * 570;
    const Y = v => 224 - ((v - minY) / ySpan) * 182;

    plot.append(svgNode('path', { d: 'M55 35V230H625', fill: 'none', stroke: '#173438' }));
    const tickStep = nmrRangeMode === 'full' ? 2 : 1;
    const tStart = Math.ceil(ppmLo / tickStep) * tickStep;
    for (let tick = tStart; tick <= ppmHi + 1e-6; tick += tickStep) {
      const t = svgNode('text', { x: X(tick), y: 252, 'text-anchor': 'middle' });
      t.textContent = Number(tick.toFixed(1)).toString();
      plot.append(t);
    }
    const title = svgNode('text', { x: 340, y: 277, 'text-anchor': 'middle' });
    title.textContent = `Chemical shift (ppm) · 实测 ${c.ppm.length} 点`;
    plot.append(title);

    // 完整黑色实测曲线
    const dFull = fullPts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(2)},${Y(p[1]).toFixed(2)}`).join('');
    plot.append(svgNode('path', { d: dFull, fill: 'none', stroke: '#173438', 'stroke-width': '1' }));

    // 仅高亮对应 region_ppm 内的真实实测段
    c.groups.forEach((g, j) => {
      const [rLo, rHi] = g.region_ppm || [g.ppm - 0.12, g.ppm + 0.12];
      const segPts = bucketExperimental(c.ppm, c.intensity, Math.max(ppmLo, rLo), Math.min(ppmHi, rHi), 500);
      if (segPts.length) {
        const dSeg = segPts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(2)},${Y(p[1]).toFixed(2)}`).join('');
        const segPath = svgNode('path', {
          d: dSeg,
          fill: 'none',
          stroke: GROUP_COLORS[j % GROUP_COLORS.length],
          'stroke-width': '1.2',
        });
        segPath.dataset.nmrLabel = g.label;
        segPath.classList.add('peak-path');
        segPath.onclick = () => selectNmrLabel(g.label);
        plot.append(segPath);
      }
      if (g.ppm >= ppmLo && g.ppm <= ppmHi) {
        const t = svgNode('text', {
          x: X(g.ppm),
          y: 35,
          'text-anchor': 'middle',
          tabindex: 0,
          role: 'button',
          'aria-label': `${g.label}，${g.ppm} ppm`,
        });
        t.textContent = g.label;
        t.dataset.nmrLabel = g.label;
        t.onclick = () => selectNmrLabel(g.label);
        t.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectNmrLabel(g.label); } };
        plot.append(t);
      }
    });
  } else {
    const x = Array.from({ length: 5001 }, (_, i) => i / 1000);
    const gamma = c.linewidth_ppm / 2;
    const values = c.groups.map(g => {
      const weights = { s: [1], d: [1, 1], t: [1, 2, 1], q: [1, 3, 3, 1] }[g.multiplicity];
      const sum = weights.reduce((a, b) => a + b, 0);
      return x.map(v => weights.reduce((y, w, i) => {
        const center = g.ppm + (i - (weights.length - 1) / 2) * g.J_Hz / c.frequency_MHz;
        return y + g.nH * w / sum * gamma / (Math.PI * ((v - center) ** 2 + gamma ** 2));
      }, 0));
    });
    const max = Math.max(...x.map((_, i) => values.reduce((a, v) => a + v[i], 0)));
    const X = v => 55 + (5 - v) / 5 * 570;
    const Y = v => 230 - v / max * 170;

    plot.append(svgNode('path', { d: 'M55 35V230H625', fill: 'none', stroke: '#173438' }));
    for (let tick = 0; tick <= 5; tick++) {
      const t = svgNode('text', { x: X(tick), y: 252, 'text-anchor': 'middle' });
      t.textContent = tick;
      plot.append(t);
    }
    const title = svgNode('text', { x: 340, y: 277, 'text-anchor': 'middle' });
    title.textContent = 'Chemical shift (ppm) · 教学模拟谱';
    plot.append(title);

    c.groups.forEach((g, j) => {
      const path = svgNode('path', {
        d: x.map((v, i) => (i ? 'L' : 'M') + X(v).toFixed(2) + ',' + Y(values[j][i]).toFixed(2)).join(''),
        fill: 'none',
        stroke: GROUP_COLORS[j % GROUP_COLORS.length],
        'stroke-width': 1,
      });
      path.dataset.nmrLabel = g.label;
      path.classList.add('peak-path');
      path.onclick = () => selectNmrLabel(g.label);
      plot.append(path);

      const t = svgNode('text', {
        x: X(g.ppm),
        y: 35,
        'text-anchor': 'middle',
        tabindex: 0,
        role: 'button',
        'aria-label': `${g.label}，${g.ppm} ppm`,
      });
      t.textContent = g.label;
      t.dataset.nmrLabel = g.label;
      t.onclick = () => selectNmrLabel(g.label);
      t.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectNmrLabel(g.label); } };
      plot.append(t);
    });
  }
}

async function loadInteractiveNmr(c) {
  const version = ++nmrLoadVersion;
  currentNmrCase = c;
  const host = document.getElementById('structure');
  const plot = document.getElementById('spectrum');
  host.replaceChildren();
  plot.replaceChildren();
  delete host.dataset.selected;
  delete plot.dataset.selected;

  const structId = c.structure_id || c.id;
  try {
    const responses = await Promise.all([
      fetch(`../assets/${structId}_structure.svg`),
      fetch('../data/structure_atom_indices.json'),
    ]);
    if (responses.some(r => !r.ok)) throw Error('结构资源读取失败');
    const [xml, indices] = await Promise.all([responses[0].text(), responses[1].json()]);
    if (version !== nmrLoadVersion) return;

    const svg = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', 'auto');
    host.append(document.importNode(svg, true));

    const hitTargets = [];
    const svgEl = host.querySelector('svg');
    const firstNote = svgEl.querySelector('path.note');
    for (const g of c.groups) {
      for (const map of g.atom_maps) {
        const index = indices[structId][map];
        const source = host.querySelector(`ellipse.atom-${index}`);
        if (!source) throw Error('结构标注缺失');
        const ring = source.cloneNode();
        ring.removeAttribute('style');
        ring.setAttribute('fill', 'transparent');
        ring.setAttribute('stroke', 'transparent');
        ring.setAttribute('stroke-width', '0');
        ring.dataset.nmrLabel = g.label;
        ring.setAttribute('tabindex', '0');
        ring.setAttribute('role', 'button');
        ring.setAttribute('aria-label', `${g.label}，原子编号 ${map}`);
        ring.onclick = () => selectNmrLabel(g.label);
        ring.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectNmrLabel(g.label); } };
        svgEl.insertBefore(ring, firstNote);
        hitTargets.push({ label: g.label, cx: Number(source.getAttribute('cx')), cy: Number(source.getAttribute('cy')) });
      }
    }

    for (const note of host.querySelectorAll('svg path.note')) {
      const b = note.getBBox();
      const nx = b.x + b.width / 2;
      const ny = b.y + b.height / 2;
      let best = null;
      let bestDist = Infinity;
      for (const t of hitTargets) {
        const d = Math.hypot(nx - t.cx, ny - t.cy);
        if (d < bestDist) { bestDist = d; best = t; }
      }
      if (best) {
        note.dataset.nmrLabel = best.label;
        note.style.cursor = 'pointer';
        note.onclick = () => selectNmrLabel(best.label);
      }
    }

    drawSpectrum(c);
    selectNmrLabel(c.groups[0].label);
  } catch (e) {
    if (version === nmrLoadVersion) host.textContent = e.message + '；仍可对照下方完整组合图。';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const focusBtn = document.getElementById('nmr-range-focus');
  const fullBtn = document.getElementById('nmr-range-full');
  if (focusBtn && fullBtn) {
    focusBtn.onclick = () => {
      nmrRangeMode = 'focus';
      focusBtn.classList.add('active');
      fullBtn.classList.remove('active');
      if (currentNmrCase) {
        drawSpectrum(currentNmrCase);
        highlightNmr(document.getElementById('spectrum').dataset.selected || currentNmrCase.groups[0].label);
      }
    };
    fullBtn.onclick = () => {
      nmrRangeMode = 'full';
      fullBtn.classList.add('active');
      focusBtn.classList.remove('active');
      if (currentNmrCase) {
        drawSpectrum(currentNmrCase);
        highlightNmr(document.getElementById('spectrum').dataset.selected || currentNmrCase.groups[0].label);
      }
    };
  }
});
