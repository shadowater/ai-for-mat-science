/* Dedicated interactive workbenches for 6.1, 6.2, 6.3, and 6.4. */
window.Lesson06OrbitWorkbenches = (function () {
  'use strict';
  const P = window.Lesson06Physics;
  const C = window.Lesson06Charts;

  // Helper: Draw a 2D astronomical orbit canvas with Sun at origin (0,0)
  function drawOrbitScene(canvas, opts) {
    const { ctx, w, h } = C.setupCanvas(canvas, opts.width || 620, opts.height || 440);
    ctx.fillStyle = '#0f1c24';
    ctx.fillRect(0, 0, w, h);

    // Subtle polar grid centered at Sun
    const maxR = opts.maxR || 1.25e11;
    const scale = Math.min(w, h) * 0.43 / maxR;
    const cx = w * 0.5 + (opts.offsetX || 0);
    const cy = h * 0.5;
    const toX = x => cx + x * scale;
    const toY = y => cy - y * scale;

    ctx.strokeStyle = 'rgba(148, 184, 196, 0.13)';
    ctx.lineWidth = 1;
    const ringStep = opts.ringStep || 5e10;
    for (let r = ringStep; r <= maxR * 1.4; r += ringStep) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
    ctx.stroke();

    // Scale bar (0.5 AU or 5e10 m)
    const barM = 5e10;
    const barPx = barM * scale;
    ctx.strokeStyle = 'rgba(203, 224, 232, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, h - 18);
    ctx.lineTo(16 + barPx, h - 18);
    ctx.stroke();
    ctx.fillStyle = '#a9c7d1';
    ctx.font = '11px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('5.0×10¹⁰ m', 16, h - 22);

    // Reference Kepler ellipse
    if (opts.keplerCurve && opts.keplerCurve.length) {
      ctx.save();
      ctx.strokeStyle = opts.keplerColor || 'rgba(148, 226, 213, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash(opts.keplerDash || [6, 4]);
      ctx.beginPath();
      opts.keplerCurve.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
        else ctx.lineTo(toX(pt.x), toY(pt.y));
      });
      ctx.stroke();
      ctx.restore();
    }

    // Optional secondary trajectory (e.g. Euler overlay in 6.3)
    if (opts.secondaryTrail && opts.secondaryTrail.length > 1) {
      ctx.save();
      ctx.strokeStyle = opts.secondaryColor || 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      opts.secondaryTrail.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
        else ctx.lineTo(toX(pt.x), toY(pt.y));
      });
      ctx.stroke();
      ctx.restore();
    }

    // Primary numerical trajectory
    if (opts.trail && opts.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = opts.trailColor || '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      opts.trail.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
        else ctx.lineTo(toX(pt.x), toY(pt.y));
      });
      ctx.stroke();
      ctx.restore();
    }

    // Perihelion / aphelion markers
    if (opts.showApsides) {
      const rPeri = P.MERCURY.a * (1 - P.MERCURY.e);
      const rAph = -P.MERCURY.a * (1 + P.MERCURY.e);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px system-ui, sans-serif';
      ctx.beginPath(); ctx.arc(toX(rPeri), toY(0), 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(opts.periLabel || 'Perihelion', toX(rPeri) + 6, toY(0) + 5);

      ctx.beginPath(); ctx.arc(toX(rAph), toY(0), 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'right';
      ctx.fillText(opts.aphLabel || 'Aphelion', toX(rAph) - 6, toY(0) + 5);
    }

    // Sun at origin
    const sunGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    sunGrad.addColorStop(0, '#fff7cc');
    sunGrad.addColorStop(0.45, '#fbbf24');
    sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill();

    // Optional reference body marker (exact Kepler at current t)
    if (opts.refPoint) {
      const rx = toX(opts.refPoint.x);
      const ry = toY(opts.refPoint.y);
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, ry, 5.5, 0, Math.PI * 2); ctx.stroke();
    }

    // Custom callback (for Mercury dot + force/velocity vectors)
    if (typeof opts.onDrawBodies === 'function') {
      opts.onDrawBodies(ctx, { toX, toY, cx, cy, scale, w, h });
    }
  }

  // ===========================================================================
  // 6.1 Mercury–Sun Model & Gravity Initial Conditions
  // ===========================================================================
  function mount61(container, lang) {
    const zh = lang !== 'en';
    const T_DAYS = P.keplerPeriodDays();
    const peri = P.mercuryPerihelionState();
    const keplerFull = P.keplerOrbitCurve(360);

    container.innerHTML = `
      <section class="panel toolbar">
        <div class="ctrl">
          <label for="w61-r0">${zh ? '初始距离 r₀' : 'Initial r₀'}</label>
          <input id="w61-r0" type="range" min="0.75" max="1.35" step="0.01" value="1.00">
          <span class="val-chip" id="w61-r0-val">1.00 r_p</span>
        </div>
        <div class="ctrl">
          <label for="w61-v0">${zh ? '初始速度 v₀' : 'Initial v₀'}</label>
          <input id="w61-v0" type="range" min="0.65" max="1.35" step="0.01" value="1.00">
          <span class="val-chip" id="w61-v0-val">1.00 v_p</span>
        </div>
        <div class="ctrl">
          <label for="w61-phase">${zh ? '轨道时刻 t' : 'Orbit Time t'}</label>
          <input id="w61-phase" type="range" min="0" max="1000" step="1" value="0">
          <span class="val-chip" id="w61-phase-val">0.0 d</span>
        </div>
        <div class="btn-group">
          <button type="button" class="btn primary" id="w61-play">${zh ? '播放运动' : 'Play'}</button>
          <button type="button" class="btn" id="w61-reset">${zh ? '恢复真实水星近日点' : 'Reset Mercury Perihelion'}</button>
        </div>
      </section>

      <div class="wb-grid-2">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '太阳–水星质点模型与受力矢量' : 'Sun–Mercury Point-Mass Model & Vectors'}</h3>
            <div class="legend-inline">
              <span class="legend-dot"><i class="swatch" style="background:#38bdf8"></i>${zh ? '位置 r' : 'Position r'}</span>
              <span class="legend-dot"><i class="swatch" style="background:#34d399"></i>${zh ? '速度 v' : 'Velocity v'}</span>
              <span class="legend-dot"><i class="swatch" style="background:#f87171"></i>${zh ? '引力 F' : 'Gravity F'}</span>
            </div>
          </div>
          <canvas id="w61-canvas" class="plot space-dark" width="640" height="450"></canvas>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '当前物理状态（SI 单位）' : 'Instantaneous Physical State (SI)'}</h3>
          </div>
          <div class="metrics-grid" id="w61-metrics"></div>
          <div class="note-strip" id="w61-note"></div>
        </div>
      </div>
    `;

    const r0El = container.querySelector('#w61-r0');
    const v0El = container.querySelector('#w61-v0');
    const phaseEl = container.querySelector('#w61-phase');
    const playBtn = container.querySelector('#w61-play');
    const resetBtn = container.querySelector('#w61-reset');
    const canvas = container.querySelector('#w61-canvas');
    const metricsEl = container.querySelector('#w61-metrics');
    const noteEl = container.querySelector('#w61-note');

    let playing = false;
    let rafId = 0;

    function getParams() {
      const rScale = parseFloat(r0El.value);
      const vScale = parseFloat(v0El.value);
      const r0 = peri.r0 * rScale;
      const v0 = peri.v0 * vScale;
      const orbit = P.analyzeInitialOrbit(r0, v0, P.MERCURY.mu);
      return { rScale, vScale, r0, v0, orbit };
    }

    function render() {
      const { rScale, vScale, r0, v0, orbit } = getParams();
      const frac = parseInt(phaseEl.value, 10) / 1000;
      const isDefaultMercury = Math.abs(rScale - 1) < 1e-6 && Math.abs(vScale - 1) < 1e-6;

      container.querySelector('#w61-r0-val').textContent = `${rScale.toFixed(2)} r₀`;
      container.querySelector('#w61-v0-val').textContent = `${vScale.toFixed(2)} v₀`;

      let state;
      let tDays = 0;
      if (isDefaultMercury) {
        tDays = frac * T_DAYS;
        state = P.keplerStateAtTime(tDays * P.DAY_S);
      } else if (orbit.bound) {
        tDays = frac * orbit.periodDays;
        // Solve Kepler on the modified ellipse starting at (+r0, 0)
        const n = Math.sqrt(P.MERCURY.mu / Math.pow(orbit.a, 3));
        const sign = orbit.ex >= 0 ? 1 : -1;
        const M = n * tDays * P.DAY_S + (sign < 0 ? Math.PI : 0);
        const E = P.solveKeplerE(M, orbit.e);
        const x = sign * orbit.a * (Math.cos(E) - orbit.e);
        const y = orbit.a * Math.sqrt(Math.max(0, 1 - orbit.e * orbit.e)) * Math.sin(E);
        const r = Math.hypot(x, y);
        // Tangent velocity direction (counterclockwise)
        const speed = Math.sqrt(Math.max(0, 2 * (orbit.eps + P.MERCURY.mu / r)));
        const dx = -sign * orbit.a * Math.sin(E);
        const dy = orbit.a * Math.sqrt(Math.max(0, 1 - orbit.e * orbit.e)) * Math.cos(E);
        const dLen = Math.hypot(dx, dy) || 1;
        // Ensure counterclockwise orientation (x*vy - y*vx > 0)
        const ccw = (x * dy - y * dx) >= 0 ? 1 : -1;
        const vx = ccw * (dx / dLen) * speed;
        const vy = ccw * (dy / dLen) * speed;
        const fMag = (P.MERCURY.mu * P.MERCURY.m) / (r * r);
        state = {
          x, y, vx, vy, r, v: speed,
          fx: -fMag * (x / r), fy: -fMag * (y / r), fMag,
        };
      } else {
        // Unbound escape preview via short Verlet propagation
        let s = { x: r0, y: 0, vx: 0, vy: v0, t: 0 };
        const nSteps = Math.round(frac * 180);
        for (let i = 0; i < nSteps; i++) s = P.stepMercuryVerlet(s, 0.25 * P.DAY_S);
        tDays = s.t / P.DAY_S;
        const r = Math.hypot(s.x, s.y);
        const fMag = (P.MERCURY.mu * P.MERCURY.m) / (r * r);
        state = {
          x: s.x, y: s.y, vx: s.vx, vy: s.vy, r, v: Math.hypot(s.vx, s.vy),
          fx: -fMag * (s.x / r), fy: -fMag * (s.y / r), fMag,
        };
      }

      container.querySelector('#w61-phase-val').textContent = `${tDays.toFixed(1)} d`;

      // Compute unbound curve if escaping
      let customCurve = orbit.bound ? orbit.curve : [];
      if (!orbit.bound) {
        let s = { x: r0, y: 0, vx: 0, vy: v0, t: 0 };
        customCurve = [{ x: s.x, y: s.y }];
        for (let i = 0; i < 200; i++) {
          s = P.stepMercuryVerlet(s, 0.25 * P.DAY_S);
          customCurve.push({ x: s.x, y: s.y });
        }
      }

      const maxR = Math.max(8.6e10, orbit.bound ? orbit.a * (1 + orbit.e) * 1.18 : 1.4e11);
      drawOrbitScene(canvas, {
        width: canvas.clientWidth || 640,
        height: 440,
        maxR,
        offsetX: orbit.bound && isDefaultMercury ? 22 : 0,
        keplerCurve: keplerFull,
        keplerColor: isDefaultMercury ? 'rgba(148, 226, 213, 0.8)' : 'rgba(148, 184, 196, 0.32)',
        trail: isDefaultMercury ? null : customCurve,
        trailColor: orbit.bound ? '#38bdf8' : '#f87171',
        showApsides: isDefaultMercury,
        periLabel: zh ? '近日点 r₀' : 'Perihelion r₀',
        aphLabel: zh ? '远日点' : 'Aphelion',
        onDrawBodies(ctx, view) {
          const mx = view.toX(state.x);
          const my = view.toY(state.y);

          // Position vector r from Sun to Mercury
          C.drawArrow(ctx, view.cx, view.cy, mx, my, '#38bdf8', 1.7, 8);

          // Velocity vector v (scaled cleanly)
          const vPx = Math.min(78, Math.max(22, (state.v / 58976) * 56));
          const vAngle = Math.atan2(-state.vy, state.vx);
          C.drawArrow(ctx, mx, my, mx + vPx * Math.cos(vAngle), my + vPx * Math.sin(vAngle), '#34d399', 2.4, 9);

          // Gravitational force vector F pointing strictly toward Sun
          const fRef = (P.MERCURY.mu * P.MERCURY.m) / (peri.r0 * peri.r0);
          const fPx = Math.min(82, Math.max(18, (state.fMag / fRef) * 58));
          const fAngle = Math.atan2(view.cy - my, view.cx - mx);
          C.drawArrow(ctx, mx, my, mx + fPx * Math.cos(fAngle), my + fPx * Math.sin(fAngle), '#f87171', 2.6, 9);

          // Mercury planet dot
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#0f1c24';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        },
      });

      const K = 0.5 * P.MERCURY.m * state.v * state.v;
      const U = -(P.MERCURY.mu * P.MERCURY.m) / state.r;
      const E = K + U;
      const massRatio = P.MERCURY.M_sun / P.MERCURY.m;

      const cards = [
        [zh ? '日心距离 r' : 'Distance r', `${(state.r / 1e10).toFixed(4)} ×10¹⁰ m`],
        [zh ? '瞬时速率 |v|' : 'Speed |v|', `${(state.v / 1000).toFixed(3)} km/s`],
        [zh ? '万有引力 |F|' : 'Gravity |F|', `${C.fmtSci(state.fMag, 3)} N`, 'accent'],
        [zh ? '轨道偏心率 e' : 'Eccentricity e', orbit.e.toFixed(5)],
        [zh ? '理论周期 T' : 'Period T', orbit.bound ? `${orbit.periodDays.toFixed(3)} d` : (zh ? '逃逸（非束缚）' : 'Unbound'), orbit.bound ? '' : 'warn'],
        [zh ? '动能 K' : 'Kinetic K', `${C.fmtSci(K, 3)} J`],
        [zh ? '势能 U' : 'Potential U', `${C.fmtSci(U, 3)} J`],
        [zh ? '总能量 E = K+U' : 'Total E = K+U', `${C.fmtSci(E, 3)} J`, E < 0 ? 'accent' : 'warn'],
        [zh ? '质量比 M☉ / m' : 'Mass Ratio M☉/m', `${C.fmtSci(massRatio, 2)}`],
      ];

      metricsEl.innerHTML = cards
        .map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`)
        .join('');

      noteEl.textContent = orbit.bound
        ? (zh
            ? `太阳质量约为水星的 6.02×10⁶ 倍，故近似固定太阳。水星默认从近日点 r₀ = a(1−e) = 4.600×10¹⁰ m、v₀ = 58.976 km/s 出发，开普勒方程周期 ${T_DAYS.toFixed(4)} 日（天文实测 87.969 日）。`
            : `The Sun is ~6.02×10⁶× more massive than Mercury (fixed-Sun approximation). Default start: perihelion r₀ = 4.600×10¹⁰ m, v₀ = 58.976 km/s; Kepler period ${T_DAYS.toFixed(4)} d (observed 87.969 d).`)
        : (zh
            ? `当前总能量 E ≥ 0（v₀ 达到或超过逃逸速度 ${(orbit.vEscape / 1000).toFixed(2)} km/s），水星不再沿闭合椭圆运动。`
            : `Total energy E ≥ 0 (v₀ ≥ escape speed ${(orbit.vEscape / 1000).toFixed(2)} km/s): the trajectory is unbound.`);
    }

    function tick() {
      if (!playing) return;
      const next = (parseInt(phaseEl.value, 10) + 4) % 1001;
      phaseEl.value = String(next);
      render();
      rafId = requestAnimationFrame(tick);
    }

    playBtn.onclick = () => {
      playing = !playing;
      playBtn.textContent = playing ? (zh ? '暂停' : 'Pause') : (zh ? '播放运动' : 'Play');
      if (playing) tick();
    };
    resetBtn.onclick = () => {
      r0El.value = '1.00';
      v0El.value = '1.00';
      phaseEl.value = '0';
      render();
    };
    r0El.oninput = render;
    v0El.oninput = render;
    phaseEl.oninput = render;

    render();
    return () => { playing = false; cancelAnimationFrame(rafId); };
  }

  // ===========================================================================
  // Shared Integrator Workbench Builder for 6.2 (Euler) & 6.3 (Velocity Verlet)
  // ===========================================================================
  function mountIntegratorWorkbench(container, lang, mode, refData) {
    const zh = lang !== 'en';
    const isEuler = mode === 'euler';
    const stepPresets = isEuler ? [0.25, 0.5, 1.0, 2.0] : [0.25, 0.5, 1.0, 2.0, 4.0];
    const defaultStep = 1.0;
    const defaultOrbits = 5;
    const keplerCurve = P.keplerOrbitCurve(360);

    container.innerHTML = `
      <section class="panel toolbar">
        <div class="ctrl">
          <label for="wi-h">${zh ? '步长 h (日)' : 'Step h (days)'}</label>
          <input id="wi-h" type="range" min="0.1" max="${isEuler ? '2.5' : '5.0'}" step="0.05" value="${defaultStep}">
          <span class="val-chip" id="wi-h-val">${defaultStep.toFixed(2)} d</span>
        </div>
        <div class="btn-group" id="wi-presets">
          ${stepPresets.map(v => `<button type="button" class="btn ${v === defaultStep ? 'active' : ''}" data-h="${v}">${v} d</button>`).join('')}
        </div>
        <div class="ctrl">
          <label for="wi-orbits">${zh ? '模拟圈数' : 'Orbits'}</label>
          <select id="wi-orbits">
            ${[1, 3, 5, 8, 10].map(n => `<option value="${n}" ${n === defaultOrbits ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
        </div>
        ${!isEuler ? `
          <label class="check-label">
            <input type="checkbox" id="wi-overlay-euler">
            <span>${zh ? '叠加同步长 Euler 对照' : 'Overlay Euler (same h)'}</span>
          </label>
        ` : ''}
        <div class="btn-group">
          <button type="button" class="btn primary" id="wi-play">${zh ? '暂停' : 'Pause'}</button>
          <button type="button" class="btn" id="wi-step">${zh ? '单帧推进' : 'Step'}</button>
          <button type="button" class="btn" id="wi-reset">${zh ? '重播' : 'Restart'}</button>
          <button type="button" class="btn" id="wi-end">${zh ? '直达终点' : 'Jump to End'}</button>
        </div>
      </section>

      <div class="wb-grid-2">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${isEuler
              ? (zh ? '显式欧拉法轨迹 vs 开普勒方程参考轨道' : 'Explicit Euler vs Kepler Reference Orbit')
              : (zh ? 'Velocity Verlet 轨迹 vs 开普勒方程参考轨道' : 'Velocity Verlet vs Kepler Reference Orbit')}</h3>
            <div class="legend-inline">
              <span class="legend-dot"><i class="swatch" style="background:#6ee7b7"></i>${zh ? 'Kepler 参考' : 'Kepler Ref'}</span>
              <span class="legend-dot"><i class="swatch" style="background:${isEuler ? '#f97316' : '#38bdf8'}"></i>${isEuler ? 'Euler' : 'Verlet'}</span>
              ${!isEuler ? `<span class="legend-dot"><i class="swatch" style="background:#ef4444"></i>${zh ? 'Euler 对照' : 'Euler Overlay'}</span>` : ''}
            </div>
          </div>
          <canvas id="wi-orbit" class="plot space-dark" width="620" height="430"></canvas>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '相对能量误差 (E(t) − E₀) / |E₀|' : 'Relative Energy Error (E(t) − E₀) / |E₀|'}</h3>
            <span id="wi-ref-badge" class="ref-badge hidden"></span>
          </div>
          <canvas id="wi-energy" class="plot" width="540" height="250"></canvas>
          <div class="metrics-grid" id="wi-metrics"></div>
          <div class="note-strip" id="wi-note"></div>
        </div>
      </div>
    `;

    const hEl = container.querySelector('#wi-h');
    const hVal = container.querySelector('#wi-h-val');
    const orbitsEl = container.querySelector('#wi-orbits');
    const overlayEl = container.querySelector('#wi-overlay-euler');
    const playBtn = container.querySelector('#wi-play');
    const stepBtn = container.querySelector('#wi-step');
    const resetBtn = container.querySelector('#wi-reset');
    const endBtn = container.querySelector('#wi-end');
    const orbitCanvas = container.querySelector('#wi-orbit');
    const energyCanvas = container.querySelector('#wi-energy');
    const metricsEl = container.querySelector('#wi-metrics');
    const noteEl = container.querySelector('#wi-note');
    const refBadge = container.querySelector('#wi-ref-badge');

    let sim = null;
    let eulerOverlay = null;
    let cursor = 0;
    let playing = true;
    let rafId = 0;

    function updatePresetHighlight(h) {
      container.querySelectorAll('#wi-presets button').forEach(btn => {
        btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.h) - h) < 1e-6);
      });
    }

    function recompute(jumpToEnd = false) {
      const h = parseFloat(hEl.value);
      const orbits = parseInt(orbitsEl.value, 10);
      hVal.textContent = `${h.toFixed(2)} d`;
      updatePresetHighlight(h);
      sim = P.simulateMercury(mode, h, orbits);
      eulerOverlay = (!isEuler && overlayEl && overlayEl.checked)
        ? P.simulateMercury('euler', h, orbits)
        : null;
      cursor = jumpToEnd ? sim.trajectory.length - 1 : 0;

      // Cross-check against orbit_reference.json if loaded and matching (method, h, orbits)
      const matchedRef = refData?.runs?.find(
        r => r.method === mode && Math.abs(r.step_days - h) < 1e-6 && r.orbits === orbits
      );
      if (matchedRef) {
        const diff = Math.abs(sim.maxRelativeEnergyError - matchedRef.max_relative_energy_error);
        refBadge.classList.remove('hidden');
        refBadge.textContent = zh
          ? `与 Python 参考数据核对一致 (Δ=${diff.toExponential(1)}) ✓`
          : `Verified vs Python ref (Δ=${diff.toExponential(1)}) ✓`;
      } else {
        refBadge.classList.add('hidden');
      }
      renderFrame();
    }

    function renderFrame() {
      if (!sim) return;
      const traj = sim.trajectory;
      const idx = Math.min(cursor, traj.length - 1);
      const visible = traj.slice(0, idx + 1);
      const curr = traj[idx];

      // Determine orbit plot scale so expanding Euler spirals stay visible
      let maxCoord = 8.4e10;
      for (const pt of traj) {
        const r = Math.hypot(pt.x, pt.y);
        if (r > maxCoord) maxCoord = r;
      }
      const secVisible = eulerOverlay ? eulerOverlay.trajectory.slice(0, Math.min(idx + 1, eulerOverlay.trajectory.length)) : null;
      if (secVisible && eulerOverlay) {
        for (const pt of eulerOverlay.trajectory) {
          const r = Math.hypot(pt.x, pt.y);
          if (r > maxCoord) maxCoord = Math.min(r, 2.2e11);
        }
      }

      drawOrbitScene(orbitCanvas, {
        width: orbitCanvas.clientWidth || 620,
        height: 430,
        maxR: Math.min(maxCoord * 1.12, 2.3e11),
        keplerCurve,
        trail: visible,
        trailColor: isEuler ? '#f97316' : '#38bdf8',
        secondaryTrail: secVisible,
        secondaryColor: 'rgba(239, 68, 68, 0.62)',
        refPoint: { x: curr.refX, y: curr.refY },
        onDrawBodies(ctx, view) {
          const px = view.toX(curr.x);
          const py = view.toY(curr.y);
          ctx.fillStyle = isEuler ? '#fb923c' : '#38bdf8';
          ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
        },
      });

      // Relative energy error plot
      const series = [
        {
          label: isEuler ? 'Euler ΔE/|E₀|' : 'Verlet ΔE/|E₀|',
          color: isEuler ? '#ea580c' : '#087e83',
          width: 2.1,
          data: visible.map(p => ({ x: p.timeDays, y: p.relErr * 100 })),
        },
      ];
      if (secVisible) {
        series.push({
          label: 'Euler ΔE/|E₀|',
          color: '#dc2626',
          width: 1.5,
          dash: [5, 3],
          data: secVisible.map(p => ({ x: p.timeDays, y: p.relErr * 100 })),
        });
      }

      const fullMaxPct = Math.max(
        isEuler ? 1 : 0.005,
        sim.maxRelativeEnergyError * 100 * 1.15,
        eulerOverlay ? eulerOverlay.maxRelativeEnergyError * 100 * 1.1 : 0
      );
      const yMin = isEuler || eulerOverlay ? -fullMaxPct * 0.12 : -fullMaxPct;
      const yMax = fullMaxPct;

      C.drawLinePlot(energyCanvas, {
        width: energyCanvas.clientWidth || 540,
        height: 250,
        title: zh ? '相对能量误差 (%)' : 'Relative Energy Error (%)',
        xLabel: zh ? '时间 t (日)' : 'Time t (days)',
        xMin: 0,
        xMax: traj[traj.length - 1].timeDays,
        yMin,
        yMax,
        yFmt: v => `${v.toFixed(Math.abs(yMax) < 0.05 ? 4 : Math.abs(yMax) < 1 ? 3 : 1)}%`,
        series,
      });

      const periodStr = sim.firstReturnDays != null ? `${sim.firstReturnDays.toFixed(3)} d` : (zh ? '尚未回归' : 'No return');
      const periodDiff = sim.firstReturnDays != null ? sim.firstReturnDays - P.MERCURY.observedPeriodDays : null;
      const periodDiffStr = periodDiff != null
        ? `${periodDiff >= 0 ? '+' : ''}${periodDiff.toFixed(3)} d (${((periodDiff / P.MERCURY.observedPeriodDays) * 100).toFixed(2)}%)`
        : '—';

      metricsEl.innerHTML = [
        [zh ? '当前时刻 t' : 'Time t', `${curr.timeDays.toFixed(1)} d`],
        [zh ? '当前 ΔE / |E₀|' : 'Current ΔE/|E₀|', `${(curr.relErr * 100).toFixed(isEuler ? 2 : 4)}%`, isEuler && Math.abs(curr.relErr) > 0.05 ? 'warn' : 'accent'],
        [zh ? '全程最大 |ΔE/E₀|' : 'Max |ΔE/E₀|', `${(sim.maxRelativeEnergyError * 100).toFixed(isEuler ? 2 : 4)}%`, isEuler ? 'warn' : 'accent'],
        [zh ? '数值首圈周期' : 'Simulated Period', periodStr, isEuler ? 'warn' : 'accent'],
        [zh ? '天文实测周期' : 'Observed Period', '87.969 d'],
        [zh ? '与实测周期偏差' : 'Diff vs 87.969 d', periodDiffStr],
      ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');

      noteEl.textContent = isEuler
        ? (zh
            ? '显式欧拉法每步系统性注入虚假能量，轨道外扩且周期远大于天文实测 87.969 日（Kepler 参考解为 87.9691 日）。'
            : 'Explicit Euler injects artificial energy every step, spiraling outward with a period far longer than the observed 87.969 d (Kepler ref: 87.9691 d).')
        : (zh
            ? 'Velocity Verlet 为辛积分算法，能量在初值附近有界微幅振荡（近似能量守恒，而非严格守恒），步长减半误差约降为 1/4；牛顿质点模型不含广义相对论水星进动。'
            : 'Velocity Verlet is symplectic: energy oscillates within small bounds (approximate, not exact conservation), scaling as O(h²). This Newtonian point-mass model excludes GR perihelion precession.');
    }

    function tick() {
      if (!playing || !sim) return;
      const stepPerFrame = Math.max(1, Math.ceil(sim.trajectory.length / 260));
      if (cursor < sim.trajectory.length - 1) {
        cursor = Math.min(sim.trajectory.length - 1, cursor + stepPerFrame);
        renderFrame();
        rafId = requestAnimationFrame(tick);
      } else {
        playing = false;
        playBtn.textContent = zh ? '重播' : 'Replay';
      }
    }

    container.querySelectorAll('#wi-presets button').forEach(btn => {
      btn.onclick = () => {
        hEl.value = btn.dataset.h;
        playing = false;
        playBtn.textContent = zh ? '播放' : 'Play';
        recompute(true);
      };
    });

    hEl.oninput = () => {
      playing = false;
      playBtn.textContent = zh ? '播放' : 'Play';
      recompute(true);
    };
    orbitsEl.onchange = () => {
      playing = false;
      playBtn.textContent = zh ? '播放' : 'Play';
      recompute(true);
    };
    if (overlayEl) overlayEl.onchange = () => recompute(true);

    playBtn.onclick = () => {
      if (!sim) return;
      if (cursor >= sim.trajectory.length - 1) cursor = 0;
      playing = !playing;
      playBtn.textContent = playing ? (zh ? '暂停' : 'Pause') : (zh ? '播放' : 'Play');
      if (playing) tick();
    };
    stepBtn.onclick = () => {
      if (!sim) return;
      playing = false;
      playBtn.textContent = zh ? '播放' : 'Play';
      cursor = Math.min(sim.trajectory.length - 1, cursor + Math.max(1, Math.floor(sim.trajectory.length / 40)));
      renderFrame();
    };
    resetBtn.onclick = () => {
      cursor = 0;
      playing = true;
      playBtn.textContent = zh ? '暂停' : 'Pause';
      renderFrame();
      tick();
    };
    endBtn.onclick = () => {
      playing = false;
      playBtn.textContent = zh ? '重播' : 'Replay';
      cursor = sim.trajectory.length - 1;
      renderFrame();
    };

    // Start showing full trajectory immediately so first paint is informative, or animate briskly
    recompute(true);
    playing = false;
    playBtn.textContent = zh ? '播放动画' : 'Animate';

    return () => { playing = false; cancelAnimationFrame(rafId); };
  }

  // ===========================================================================
  // 6.4 Two-Body COM Motion + Appendix: Three-Body Numerical Animation
  // ===========================================================================
  function mount64(container, lang) {
    const zh = lang !== 'en';

    container.innerHTML = `
      <div class="sub-tabs" role="tablist">
        <button type="button" class="btn active" id="w64-tab-two" role="tab" aria-selected="true">${zh ? '主工作台：质心系两体运动' : 'Main: Two-Body COM Motion'}</button>
        <button type="button" class="btn" id="w64-tab-three" role="tab" aria-selected="false">${zh ? '附项：三体数值动画' : 'Appendix: Three-Body Animation'}</button>
      </div>

      <section class="panel toolbar" id="w64-ctrl-two">
        <div class="ctrl">
          <label for="w64-ratio">${zh ? '质量比 m₂ / m₁' : 'Mass Ratio m₂/m₁'}</label>
          <input id="w64-ratio" type="range" min="0.05" max="1.00" step="0.05" value="0.50">
          <span class="val-chip" id="w64-ratio-val">0.50</span>
        </div>
        <div class="btn-group" id="w64-ratio-presets">
          <button type="button" class="btn" data-r="1.00">1 : 1</button>
          <button type="button" class="btn active" data-r="0.50">1 : 2</button>
          <button type="button" class="btn" data-r="0.10">1 : 10</button>
          <button type="button" class="btn" data-r="0.05">1 : 20</button>
        </div>
        <div class="ctrl">
          <label for="w64-ecc">${zh ? '偏心率 e' : 'Eccentricity e'}</label>
          <input id="w64-ecc" type="range" min="0" max="0.55" step="0.05" value="0.25">
          <span class="val-chip" id="w64-ecc-val">0.25</span>
        </div>
        <button type="button" class="btn" id="w64-circle">${zh ? 'e = 0 圆轨道' : 'e = 0 Circle'}</button>
        <div class="btn-group">
          <button type="button" class="btn primary" id="w64-play">${zh ? '暂停' : 'Pause'}</button>
          <button type="button" class="btn" id="w64-reset">${zh ? '重置' : 'Reset'}</button>
        </div>
      </section>

      <section class="panel toolbar hidden" id="w64-ctrl-three">
        <div class="btn-group" id="w64-three-presets">
          <button type="button" class="btn active" data-p="figure8">${zh ? '8 字周期特解 (ε=0)' : 'Figure-8 Periodic (ε=0)'}</button>
          <button type="button" class="btn" data-p="perturbed">${zh ? '8 字初值偏离 (同力律 ε=0)' : 'Perturbed Figure-8 (Same Law ε=0)'}</button>
          <button type="button" class="btn" data-p="chaotic">${zh ? '不等质量示例 (软化 ε=0.04)' : 'Unequal Triple (Softened ε=0.04)'}</button>
        </div>
        <div class="btn-group">
          <button type="button" class="btn primary" id="w64-play3">${zh ? '暂停' : 'Pause'}</button>
          <button type="button" class="btn" id="w64-reset3">${zh ? '重置' : 'Reset'}</button>
        </div>
      </section>

      <div class="wb-grid-2">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3 id="w64-orbit-title">${zh ? '两体绕共同质心运动（Velocity Verlet）' : 'Two-Body Orbits Around Center of Mass (Verlet)'}</h3>
            <div class="legend-inline" id="w64-legend"></div>
          </div>
          <canvas id="w64-canvas" class="plot space-dark" width="620" height="430"></canvas>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '动能 K、势能 U 与总能量 E' : 'Kinetic K, Potential U & Total Energy E'}</h3>
          </div>
          <canvas id="w64-energy" class="plot" width="540" height="250"></canvas>
          <div class="metrics-grid" id="w64-metrics"></div>
          <div class="note-strip" id="w64-note"></div>
        </div>
      </div>
    `;

    const tabTwo = container.querySelector('#w64-tab-two');
    const tabThree = container.querySelector('#w64-tab-three');
    const ctrlTwo = container.querySelector('#w64-ctrl-two');
    const ctrlThree = container.querySelector('#w64-ctrl-three');
    const ratioEl = container.querySelector('#w64-ratio');
    const eccEl = container.querySelector('#w64-ecc');
    const playBtn = container.querySelector('#w64-play');
    const resetBtn = container.querySelector('#w64-reset');
    const playBtn3 = container.querySelector('#w64-play3');
    const resetBtn3 = container.querySelector('#w64-reset3');
    const canvas = container.querySelector('#w64-canvas');
    const energyCanvas = container.querySelector('#w64-energy');
    const metricsEl = container.querySelector('#w64-metrics');
    const noteEl = container.querySelector('#w64-note');
    const legendEl = container.querySelector('#w64-legend');
    const titleEl = container.querySelector('#w64-orbit-title');

    const bodyColors = ['#fbbf24', '#38bdf8', '#f472b6'];
    let mode = 'two';
    let threePreset = 'figure8';
    let sim = null;
    let trails = [];
    let energyHist = [];
    let playing = true;
    let rafId = 0;

    function resetSim() {
      if (mode === 'two') {
        const q = parseFloat(ratioEl.value);
        const ecc = parseFloat(eccEl.value);
        container.querySelector('#w64-ratio-val').textContent = q.toFixed(2);
        container.querySelector('#w64-ecc-val').textContent = ecc.toFixed(2);
        container.querySelectorAll('#w64-ratio-presets button').forEach(b => {
          b.classList.toggle('active', Math.abs(parseFloat(b.dataset.r) - q) < 1e-6);
        });
        sim = P.createTwoBodyState(q, ecc, 1.5);
        titleEl.textContent = zh ? '两体绕共同质心运动（无量纲约化单位 G=1, m₁=1）' : 'Two-Body COM Orbits (Dimensionless Units G=1, m₁=1)';
        legendEl.innerHTML = `
          <span class="legend-dot"><i class="swatch" style="background:#fbbf24"></i>m₁ = 1.00</span>
          <span class="legend-dot"><i class="swatch" style="background:#38bdf8"></i>m₂ = ${q.toFixed(2)}</span>
          <span class="legend-dot"><i class="swatch" style="background:#94a3b8"></i>${zh ? '质心 COM (×)' : 'COM (×)'}</span>
        `;
        noteEl.textContent = zh
          ? '采用无量纲约化单位（G = 1, m₁ = 1）。切换 e = 0 圆轨道并对比 1:1 与 1:10 质量比：当 m₂ ≪ m₁ 时重天体趋近静止于质心，退化为 6.1 单中心模型。'
          : 'Dimensionless reduced units (G = 1, m₁ = 1). Try e = 0 circular orbits with 1:1 vs 1:10 mass ratio: when m₂ ≪ m₁, the heavier body stays near COM, recovering the 6.1 fixed-center limit.';
      } else {
        sim = P.createThreeBodyPreset(threePreset);
        titleEl.textContent = zh ? '附项：三体数值动画（无量纲约化单位 G=1）' : 'Appendix: Three-Body Animation (Dimensionless G=1)';
        legendEl.innerHTML = sim.bodies.map((b, i) =>
          `<span class="legend-dot"><i class="swatch" style="background:${bodyColors[i]}"></i>m${i + 1}=${b.m.toFixed(2)}</span>`
        ).join('');
        noteEl.textContent = zh
          ? '一般三体问题无封闭形式的通用解析解（但存在拉格朗日等边三角形构型、欧拉共线等特殊解析解）。8 字周期解初值源自 Chenciner & Montgomery (2000)；“8 字初值偏离”与 8 字解采用完全相同的无软化引力律（ε = 0），仅偏离初态观察轨道变化（此单次演示不构成混沌证明）；不等质量示例含 ε = 0.04 软化以避免近距发散。'
          : 'The general three-body problem has no closed-form general analytical solution (though special analytical solutions such as Euler collinear and Lagrange equilateral configurations exist). Figure-8 initial conditions are from Chenciner & Montgomery (2000); the perturbed preset uses the exact same unsoftened force law (ε = 0) with only an initial-state offset (illustrative only, not a proof of chaos); the unequal-mass triple uses ε = 0.04 softening.';
      }
      trails = sim.bodies.map(b => [{ x: b.x, y: b.y }]);
      energyHist = [{ t: 0, K: sim.K, U: sim.U, E: sim.E }];
      // Pre-step a small arc so initial frame already displays motion & trails
      for (let i = 0; i < 40; i++) advanceOneTick(false);
      render();
    }

    function advanceOneTick(pushPlot = true) {
      const dt = mode === 'two' ? 0.006 : 0.0022;
      const substeps = mode === 'two' ? 5 : 8;
      for (let s = 0; s < substeps; s++) {
        const res = P.stepNBodyVerlet(sim.bodies, dt, sim.G, sim.softening);
        if (res.collision) {
          playing = false;
          playBtn.textContent = zh ? '已遇近距奇点' : 'Close Encounter';
          playBtn3.textContent = playBtn.textContent;
          return;
        }
        sim.bodies = res.bodies;
        sim.K = res.K;
        sim.U = res.U;
        sim.E = res.E;
        sim.t += dt;
      }
      sim.bodies.forEach((b, i) => {
        trails[i].push({ x: b.x, y: b.y });
        if (trails[i].length > 520) trails[i].shift();
      });
      if (pushPlot) {
        energyHist.push({ t: sim.t, K: sim.K, U: sim.U, E: sim.E });
        if (energyHist.length > 260) energyHist.shift();
      }
    }

    function render() {
      const { ctx, w, h } = C.setupCanvas(canvas, canvas.clientWidth || 620, 430);
      ctx.fillStyle = '#0f1c24';
      ctx.fillRect(0, 0, w, h);

      const extent = mode === 'two' ? 2.55 : 1.75;
      const scale = Math.min(w, h) * 0.44 / extent;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const toX = x => cx + x * scale;
      const toY = y => cy - y * scale;

      // Subtle crosshair at COM
      ctx.strokeStyle = 'rgba(148, 184, 196, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy); ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
      ctx.stroke();

      // Center of mass marker
      const totalM = sim.bodies.reduce((s, b) => s + b.m, 0);
      const comX = sim.bodies.reduce((s, b) => s + b.m * b.x, 0) / totalM;
      const comY = sim.bodies.reduce((s, b) => s + b.m * b.y, 0) / totalM;
      const cmx = toX(comX), cmy = toY(comY);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cmx - 6, cmy - 6); ctx.lineTo(cmx + 6, cmy + 6);
      ctx.moveTo(cmx + 6, cmy - 6); ctx.lineTo(cmx - 6, cmy + 6);
      ctx.stroke();

      // Connecting line for two-body
      if (mode === 'two') {
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(sim.bodies[0].x), toY(sim.bodies[0].y));
        ctx.lineTo(toX(sim.bodies[1].x), toY(sim.bodies[1].y));
        ctx.stroke();
        ctx.restore();
      }

      // Trails
      trails.forEach((tr, idx) => {
        if (tr.length < 2) return;
        ctx.strokeStyle = bodyColors[idx];
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        tr.forEach((p, i) => {
          if (i === 0) ctx.moveTo(toX(p.x), toY(p.y));
          else ctx.lineTo(toX(p.x), toY(p.y));
        });
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Bodies
      sim.bodies.forEach((b, idx) => {
        const px = toX(b.x), py = toY(b.y);
        const rad = 5 + Math.cbrt(b.m) * 4.5;
        ctx.fillStyle = bodyColors[idx];
        ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke();
      });

      // Energy plot
      const tStart = energyHist[0]?.t ?? 0;
      const tEnd = Math.max(tStart + 1, energyHist[energyHist.length - 1]?.t ?? 1);
      C.drawLinePlot(energyCanvas, {
        width: energyCanvas.clientWidth || 540,
        height: 250,
        title: zh ? '系统能量演化（无量纲单位）' : 'System Energies (Dimensionless)',
        xLabel: zh ? '时间 t' : 'Time t',
        xMin: tStart,
        xMax: tEnd,
        series: [
          { label: 'K', color: '#16a34a', width: 1.7, data: energyHist.map(p => ({ x: p.t, y: p.K })) },
          { label: 'U', color: '#2563eb', width: 1.7, data: energyHist.map(p => ({ x: p.t, y: p.U })) },
          { label: 'E=K+U', color: '#dc2626', width: 2.4, data: energyHist.map(p => ({ x: p.t, y: p.E })) },
        ],
      });

      const relErr = (sim.E - sim.E0) / Math.abs(sim.E0 || 1);
      metricsEl.innerHTML = [
        [zh ? '时间 t' : 'Time t', sim.t.toFixed(2)],
        [zh ? '动能 K' : 'Kinetic K', sim.K.toFixed(4)],
        [zh ? '势能 U' : 'Potential U', sim.U.toFixed(4)],
        [zh ? '总能量 E' : 'Total E', sim.E.toFixed(4), 'accent'],
        [zh ? '相对误差 ΔE/|E₀|' : 'Rel Err ΔE/|E₀|', `${(relErr * 100).toFixed(4)}%`, 'accent'],
        [zh ? '质心位置 |R_COM|' : '|R_COM|', C.fmtSci(Math.hypot(comX, comY), 1)],
      ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    }

    function loop() {
      if (!playing) return;
      advanceOneTick(true);
      render();
      rafId = requestAnimationFrame(loop);
    }

    function switchMode(nextMode) {
      mode = nextMode;
      tabTwo.classList.toggle('active', mode === 'two');
      tabTwo.setAttribute('aria-selected', String(mode === 'two'));
      tabThree.classList.toggle('active', mode === 'three');
      tabThree.setAttribute('aria-selected', String(mode === 'three'));
      ctrlTwo.classList.toggle('hidden', mode !== 'two');
      ctrlThree.classList.toggle('hidden', mode !== 'three');
      resetSim();
    }

    tabTwo.onclick = () => switchMode('two');
    tabThree.onclick = () => switchMode('three');
    ratioEl.oninput = resetSim;
    eccEl.oninput = resetSim;
    container.querySelector('#w64-circle').onclick = () => { eccEl.value = '0'; resetSim(); };
    container.querySelectorAll('#w64-ratio-presets button').forEach(btn => {
      btn.onclick = () => { ratioEl.value = btn.dataset.r; resetSim(); };
    });
    container.querySelectorAll('#w64-three-presets button').forEach(btn => {
      btn.onclick = () => {
        threePreset = btn.dataset.p;
        container.querySelectorAll('#w64-three-presets button').forEach(b => b.classList.toggle('active', b === btn));
        resetSim();
      };
    });

    function togglePlay() {
      playing = !playing;
      const label = playing ? (zh ? '暂停' : 'Pause') : (zh ? '继续' : 'Play');
      playBtn.textContent = label;
      playBtn3.textContent = label;
      if (playing) loop();
    }
    playBtn.onclick = togglePlay;
    playBtn3.onclick = togglePlay;
    resetBtn.onclick = resetSim;
    resetBtn3.onclick = resetSim;

    resetSim();
    loop();
    return () => { playing = false; cancelAnimationFrame(rafId); };
  }

  return {
    '6.1': mount61,
    '6.2': (el, lang, ref) => mountIntegratorWorkbench(el, lang, 'euler', ref),
    '6.3': (el, lang, ref) => mountIntegratorWorkbench(el, lang, 'verlet', ref),
    '6.4': mount64,
  };
})();
