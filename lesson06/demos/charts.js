/* Shared HiDPI canvas rendering and scientific plotting utilities for Lesson 06. */
window.Lesson06Charts = (function () {
  'use strict';

  function setupCanvas(canvas, cssWidth, cssHeight) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, Math.round(cssWidth || canvas.clientWidth || 560));
    const h = Math.max(180, Math.round(cssHeight || canvas.clientHeight || 360));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth = 2.2, headLen = 9) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const hl = Math.min(headLen, len * 0.45);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(angle - 0.42), y2 - hl * Math.sin(angle - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(angle + 0.42), y2 - hl * Math.sin(angle + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function fmtNum(v, digits = 3) {
    if (!Number.isFinite(v)) return '—';
    return v.toFixed(digits);
  }

  function fmtSci(v, digits = 2) {
    if (!Number.isFinite(v)) return '—';
    if (v === 0) return '0';
    const abs = Math.abs(v);
    if (abs >= 1e-2 && abs < 1e4) return v.toFixed(digits);
    return v.toExponential(digits);
  }

  function drawLinePlot(canvas, opts) {
    const { ctx, w, h } = setupCanvas(canvas, opts.width, opts.height);
    const pad = Object.assign({ left: 60, right: 18, top: 26, bottom: 38 }, opts.pad || {});

    ctx.fillStyle = opts.bg || '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Compute bounds across series
    let xMin = opts.xMin ?? Infinity;
    let xMax = opts.xMax ?? -Infinity;
    let yMin = opts.yMin ?? Infinity;
    let yMax = opts.yMax ?? -Infinity;
    const autoX = opts.xMin == null || opts.xMax == null;
    const autoY = opts.yMin == null || opts.yMax == null;

    for (const s of opts.series || []) {
      for (const p of s.data || []) {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        if (autoX) {
          if (p.x < xMin) xMin = p.x;
          if (p.x > xMax) xMax = p.x;
        }
        if (autoY) {
          if (p.y < yMin) yMin = p.y;
          if (p.y > yMax) yMax = p.y;
        }
      }
    }

    if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMin === xMax) {
      xMin = 0; xMax = 1;
    }
    if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) {
      yMin = -1; yMax = 1;
    }
    if (Math.abs(yMax - yMin) < 1e-12) {
      const m = Math.max(1e-6, Math.abs(yMin) * 0.2);
      yMin -= m; yMax += m;
    } else if (autoY) {
      const margin = (yMax - yMin) * 0.1;
      yMin -= margin;
      yMax += margin;
    }

    // Dynamically measure y-axis tick labels so left-edge text NEVER clips off the canvas
    const yTicks = 4;
    const yLabels = [];
    ctx.font = '11px system-ui, sans-serif';
    let maxYLabelW = 0;
    for (let i = 0; i <= yTicks; i++) {
      const val = yMin + ((yMax - yMin) * i) / yTicks;
      const lbl = opts.yFmt ? opts.yFmt(val) : fmtSci(val, 2);
      yLabels.push({ val, lbl });
      const tw = ctx.measureText(lbl).width;
      if (tw > maxYLabelW) maxYLabelW = tw;
    }
    pad.left = Math.min(Math.floor(w * 0.34), Math.max(pad.left, Math.ceil(maxYLabelW) + 14));

    const legendItems = (opts.series || []).filter(s => s.label);
    const titleText = opts.title || '';
    ctx.font = '600 12px system-ui, sans-serif';
    const titleW = titleText ? ctx.measureText(titleText).width : 0;
    ctx.font = '11px system-ui, sans-serif';
    const legendW = legendItems.reduce((acc, s) => acc + ctx.measureText(s.label).width + 30, 0);
    const stackHeader = Boolean(titleText && legendItems.length && (titleW + legendW > w - pad.left - pad.right - 8));
    if (stackHeader) pad.top = Math.max(pad.top, 42);

    const pw = Math.max(80, w - pad.left - pad.right);
    const ph = Math.max(60, h - pad.top - pad.bottom);

    const toX = x => pad.left + ((x - xMin) / (xMax - xMin)) * pw;
    const toY = y => pad.top + ph - ((y - yMin) / (yMax - yMin)) * ph;

    // Gridlines
    ctx.strokeStyle = '#e5ecea';
    ctx.lineWidth = 1;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#5a6f72';
    for (const { val, lbl } of yLabels) {
      const py = toY(val);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(w - pad.right, py);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, pad.left - 6, py);
    }

    const xTicks = 4;
    for (let i = 0; i <= xTicks; i++) {
      const val = xMin + ((xMax - xMin) * i) / xTicks;
      const px = toX(val);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + ph);
      ctx.stroke();
      ctx.textAlign = i === 0 ? 'left' : (i === xTicks ? 'right' : 'center');
      ctx.textBaseline = 'top';
      ctx.fillText(opts.xFmt ? opts.xFmt(val) : fmtNum(val, 1), px, pad.top + ph + 6);
    }

    // Zero reference line
    if (yMin < 0 && yMax > 0) {
      const zy = toY(0);
      ctx.save();
      ctx.strokeStyle = '#9bb0b3';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, zy);
      ctx.lineTo(w - pad.right, zy);
      ctx.stroke();
      ctx.restore();
    }

    // Optional horizontal target lines
    for (const hline of opts.hLines || []) {
      if (hline.y >= yMin && hline.y <= yMax) {
        const py = toY(hline.y);
        ctx.save();
        ctx.strokeStyle = hline.color || '#d97706';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(w - pad.right, py);
        ctx.stroke();
        if (hline.label) {
          ctx.fillStyle = hline.color || '#b45309';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText(hline.label, w - pad.right - 4, py - 3);
        }
        ctx.restore();
      }
    }

    // Optional vertical reference lines
    for (const vline of opts.vLines || []) {
      if (vline.x >= xMin && vline.x <= xMax) {
        const px = toX(vline.x);
        ctx.save();
        ctx.strokeStyle = vline.color || '#94a3b8';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, pad.top);
        ctx.lineTo(px, pad.top + ph);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Axes frame
    ctx.strokeStyle = '#9eb2b4';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad.left, pad.top, pw, ph);

    // Clip to plot area for curves
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, pw, ph);
    ctx.clip();

    for (const s of opts.series || []) {
      const pts = s.data || [];
      if (!pts.length) continue;
      ctx.save();
      ctx.strokeStyle = s.color || '#087e83';
      ctx.lineWidth = s.width || 2;
      if (s.dash) ctx.setLineDash(s.dash);
      ctx.beginPath();
      let started = false;
      for (const p of pts) {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) { started = false; continue; }
        const px = toX(p.x);
        const py = toY(p.y);
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      if (s.dots) {
        ctx.fillStyle = s.color || '#087e83';
        for (const p of pts) {
          if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
          ctx.beginPath();
          ctx.arc(toX(p.x), toY(p.y), s.dotRadius || 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Optional markers (e.g. current cursor / tangent segment)
    if (typeof opts.afterPlot === 'function') {
      opts.afterPlot(ctx, { toX, toY, xMin, xMax, yMin, yMax, pad, pw, ph });
    }
    ctx.restore();

    // Axis titles & legend
    ctx.fillStyle = '#2c464a';
    ctx.font = '600 12px system-ui, sans-serif';
    if (opts.xLabel) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(opts.xLabel, pad.left + pw / 2, h - 4);
    }
    if (opts.title) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(opts.title, pad.left, 6);
    }

    // Top-right compact legend (moves to second row if colliding with title)
    if (legendItems.length) {
      const ly = stackHeader ? 22 : 6;
      ctx.font = '11px system-ui, sans-serif';
      let lx = w - pad.right;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      for (let i = legendItems.length - 1; i >= 0; i--) {
        const s = legendItems[i];
        const tw = ctx.measureText(s.label).width;
        ctx.fillStyle = '#334e52';
        ctx.fillText(s.label, lx, ly);
        lx -= tw + 6;
        ctx.strokeStyle = s.color || '#087e83';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(lx - 14, ly + 6);
        ctx.lineTo(lx, ly + 6);
        ctx.stroke();
        lx -= 24;
      }
    }
  }

  return { setupCanvas, drawArrow, drawLinePlot, fmtNum, fmtSci };
})();
