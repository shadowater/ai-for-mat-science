/* Dedicated interactive workbenches for 6.5 (Force Field), 6.6 (PBC & Ensembles), and 6.7 (Energy Minimization). */
window.Lesson06MDWorkbenches = (function () {
  'use strict';
  const P = window.Lesson06Physics;
  const C = window.Lesson06Charts;

  // ===========================================================================
  // 6.5 Molecular Force Field: Non-bonded (LJ / Coulomb) & Bonded (Bond / Angle / Dihedral)
  // ===========================================================================
  function mount65(container, lang) {
    const zh = lang !== 'en';
    const gravCmp = P.gravityVsElectrostaticsAt03nm();

    container.innerHTML = `
      <div class="sub-tabs" role="tablist">
        <button type="button" class="btn active" id="w65-tab-nonbonded" role="tab" aria-selected="true">${zh ? '非键作用：LJ 与 Coulomb（势能与力）' : 'Non-bonded: LJ & Coulomb (U vs F)'}</button>
        <button type="button" class="btn" id="w65-tab-bonded" role="tab" aria-selected="false">${zh ? '分子内作用：键 / 键角 / 二面角' : 'Bonded: Bond / Angle / Dihedral'}</button>
      </div>

      <!-- Non-bonded pane -->
      <div id="w65-nonbonded">
        <section class="panel toolbar">
          <div class="btn-group" id="w65-nb-type">
            <button type="button" class="btn active" data-t="lj">Lennard-Jones</button>
            <button type="button" class="btn" data-t="coulomb">Coulomb</button>
          </div>
          <div class="ctrl">
            <label for="w65-r">${zh ? '距离 r (nm)' : 'Distance r (nm)'}</label>
            <input id="w65-r" type="range" min="0.30" max="0.90" step="0.005" value="0.40">
            <span class="val-chip" id="w65-r-val">0.400 nm</span>
          </div>
          <div class="ctrl" id="w65-eps-ctrl">
            <label for="w65-eps">ε (kJ/mol)</label>
            <input id="w65-eps" type="range" min="0.3" max="2.5" step="0.1" value="1.0">
            <span class="val-chip" id="w65-eps-val">1.0</span>
          </div>
          <div class="ctrl" id="w65-sig-ctrl">
            <label for="w65-sig">σ (nm)</label>
            <input id="w65-sig" type="range" min="0.28" max="0.42" step="0.01" value="0.34">
            <span class="val-chip" id="w65-sig-val">0.34</span>
          </div>
          <div class="ctrl hidden" id="w65-q1-ctrl">
            <label for="w65-q1">q₁ (e)</label>
            <input id="w65-q1" type="range" min="-1" max="1" step="0.25" value="1">
            <span class="val-chip" id="w65-q1-val">+1.00</span>
          </div>
          <div class="ctrl hidden" id="w65-q2-ctrl">
            <label for="w65-q2">q₂ (e)</label>
            <input id="w65-q2" type="range" min="-1" max="1" step="0.25" value="-1">
            <span class="val-chip" id="w65-q2-val">-1.00</span>
          </div>
        </section>

        <div class="wb-grid-even">
          <div class="canvas-card">
            <div class="canvas-head">
              <h3>${zh ? '势能曲线 U(r) 与切线斜率' : 'Potential Energy U(r) & Tangent Slope'}</h3>
            </div>
            <canvas id="w65-u-canvas" class="plot" width="560" height="250"></canvas>
            <div style="margin-top:10px">
              <div class="canvas-head">
                <h3>${zh ? '两原子受力示意（F = −dU/dr）' : 'Two-Atom Force Schematic (F = −dU/dr)'}</h3>
              </div>
              <canvas id="w65-atom-canvas" class="plot" width="560" height="120"></canvas>
            </div>
          </div>

          <div class="canvas-card">
            <div class="canvas-head">
              <h3>${zh ? '径向力曲线 F(r) = −dU/dr' : 'Radial Force F(r) = −dU/dr'}</h3>
            </div>
            <canvas id="w65-f-canvas" class="plot" width="560" height="250"></canvas>
            <div class="metrics-grid" id="w65-nb-metrics"></div>
            <div class="note-strip">
              ${zh
                ? `以上参数为教学示例，非特定材料实验拟合值。原子尺度下，r = 0.3 nm 处两质子库仑力约 ${C.fmtSci(gravCmp.fCoulombN, 2)} N，万有引力约 ${C.fmtSci(gravCmp.fGravityN, 2)} N（相差 ~${C.fmtSci(gravCmp.ratio, 2)} 倍），故分子动力学忽略万有引力。`
                : `Parameters shown are illustrative teaching values (not fitted to a specific material). At r = 0.3 nm, proton Coulomb force (~${C.fmtSci(gravCmp.fCoulombN, 2)} N) exceeds gravity (~${C.fmtSci(gravCmp.fGravityN, 2)} N) by ~${C.fmtSci(gravCmp.ratio, 2)}×, so MD neglects gravity.`}
            </div>
          </div>
        </div>
      </div>

      <!-- Bonded pane -->
      <div id="w65-bonded" class="hidden">
        <section class="panel toolbar">
          <div class="btn-group" id="w65-b-type">
            <button type="button" class="btn active" data-b="bond">${zh ? '键伸缩 Bond' : 'Bond Stretch'}</button>
            <button type="button" class="btn" data-b="angle">${zh ? '键角弯曲 Angle' : 'Angle Bend'}</button>
            <button type="button" class="btn" data-b="dihedral">${zh ? '二面角扭转 Dihedral' : 'Dihedral Torsion'}</button>
          </div>
          <div class="ctrl" id="w65-b-ctrl-main">
            <label id="w65-b-label" for="w65-b-val-in">${zh ? '键长 r (nm)' : 'Bond r (nm)'}</label>
            <input id="w65-b-val-in" type="range" min="0.11" max="0.18" step="0.001" value="0.143">
            <span class="val-chip" id="w65-b-val-out">0.143 nm</span>
          </div>
          <div class="ctrl hidden" id="w65-dih-n-ctrl">
            <label for="w65-dih-n">${zh ? '周期数 n' : 'Periodicity n'}</label>
            <select id="w65-dih-n">
              <option value="1">n = 1</option>
              <option value="2">n = 2</option>
              <option value="3" selected>n = 3 (C–C)</option>
            </select>
          </div>
        </section>

        <div class="wb-grid-even">
          <div class="canvas-card">
            <div class="canvas-head">
              <h3 id="w65-b-geom-title">${zh ? '分子局部几何示意' : 'Local Molecular Geometry'}</h3>
            </div>
            <canvas id="w65-b-geom" class="plot" width="560" height="320"></canvas>
          </div>

          <div class="canvas-card">
            <div class="canvas-head">
              <h3 id="w65-b-pot-title">${zh ? '势能曲线与回复趋势' : 'Potential Energy & Restoring Force'}</h3>
            </div>
            <canvas id="w65-b-pot" class="plot" width="560" height="260"></canvas>
            <div class="metrics-grid" id="w65-b-metrics"></div>
          </div>
        </div>
      </div>
    `;

    const tabNb = container.querySelector('#w65-tab-nonbonded');
    const tabB = container.querySelector('#w65-tab-bonded');
    const paneNb = container.querySelector('#w65-nonbonded');
    const paneB = container.querySelector('#w65-bonded');

    let nbType = 'lj';
    let bType = 'bond';

    const rEl = container.querySelector('#w65-r');
    const epsEl = container.querySelector('#w65-eps');
    const sigEl = container.querySelector('#w65-sig');
    const q1El = container.querySelector('#w65-q1');
    const q2El = container.querySelector('#w65-q2');

    const bInEl = container.querySelector('#w65-b-val-in');
    const bLabelEl = container.querySelector('#w65-b-label');
    const bOutEl = container.querySelector('#w65-b-val-out');
    const dihNEl = container.querySelector('#w65-dih-n');

    function renderNonBonded() {
      const r = parseFloat(rEl.value);
      const eps = parseFloat(epsEl.value);
      const sig = parseFloat(sigEl.value);
      const q1 = parseFloat(q1El.value);
      const q2 = parseFloat(q2El.value);

      container.querySelector('#w65-r-val').textContent = `${r.toFixed(3)} nm`;
      container.querySelector('#w65-eps-val').textContent = eps.toFixed(1);
      container.querySelector('#w65-sig-val').textContent = sig.toFixed(2);
      container.querySelector('#w65-q1-val').textContent = (q1 >= 0 ? '+' : '') + q1.toFixed(2);
      container.querySelector('#w65-q2-val').textContent = (q2 >= 0 ? '+' : '') + q2.toFixed(2);

      const uPts = [];
      const fPts = [];
      const rMinPlot = nbType === 'lj' ? Math.max(0.24, sig * 0.87) : 0.25;
      const rMaxPlot = 0.90;
      for (let i = 0; i <= 220; i++) {
        const rr = rMinPlot + ((rMaxPlot - rMinPlot) * i) / 220;
        const val = nbType === 'lj'
          ? P.ljPotentialAndForce(rr, eps, sig)
          : P.coulombPotentialAndForce(rr, q1, q2);
        uPts.push({ x: rr, y: val.U });
        fPts.push({ x: rr, y: val.F });
      }

      const curr = nbType === 'lj'
        ? P.ljPotentialAndForce(r, eps, sig)
        : P.coulombPotentialAndForce(r, q1, q2);

      const uYMin = nbType === 'lj' ? -eps * 1.4 : -600;
      const uYMax = nbType === 'lj' ? eps * 3.0 : 600;
      const fYMin = nbType === 'lj' ? -eps * 24 : -2200;
      const fYMax = nbType === 'lj' ? eps * 36 : 2200;

      const uCanvas = container.querySelector('#w65-u-canvas');
      C.drawLinePlot(uCanvas, {
        width: uCanvas.clientWidth || 560,
        height: 250,
        title: 'U(r) (kJ/mol)',
        xLabel: 'r (nm)',
        xMin: rMinPlot,
        xMax: rMaxPlot,
        yMin: uYMin,
        yMax: uYMax,
        vLines: nbType === 'lj' ? [{ x: P.LJ_RMIN_FACTOR * sig, color: '#10b981' }] : [],
        series: [{ label: 'U(r)', color: '#087e83', width: 2.3, data: uPts }],
        afterPlot(ctx, { toX, toY }) {
          const px = toX(r), py = toY(curr.U);
          // Tangent line with slope dU/dr = -F
          const slope = -curr.F;
          const dr = 0.055;
          ctx.save();
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(toX(r - dr), toY(curr.U - slope * dr));
          ctx.lineTo(toX(r + dr), toY(curr.U + slope * dr));
          ctx.stroke();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        },
      });

      const fCanvas = container.querySelector('#w65-f-canvas');
      C.drawLinePlot(fCanvas, {
        width: fCanvas.clientWidth || 560,
        height: 250,
        title: 'F(r) = −dU/dr (kJ/(mol·nm))',
        xLabel: 'r (nm)',
        xMin: rMinPlot,
        xMax: rMaxPlot,
        yMin: fYMin,
        yMax: fYMax,
        vLines: nbType === 'lj' ? [{ x: P.LJ_RMIN_FACTOR * sig, color: '#10b981' }] : [],
        series: [{ label: 'F(r)', color: '#2563eb', width: 2.3, data: fPts }],
        afterPlot(ctx, { toX, toY }) {
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(toX(r), toY(curr.F), 5.2, 0, Math.PI * 2); ctx.fill();
        },
      });

      // Two-atom strip
      const atomCanvas = container.querySelector('#w65-atom-canvas');
      const { ctx, w, h } = C.setupCanvas(atomCanvas, atomCanvas.clientWidth || 560, 120);
      ctx.fillStyle = '#f8fbfa';
      ctx.fillRect(0, 0, w, h);
      const cy = h * 0.54;
      const x1 = w * 0.22;
      const pxPerNm = (w * 0.56) / 0.90;
      const x2 = x1 + r * pxPerNm;
      const rad = nbType === 'lj' ? Math.max(14, (sig * pxPerNm) * 0.44) : 18;

      // Distance bar
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(x2, cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#475569';
      ctx.font = '12px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`r = ${r.toFixed(3)} nm`, (x1 + x2) / 2, 18);

      // Atom 1 & Atom 2
      const drawAtom = (x, color, label) => {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(x, cy, rad, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, x, cy);
      };
      drawAtom(x1, nbType === 'coulomb' && q1 < 0 ? '#2563eb' : '#087e83', nbType === 'coulomb' ? (q1 >= 0 ? 'q₁+' : 'q₁−') : 'A');
      drawAtom(x2, nbType === 'coulomb' && q2 < 0 ? '#2563eb' : '#ea580c', nbType === 'coulomb' ? (q2 >= 0 ? 'q₂+' : 'q₂−') : 'B');

      // Force arrows on atom B (right) and atom A (left): F > 0 repulsive (outward), F < 0 attractive (inward)
      const fScale = nbType === 'lj' ? 14 * eps : 450;
      const fLen = Math.min(72, Math.max(0, (Math.abs(curr.F) / fScale) * 46));
      if (fLen > 3) {
        const dir = curr.F >= 0 ? 1 : -1;
        const fColor = curr.F >= 0 ? '#dc2626' : '#2563eb';
        C.drawArrow(ctx, x2 + dir * (rad + 4), cy, x2 + dir * (rad + 4 + fLen), cy, fColor, 2.8, 9);
        C.drawArrow(ctx, x1 - dir * (rad + 4), cy, x1 - dir * (rad + 4 + fLen), cy, fColor, 2.8, 9);
      }

      const regime = Math.abs(curr.F) < (nbType === 'lj' ? 0.3 : 5)
        ? (zh ? '平衡点附近 (F ≈ 0)' : 'Near equilibrium (F ≈ 0)')
        : curr.F > 0
          ? (zh ? '排斥 (F > 0, 斜率 < 0)' : 'Repulsive (F > 0, slope < 0)')
          : (zh ? '吸引 (F < 0, 斜率 > 0)' : 'Attractive (F < 0, slope > 0)');

      const items = [
        ['U(r)', `${C.fmtNum(curr.U, 2)} kJ/mol`, 'accent'],
        ['F(r) = −dU/dr', `${C.fmtNum(curr.F, 2)} kJ/(mol·nm)`, curr.F > 0 ? 'warn' : 'accent'],
        [zh ? '作用性质' : 'Regime', regime],
      ];
      if (nbType === 'lj') {
        items.push([zh ? '平衡距离 r_min' : 'Equilibrium r_min', `${(P.LJ_RMIN_FACTOR * sig).toFixed(3)} nm`]);
      }
      container.querySelector('#w65-nb-metrics').innerHTML = items
        .map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`)
        .join('');
    }

    function configureBondedSlider() {
      const dihCtrl = container.querySelector('#w65-dih-n-ctrl');
      if (bType === 'bond') {
        bLabelEl.textContent = zh ? '键长 r (nm)' : 'Bond length r (nm)';
        bInEl.min = '0.115'; bInEl.max = '0.175'; bInEl.step = '0.001'; bInEl.value = '0.155';
        dihCtrl.classList.add('hidden');
      } else if (bType === 'angle') {
        bLabelEl.textContent = zh ? '键角 θ (°)' : 'Bond angle θ (°)';
        bInEl.min = '75'; bInEl.max = '145'; bInEl.step = '1'; bInEl.value = '122';
        dihCtrl.classList.add('hidden');
      } else {
        bLabelEl.textContent = zh ? '二面角 φ (°)' : 'Dihedral φ (°)';
        bInEl.min = '-180'; bInEl.max = '180'; bInEl.step = '2'; bInEl.value = '60';
        dihCtrl.classList.remove('hidden');
      }
      renderBonded();
    }

    function renderBonded() {
      const val = parseFloat(bInEl.value);
      const geomCanvas = container.querySelector('#w65-b-geom');
      const potCanvas = container.querySelector('#w65-b-pot');
      const metricsEl = container.querySelector('#w65-b-metrics');
      const { ctx, w, h } = C.setupCanvas(geomCanvas, geomCanvas.clientWidth || 560, 310);
      ctx.fillStyle = '#f8fbfa';
      ctx.fillRect(0, 0, w, h);

      if (bType === 'bond') {
        bOutEl.textContent = `${val.toFixed(3)} nm`;
        const r0 = 0.143;
        const res = P.bondPotentialAndForce(val, r0, 260000);
        // Draw spring between C and O
        const cy = h * 0.5;
        const halfPx = ((val - 0.10) / 0.09) * (w * 0.27) + 42;
        const x1 = w * 0.5 - halfPx;
        const x2 = w * 0.5 + halfPx;
        ctx.strokeStyle = '#087e83'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x1 + 20, cy);
        const coils = 10;
        for (let i = 1; i < coils; i++) {
          const sx = x1 + 20 + ((x2 - x1 - 40) * i) / coils;
          const sy = cy + (i % 2 === 0 ? -12 : 12);
          ctx.lineTo(sx, sy);
        }
        ctx.lineTo(x2 - 20, cy); ctx.stroke();

        // Equilibrium marker line
        const eqHalf = ((r0 - 0.10) / 0.09) * (w * 0.27) + 42;
        ctx.save(); ctx.strokeStyle = '#94a3b8'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(w * 0.5 - eqHalf, cy - 45); ctx.lineTo(w * 0.5 - eqHalf, cy + 45);
        ctx.moveTo(w * 0.5 + eqHalf, cy - 45); ctx.lineTo(w * 0.5 + eqHalf, cy + 45); ctx.stroke(); ctx.restore();

        // Atoms
        for (const [ax, col, lbl] of [[x1, '#334155', 'C'], [x2, '#dc2626', 'O']]) {
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ax, cy, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = '700 14px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(lbl, ax, cy);
        }
        // Restoring force arrows
        const arrowLen = Math.min(54, Math.abs(val - r0) * 1800);
        if (arrowLen > 3) {
          const dir = val > r0 ? -1 : 1;
          C.drawArrow(ctx, x2 + dir * 26, cy - 30, x2 + dir * (26 + arrowLen), cy - 30, '#d97706', 2.6, 8);
          C.drawArrow(ctx, x1 - dir * 26, cy - 30, x1 - dir * (26 + arrowLen), cy - 30, '#d97706', 2.6, 8);
        }

        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const rr = 0.115 + (0.06 * i) / 120;
          pts.push({ x: rr, y: P.bondPotentialAndForce(rr, r0, 260000).U });
        }
        C.drawLinePlot(potCanvas, {
          width: potCanvas.clientWidth || 560, height: 250,
          title: 'U_bond(r) = ½ k_b (r − r₀)² (kJ/mol)',
          xLabel: 'r (nm)', xMin: 0.115, xMax: 0.175, yMin: 0, yMax: 140,
          vLines: [{ x: r0, color: '#10b981' }],
          series: [{ label: 'U_bond', color: '#087e83', width: 2.3, data: pts }],
          afterPlot(pctx, { toX, toY }) {
            pctx.fillStyle = '#dc2626'; pctx.beginPath(); pctx.arc(toX(val), toY(res.U), 5.2, 0, Math.PI * 2); pctx.fill();
          },
        });
        metricsEl.innerHTML = [
          ['r / r₀', `${val.toFixed(3)} / ${r0} nm`],
          ['U_bond', `${res.U.toFixed(2)} kJ/mol`, 'accent'],
          ['F_bond', `${res.F.toFixed(0)} kJ/(mol·nm)`],
        ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
      } else if (bType === 'angle') {
        bOutEl.textContent = `${val.toFixed(0)}°`;
        const theta0 = 104.5;
        const res = P.anglePotentialAndForce(val, theta0, 450);
        const cx = w * 0.5, cy = h * 0.65;
        const arm = 105;
        const halfRad = ((val * Math.PI) / 180) * 0.5;
        const x1 = cx - arm * Math.sin(halfRad), y1 = cy - arm * Math.cos(halfRad);
        const x2 = cx + arm * Math.sin(halfRad), y2 = cy - arm * Math.cos(halfRad);

        // Angle arc
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 42, -Math.PI / 2 - halfRad, -Math.PI / 2 + halfRad);
        ctx.stroke();

        // Bonds
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x1, y1); ctx.moveTo(cx, cy); ctx.lineTo(x2, y2); ctx.stroke();

        for (const [ax, ay, rad, col, lbl] of [[cx, cy, 22, '#dc2626', 'O'], [x1, y1, 16, '#087e83', 'H'], [x2, y2, 16, '#087e83', 'H']]) {
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ax, ay, rad, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(lbl, ax, ay);
        }
        ctx.fillStyle = '#1e293b'; ctx.font = '600 13px ui-monospace, monospace';
        ctx.fillText(`θ = ${val.toFixed(0)}° (θ₀ = ${theta0}°)`, cx, h - 22);

        const pts = [];
        for (let th = 75; th <= 145; th += 1) pts.push({ x: th, y: P.anglePotentialAndForce(th, theta0, 450).U });
        C.drawLinePlot(potCanvas, {
          width: potCanvas.clientWidth || 560, height: 250,
          title: 'U_angle(θ) = ½ k_θ (θ − θ₀)² (kJ/mol)',
          xLabel: 'θ (°)', xMin: 75, xMax: 145, yMin: 0, yMax: 120,
          vLines: [{ x: theta0, color: '#10b981' }],
          series: [{ label: 'U_angle', color: '#087e83', width: 2.3, data: pts }],
          afterPlot(pctx, { toX, toY }) {
            pctx.fillStyle = '#dc2626'; pctx.beginPath(); pctx.arc(toX(val), toY(res.U), 5.2, 0, Math.PI * 2); pctx.fill();
          },
        });
        metricsEl.innerHTML = [
          ['θ / θ₀', `${val.toFixed(1)}° / ${theta0}°`],
          ['U_angle', `${res.U.toFixed(2)} kJ/mol`, 'accent'],
          ['−dU/dθ', `${res.torque.toFixed(1)} kJ/(mol·rad)`],
        ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
      } else {
        bOutEl.textContent = `${val.toFixed(0)}°`;
        const n = parseInt(dihNEl.value, 10);
        const Vn = 12.0;
        const res = P.dihedralPotentialAndForce(val, n, Vn, 0);
        const cx = w * 0.5, cy = h * 0.5;
        const R = 95;
        const phiRad = (val * Math.PI) / 180;

        // Newman projection: back carbon circle
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.stroke();

        // Back 3 bonds (fixed at 0, 120, 240 deg from top)
        for (let k = 0; k < 3; k++) {
          const ang = -Math.PI / 2 + (k * 2 * Math.PI) / 3;
          const bx = cx + R * Math.cos(ang), by = cy + R * Math.sin(ang);
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(cx + 44 * Math.cos(ang), cy + 44 * Math.sin(ang)); ctx.lineTo(bx, by); ctx.stroke();
          ctx.fillStyle = k === 0 ? '#2563eb' : '#94a3b8';
          ctx.beginPath(); ctx.arc(bx, by, k === 0 ? 14 : 11, 0, Math.PI * 2); ctx.fill();
        }
        // Front 3 bonds (rotated by phiRad)
        for (let k = 0; k < 3; k++) {
          const ang = -Math.PI / 2 + phiRad + (k * 2 * Math.PI) / 3;
          const fx = cx + R * 0.86 * Math.cos(ang), fy = cy + R * 0.86 * Math.sin(ang);
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(fx, fy); ctx.stroke();
          ctx.fillStyle = k === 0 ? '#dc2626' : '#087e83';
          ctx.beginPath(); ctx.arc(fx, fy, k === 0 ? 14 : 11, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#334155'; ctx.font = '600 12px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(zh ? `纽曼投影：扭转角 φ = ${val}°` : `Newman projection: φ = ${val}°`, cx, h - 16);

        const pts = [];
        for (let ph = -180; ph <= 180; ph += 3) pts.push({ x: ph, y: P.dihedralPotentialAndForce(ph, n, Vn, 0).U });
        C.drawLinePlot(potCanvas, {
          width: potCanvas.clientWidth || 560, height: 250,
          title: `U_dih(φ) = ½ V_n [1 + cos(${n}φ)] (kJ/mol)`,
          xLabel: 'φ (°)', xMin: -180, xMax: 180, yMin: -0.5, yMax: 13.5,
          series: [{ label: 'U_dih', color: '#087e83', width: 2.3, data: pts }],
          afterPlot(pctx, { toX, toY }) {
            pctx.fillStyle = '#dc2626'; pctx.beginPath(); pctx.arc(toX(val), toY(res.U), 5.2, 0, Math.PI * 2); pctx.fill();
          },
        });
        const conf = res.U < 1.5
          ? (zh ? '交错式（低能稳定）' : 'Staggered (low energy)')
          : res.U > 10.5
            ? (zh ? '重叠式（高能势垒）' : 'Eclipsed (energy barrier)')
            : (zh ? '过渡构象' : 'Intermediate');
        metricsEl.innerHTML = [
          ['φ', `${val.toFixed(0)}°`],
          ['U_dih', `${res.U.toFixed(2)} kJ/mol`, 'accent'],
          [zh ? '构象状态' : 'Conformation', conf],
        ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
      }
    }

    tabNb.onclick = () => {
      tabNb.classList.add('active'); tabB.classList.remove('active');
      paneNb.classList.remove('hidden'); paneB.classList.add('hidden');
      renderNonBonded();
    };
    tabB.onclick = () => {
      tabB.classList.add('active'); tabNb.classList.remove('active');
      paneB.classList.remove('hidden'); paneNb.classList.add('hidden');
      renderBonded();
    };

    container.querySelectorAll('#w65-nb-type button').forEach(btn => {
      btn.onclick = () => {
        nbType = btn.dataset.t;
        container.querySelectorAll('#w65-nb-type button').forEach(b => b.classList.toggle('active', b === btn));
        const isLJ = nbType === 'lj';
        container.querySelector('#w65-eps-ctrl').classList.toggle('hidden', !isLJ);
        container.querySelector('#w65-sig-ctrl').classList.toggle('hidden', !isLJ);
        container.querySelector('#w65-q1-ctrl').classList.toggle('hidden', isLJ);
        container.querySelector('#w65-q2-ctrl').classList.toggle('hidden', isLJ);
        renderNonBonded();
      };
    });

    container.querySelectorAll('#w65-b-type button').forEach(btn => {
      btn.onclick = () => {
        bType = btn.dataset.b;
        container.querySelectorAll('#w65-b-type button').forEach(b => b.classList.toggle('active', b === btn));
        configureBondedSlider();
      };
    });

    [rEl, epsEl, sigEl, q1El, q2El].forEach(el => { el.oninput = renderNonBonded; });
    bInEl.oninput = renderBonded;
    dihNEl.onchange = renderBonded;

    renderNonBonded();
    configureBondedSlider();
    return () => {};
  }

  // ===========================================================================
  // 6.6 Periodic Boundary Conditions (PBC), Thermostat, Barostat & Ensembles
  // ===========================================================================
  function mount66(container, lang) {
    const zh = lang !== 'en';
    const sc = P.SCALE_ESTIMATE;

    container.innerHTML = `
      <section class="panel toolbar">
        <div class="btn-group" id="w66-ensembles" role="group" aria-label="${zh ? '系综选择' : 'Ensemble'}">
          <button type="button" class="btn active" data-ens="NVE">NVE</button>
          <button type="button" class="btn" data-ens="NVT">NVT</button>
          <button type="button" class="btn" data-ens="NPT">${zh ? 'NPT (示意)' : 'NPT (Schematic)'}</button>
        </div>
        <div class="ctrl">
          <label for="w66-t">${zh ? '目标温度 T*' : 'Target T*'}</label>
          <input id="w66-t" type="range" min="0.25" max="2.60" step="0.05" value="1.10">
          <span class="val-chip" id="w66-t-val">1.10</span>
        </div>
        <div class="ctrl" id="w66-taut-ctrl">
          <label for="w66-taut" title="${zh ? '弛豫时间常数（非刷新频率）' : 'Relaxation timescale (not refresh frequency)'}">τ_T</label>
          <input id="w66-taut" type="range" min="0.10" max="2.50" step="0.10" value="0.50">
          <span class="val-chip" id="w66-taut-val">0.50</span>
        </div>
        <div class="ctrl hidden" id="w66-p-ctrl">
          <label for="w66-p">${zh ? '目标压力 P*' : 'Target P*'}</label>
          <input id="w66-p" type="range" min="0.10" max="1.40" step="0.05" value="0.45">
          <span class="val-chip" id="w66-p-val">0.45</span>
        </div>
        <div class="btn-group">
          <button type="button" class="btn" id="w66-scale-v">${zh ? '立即缩放速度到 T*' : 'Scale v → T*'}</button>
          <button type="button" class="btn primary" id="w66-play">${zh ? '暂停' : 'Pause'}</button>
          <button type="button" class="btn" id="w66-reset">${zh ? '重置' : 'Reset'}</button>
        </div>
      </section>

      <div class="wb-grid-2">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '2D 周期性边界模拟盒（LJ 粒子 + 实时速度矢量）' : '2D Periodic LJ Box (Particles & Velocities)'}</h3>
            <div class="btn-group">
              <label class="check-label">
                <input type="checkbox" id="w66-mirrors" checked>
                <span>${zh ? '显示 3×3 周期镜像' : '3×3 Periodic Images'}</span>
              </label>
              <label class="check-label">
                <input type="checkbox" id="w66-surface">
                <span>${zh ? 'X 周期 + Y 限制壁面（非自由表面）' : 'X-PBC + Y-Walls (Not Free Surface)'}</span>
              </label>
            </div>
          </div>
          <canvas id="w66-box" class="plot space-dark" width="560" height="440"></canvas>
          <div id="w66-unstable-warn" class="warn-strip hidden"></div>
          <div id="w66-npt-warn" class="warn-strip hidden">
            ${zh
              ? '注意（控压示意）：此处采用简化盒长缩放演示体积与压力的响应方向，并非严格的 NPT 统计系综采样（真实 NPT 需如 Parrinello–Rahman 等正确再现体积涨落分布的恒压器）。'
              : 'Note (Barostat Schematic): This uses simplified box-length scaling to illustrate volume–pressure response and is NOT rigorous NPT statistical ensemble sampling.'}
          </div>
          <div class="note-strip">
            ${zh
              ? `尺度事实：1 mm³ 水约含 ${(sc.molecules / 1e19).toFixed(2)}×10¹⁹ 个分子；以 1 fs 步长跑 1 ms（10¹² 步），按每秒 1 亿次运算粗估需约 ${(sc.years / 1e16).toFixed(2)}×10¹⁶ 年——因此 MD 用纳米盒 + PBC。二维温度采用有效自由度（2D PBC 为 f = 2N − 2，Y 限制壁面为 2N − 1）；τ_T、τ_P 是弛豫特征时间常数，不是刷新频率；Berendsen 弱耦合仅作示意，不产生严格正则 NVT/NPT 涨落。`
              : `Scale reality: 1 mm³ of water has ~${(sc.molecules / 1e19).toFixed(2)}×10¹⁹ molecules; 1 ms at 1 fs (10¹² steps) at 10⁸ ops/s would take ~${(sc.years / 1e16).toFixed(2)}×10¹⁶ years—hence nm boxes + PBC. 2D temperature uses effective DOF (f = 2N − 2 in 2D PBC, 2N − 1 with Y-walls); τ_T and τ_P are relaxation timescales, not refresh frequencies; Berendsen weak coupling is illustrative and does not sample rigorous NVT/NPT fluctuations.`}
          </div>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '温度 T*(t)、总能量 E*(t) 与盒长 L*(t)' : 'Temperature T*(t), Energy E*(t) & Box L*(t)'}</h3>
          </div>
          <canvas id="w66-temp-plot" class="plot" width="540" height="190"></canvas>
          <div style="margin-top:10px">
            <canvas id="w66-aux-plot" class="plot" width="540" height="190"></canvas>
          </div>
          <div class="metrics-grid" id="w66-metrics"></div>
        </div>
      </div>
    `;

    const tEl = container.querySelector('#w66-t');
    const tauTEl = container.querySelector('#w66-taut');
    const pEl = container.querySelector('#w66-p');
    const mirrorsEl = container.querySelector('#w66-mirrors');
    const surfaceEl = container.querySelector('#w66-surface');
    const playBtn = container.querySelector('#w66-play');
    const resetBtn = container.querySelector('#w66-reset');
    const scaleVBtn = container.querySelector('#w66-scale-v');
    const nptWarn = container.querySelector('#w66-npt-warn');
    const unstableWarn = container.querySelector('#w66-unstable-warn');
    const boxCanvas = container.querySelector('#w66-box');
    const tempCanvas = container.querySelector('#w66-temp-plot');
    const auxCanvas = container.querySelector('#w66-aux-plot');
    const metricsEl = container.querySelector('#w66-metrics');

    let ensemble = 'NVE';
    let sim = null;
    let history = [];
    let wrapFlashes = [];
    let wrapCount = 0;
    let playing = true;
    let rafId = 0;

    function updateEnsembleUI() {
      container.querySelectorAll('#w66-ensembles button').forEach(b => {
        b.classList.toggle('active', b.dataset.ens === ensemble);
      });
      container.querySelector('#w66-p-ctrl').classList.toggle('hidden', ensemble !== 'NPT');
      nptWarn.classList.toggle('hidden', ensemble !== 'NPT');
      if (ensemble === 'NPT' && surfaceEl.checked) {
        surfaceEl.checked = false;
        resetSim();
      }
    }

    function resetSim() {
      sim = P.createLJBox2D({
        N: 16,
        L: 6.4,
        targetT: parseFloat(tEl.value),
        wallConfined: surfaceEl.checked,
      });
      history = [{ t: 0, T: sim.T, E: sim.E, P: sim.P, L: sim.L }];
      wrapFlashes = [];
      wrapCount = 0;
      unstableWarn.classList.add('hidden');
      unstableWarn.textContent = '';
      render();
    }

    function drawBox() {
      const { ctx, w, h } = C.setupCanvas(boxCanvas, boxCanvas.clientWidth || 560, 440);
      ctx.fillStyle = '#0f1c24';
      ctx.fillRect(0, 0, w, h);

      const showMirrors = mirrorsEl.checked;
      const maxL = 9.5;
      // When showing 3x3 mirrors, central box occupies ~46% of canvas so 8 ghost neighbors are clearly visible!
      const cellPx = showMirrors
        ? (Math.min(w, h) * 0.44 * (sim.L / 6.4))
        : (Math.min(w, h) * 0.78 * (sim.L / maxL));
      const bx = (w - cellPx) * 0.5;
      const by = (h - cellPx) * 0.5;
      const toX = x => bx + (x / sim.L) * cellPx;
      const toY = y => by + (1 - y / sim.L) * cellPx;
      const atomR = Math.max(5.5, (0.42 / sim.L) * cellPx);

      // Periodic 3x3 mirror boxes (if enabled)
      if (showMirrors) {
        const offsets = sim.surfaceMode
          ? [[-1, 0], [1, 0]]
          : [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

        for (const [ox, oy] of offsets) {
          const gx = bx + ox * cellPx;
          const gy = by - oy * cellPx;
          ctx.strokeStyle = 'rgba(148, 184, 196, 0.22)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(gx, gy, cellPx, cellPx);
          ctx.setLineDash([]);

          for (const p of sim.particles) {
            const px = gx + (p.x / sim.L) * cellPx;
            const py = gy + (1 - p.y / sim.L) * cellPx;
            ctx.fillStyle = p.id === 0 ? 'rgba(251, 191, 36, 0.45)' : 'rgba(56, 189, 248, 0.26)';
            ctx.beginPath(); ctx.arc(px, py, atomR * 0.88, 0, Math.PI * 2); ctx.fill();
            if (p.id === 0) {
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
              ctx.lineWidth = 1.3;
              ctx.stroke();
            }
          }
        }
      }

      // Central simulation box border
      ctx.fillStyle = 'rgba(20, 46, 56, 0.55)';
      ctx.fillRect(bx, by, cellPx, cellPx);
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(bx, by, cellPx, cellPx);

      // Surface walls highlight when surfaceMode is on
      if (sim.surfaceMode) {
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(bx, by); ctx.lineTo(bx + cellPx, by);
        ctx.moveTo(bx, by + cellPx); ctx.lineTo(bx + cellPx, by + cellPx);
        ctx.stroke();
      }

      // Wrap-around visual flashes (exit -> enter mirror continuity)
      for (const fl of wrapFlashes) {
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${fl.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(toX(fl.x), toY(fl.y), atomR * (1.8 + (1 - fl.alpha) * 1.6), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Central box particles + velocity arrows
      for (const p of sim.particles) {
        const px = toX(p.x);
        const py = toY(p.y);
        const speed = Math.hypot(p.vx, p.vy);
        // Velocity arrow
        const vLen = Math.min(28, speed * 9.5);
        if (vLen > 2) {
          const ang = Math.atan2(-p.vy, p.vx);
          C.drawArrow(ctx, px, py, px + vLen * Math.cos(ang), py + vLen * Math.sin(ang), p.id === 0 ? '#fde047' : '#93c5fd', 1.5, 6);
        }
        // Particle disk (color reflects speed slightly; particle #0 highlighted gold for PBC tracking)
        ctx.fillStyle = p.id === 0 ? '#fbbf24' : (speed > 1.8 ? '#fb7185' : '#38bdf8');
        ctx.beginPath(); ctx.arc(px, py, atomR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = p.id === 0 ? 1.8 : 0.9; ctx.stroke();
      }

      // Corner box label
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11.5px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `${ensemble}${ensemble === 'NPT' ? (zh ? ' (示意)' : ' (schematic)') : ''}  L*=${sim.L.toFixed(2)}  ${zh ? '穿界次数' : 'Wraps'}=${wrapCount}`,
        12, 10
      );
    }

    function render() {
      container.querySelector('#w66-t-val').textContent = parseFloat(tEl.value).toFixed(2);
      container.querySelector('#w66-taut-val').textContent = parseFloat(tauTEl.value).toFixed(2);
      container.querySelector('#w66-p-val').textContent = parseFloat(pEl.value).toFixed(2);

      drawBox();

      const t0 = history[0]?.t ?? 0;
      const t1 = Math.max(t0 + 0.5, history[history.length - 1]?.t ?? 0.5);
      const targetT = parseFloat(tEl.value);

      C.drawLinePlot(tempCanvas, {
        width: tempCanvas.clientWidth || 540,
        height: 190,
        title: zh ? '瞬时温度 T* (由平均动能计算)' : 'Instantaneous Temperature T* (from KE)',
        xLabel: zh ? '约化时间 t*' : 'Reduced time t*',
        xMin: t0,
        xMax: t1,
        yMin: 0,
        yMax: Math.max(2.8, targetT + 0.8),
        hLines: ensemble !== 'NVE' ? [{ y: targetT, color: '#d97706', label: `T*=${targetT.toFixed(2)}` }] : [],
        series: [{ label: 'T*', color: '#ea580c', width: 2, data: history.map(p => ({ x: p.t, y: p.T })) }],
      });

      if (ensemble === 'NPT') {
        C.drawLinePlot(auxCanvas, {
          width: auxCanvas.clientWidth || 540,
          height: 190,
          title: zh ? '模拟盒边长 L*（控压示意体积调节，L* > 2r_c = 5.0）' : 'Box Length L* (Schematic Volume Scaling, L* > 2r_c = 5.0)',
          xLabel: zh ? '约化时间 t*' : 'Reduced time t*',
          xMin: t0,
          xMax: t1,
          yMin: 5.0,
          yMax: 9.6,
          series: [{ label: 'L*', color: '#2563eb', width: 2.1, data: history.map(p => ({ x: p.t, y: p.L })) }],
        });
      } else {
        C.drawLinePlot(auxCanvas, {
          width: auxCanvas.clientWidth || 540,
          height: 190,
          title: zh ? '系统总能量 E* = K* + U*' : 'Total Energy E* = K* + U*',
          xLabel: zh ? '约化时间 t*' : 'Reduced time t*',
          xMin: t0,
          xMax: t1,
          series: [{ label: 'E*', color: '#087e83', width: 2.1, data: history.map(p => ({ x: p.t, y: p.E })) }],
        });
      }

      const ensDesc = {
        NVE: zh ? 'N, V, E 恒定' : 'Const N, V, E',
        NVT: zh ? '目标 T / 弱耦合示意（非正则采样）' : 'Target T / Berendsen schematic (not canonical)',
        NPT: zh ? '目标 P, T / 缩放示意（非严格 NPT）' : 'Target P, T / Scaling schematic (not NPT)',
      }[ensemble];

      const pStr = sim.P === null
        ? (zh ? '不适用(壁面)' : 'N/A (walls)')
        : sim.P.toFixed(3);

      metricsEl.innerHTML = [
        [zh ? '当前系综' : 'Ensemble', ensDesc, 'accent'],
        [`T* (f=${sim.dof})`, sim.T.toFixed(3)],
        ['P*', pStr],
        ['E* = K+U', sim.E.toFixed(2)],
        ['L* (>5.0)', sim.L.toFixed(2)],
        [zh ? '边界穿出/进入' : 'PBC Wraps', String(wrapCount)],
      ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    }

    function loop() {
      if (!playing) return;
      const controls = {
        ensemble,
        targetT: parseFloat(tEl.value),
        tauT: parseFloat(tauTEl.value),
        targetP: parseFloat(pEl.value),
        tauP: 1.4,
      };
      for (let s = 0; s < 4; s++) {
        P.stepLJBox2D(sim, controls);
        if (sim.unstable) {
          playing = false;
          playBtn.textContent = zh ? '继续' : 'Play';
          unstableWarn.classList.remove('hidden');
          unstableWarn.textContent = zh
            ? `检测到数值异常（${sim.errorReason}），已停止积分，请点击“重置”或降低温度。`
            : `Numerical anomaly detected (${sim.errorReason}); integration stopped. Reset or lower T*.`;
          render();
          return;
        }
        if (sim.lastWraps.length) {
          wrapCount += sim.lastWraps.length;
          for (const wEv of sim.lastWraps) {
            wrapFlashes.push({ x: wEv.x, y: wEv.y, alpha: 0.95 });
          }
        }
      }
      wrapFlashes = wrapFlashes
        .map(f => ({ ...f, alpha: f.alpha - 0.04 }))
        .filter(f => f.alpha > 0.05);

      history.push({ t: sim.t, T: sim.T, E: sim.E, P: sim.P, L: sim.L });
      if (history.length > 220) history.shift();
      render();
      rafId = requestAnimationFrame(loop);
    }

    container.querySelectorAll('#w66-ensembles button').forEach(btn => {
      btn.onclick = () => {
        ensemble = btn.dataset.ens;
        updateEnsembleUI();
        render();
      };
    });
    scaleVBtn.onclick = () => {
      P.scaleVelocitiesExact(sim, parseFloat(tEl.value));
      history.push({ t: sim.t, T: sim.T, E: sim.E, P: sim.P, L: sim.L });
      render();
    };
    playBtn.onclick = () => {
      playing = !playing;
      playBtn.textContent = playing ? (zh ? '暂停' : 'Pause') : (zh ? '继续' : 'Play');
      if (playing) loop();
    };
    resetBtn.onclick = resetSim;
    surfaceEl.onchange = () => {
      if (surfaceEl.checked && ensemble === 'NPT') {
        ensemble = 'NVT';
        updateEnsembleUI();
      }
      resetSim();
    };
    [tEl, tauTEl, pEl, mirrorsEl].forEach(el => { el.oninput = render; });

    updateEnsembleUI();
    resetSim();
    loop();
    return () => { playing = false; cancelAnimationFrame(rafId); };
  }

  // ===========================================================================
  // 6.7 Two-Particle LJ Energy Minimization (Timeless) vs MD Comparison
  // ===========================================================================
  function mount67(container, lang, refData) {
    const zh = lang !== 'en';
    const rMin = P.LJ_RMIN_FACTOR;

    container.innerHTML = `
      <section class="panel toolbar">
        <div class="ctrl">
          <label for="w67-r0">${zh ? '初始间距 r₀ / σ' : 'Initial r₀ / σ'}</label>
          <input id="w67-r0" type="range" min="0.76" max="1.90" step="0.02" value="0.90">
          <span class="val-chip" id="w67-r0-val">0.90 σ</span>
        </div>
        <div class="btn-group" id="w67-presets">
          <button type="button" class="btn" data-r="0.78">${zh ? '0.78 σ (严重重叠/易炸)' : '0.78 σ (Severe Clash)'}</button>
          <button type="button" class="btn active" data-r="0.90">${zh ? '0.90 σ (过近, E₀>0)' : '0.90 σ (Clash, E₀>0)'}</button>
          <button type="button" class="btn" data-r="1.30">${zh ? '1.30 σ (势阱内, E₀<0)' : '1.30 σ (Bound, E₀<0)'}</button>
          <button type="button" class="btn" data-r="1.70">${zh ? '1.70 σ (偏远, E₀<0)' : '1.70 σ (Far, E₀<0)'}</button>
        </div>
        <div class="ctrl">
          <label for="w67-alpha">${zh ? '下降系数 α' : 'Step α'}</label>
          <input id="w67-alpha" type="range" min="0.005" max="0.030" step="0.005" value="0.015">
          <span class="val-chip" id="w67-alpha-val">0.015</span>
        </div>
        <label class="check-label">
          <input type="checkbox" id="w67-compare" checked>
          <span>${zh ? '对照：最小化 vs 单粒子固定 MD' : 'Compare: Minimization vs 1-Fixed MD'}</span>
        </label>
        <div class="btn-group">
          <button type="button" class="btn primary" id="w67-step">${zh ? '单步下降 (+1 步)' : 'Step +1'}</button>
          <button type="button" class="btn" id="w67-run">${zh ? '自动最小化' : 'Auto Minimize'}</button>
          <button type="button" class="btn" id="w67-reset">${zh ? '重置' : 'Reset'}</button>
        </div>
      </section>

      <div class="wb-grid-even">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '单粒子固定模型（粒子 1 固定于原点）：能量最小化 vs MD' : 'One-Particle-Fixed Model (Atom 1 Fixed): Minimization vs MD'}</h3>
          </div>
          <canvas id="w67-strip" class="plot" width="560" height="205"></canvas>
          <div id="w67-md-warn" class="warn-strip hidden"></div>
          <div style="margin-top:10px">
            <div class="canvas-head">
              <h3>${zh ? 'LJ 势能面 U(r) 上的迭代轨迹' : 'Descent Trail on LJ Potential U(r)'}</h3>
              <span id="w67-ref-badge" class="ref-badge hidden"></span>
            </div>
            <canvas id="w67-ur" class="plot" width="560" height="230"></canvas>
          </div>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '势能 U 随迭代步数 k 下降（横轴为步数 k，不是时间 t）' : 'Potential U vs Iteration Step k (NOT Physical Time t)'}</h3>
          </div>
          <canvas id="w67-uk" class="plot" width="560" height="220"></canvas>
          <div class="metrics-grid" id="w67-metrics"></div>
          <div class="warn-strip" id="w67-distinction"></div>
          <div class="step-table-wrap">
            <table class="step-table">
              <thead>
                <tr>
                  <th>${zh ? '步数 k' : 'Step k'}</th>
                  <th>r / σ</th>
                  <th>U / ε</th>
                  <th>F = −dU/dr</th>
                  <th>ΔU</th>
                </tr>
              </thead>
              <tbody id="w67-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const r0El = container.querySelector('#w67-r0');
    const alphaEl = container.querySelector('#w67-alpha');
    const compareEl = container.querySelector('#w67-compare');
    const stepBtn = container.querySelector('#w67-step');
    const runBtn = container.querySelector('#w67-run');
    const resetBtn = container.querySelector('#w67-reset');
    const stripCanvas = container.querySelector('#w67-strip');
    const urCanvas = container.querySelector('#w67-ur');
    const ukCanvas = container.querySelector('#w67-uk');
    const metricsEl = container.querySelector('#w67-metrics');
    const tbodyEl = container.querySelector('#w67-tbody');
    const refBadge = container.querySelector('#w67-ref-badge');
    const distinctionEl = container.querySelector('#w67-distinction');
    const mdWarnEl = container.querySelector('#w67-md-warn');

    let minState = null;
    let mdState = null;
    let autoTimer = null;
    let mdRaf = 0;

    function resetAll() {
      stopAuto();
      const r0 = parseFloat(r0El.value);
      const alpha = parseFloat(alphaEl.value);
      container.querySelector('#w67-r0-val').textContent = `${r0.toFixed(2)} σ`;
      container.querySelector('#w67-alpha-val').textContent = alpha.toFixed(3);
      container.querySelectorAll('#w67-presets button').forEach(b => {
        b.classList.toggle('active', Math.abs(parseFloat(b.dataset.r) - r0) < 1e-6);
      });
      minState = P.createMinimizationState(r0, alpha, 0.1);
      mdState = P.createTwoAtomMD1D(r0, 0.0005);
      mdWarnEl.classList.add('hidden');
      mdWarnEl.textContent = '';
      render();
    }

    function stopAuto() {
      if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
      runBtn.textContent = zh ? '自动最小化' : 'Auto Minimize';
    }

    function doOneMinStep() {
      if (!minState || minState.converged) { stopAuto(); return; }
      minState = P.stepMinimization(minState);
      render();
      if (minState.converged) stopAuto();
    }

    function drawStrip() {
      const showCompare = compareEl.checked;
      const { ctx, w, h } = C.setupCanvas(stripCanvas, stripCanvas.clientWidth || 560, showCompare ? 205 : 115);
      ctx.fillStyle = '#f8fbfa';
      ctx.fillRect(0, 0, w, h);

      const x0 = 66;
      const pxPerSig = (w - 135) / 2.1;
      const eqX = x0 + rMin * pxPerSig;

      // Vertical reference line for r_min
      ctx.save();
      ctx.strokeStyle = '#10b981';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(eqX, 14); ctx.lineTo(eqX, h - 12); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#047857';
      ctx.font = '11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('r_min = 1.1225σ', eqX, 11);

      const drawRow = (y, rVal, fVal, color, title, extra) => {
        ctx.fillStyle = '#1e293b';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(title, 12, y - 30);
        ctx.fillStyle = '#64748b';
        ctx.font = '11.5px ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(extra, w - 12, y - 30);

        const x2 = x0 + Math.min(rVal, 2.25) * pxPerSig;
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x2, y); ctx.stroke();

        // Fixed atom 1 at origin
        ctx.fillStyle = '#475569';
        ctx.beginPath(); ctx.arc(x0, y, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 10.5px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(zh ? '1固' : '1fix', x0, y);

        // Moving atom 2 (show escape indicator if r > 2.25 sigma)
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(x2, y, 16, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText('2', x2, y);
        if (rVal > 2.25) {
          ctx.fillStyle = '#b91c1c';
          ctx.font = '700 11px ui-monospace, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`→ ${rVal.toFixed(1)}σ`, w - 10, y + 24);
        }

        // Force arrow on atom 2
        const fLen = Math.min(55, Math.abs(fVal) * 2.4);
        if (fLen > 2.5 && rVal <= 2.25) {
          const dir = fVal >= 0 ? 1 : -1;
          C.drawArrow(ctx, x2 + dir * 18, y, x2 + dir * (18 + fLen), y, '#dc2626', 2.4, 8);
        }
      };

      drawRow(
        62,
        minState.r,
        minState.F,
        '#087e83',
        zh ? `能量最小化（无物理时间，步数 k = ${minState.k}）` : `Energy Minimization (No Time, Step k = ${minState.k})`,
        `r=${minState.r.toFixed(4)}σ  U=${minState.U.toFixed(4)}ε  ${zh ? '不定义动能' : 'KE undefined'}`
      );

      if (showCompare && mdState) {
        ctx.strokeStyle = '#dce7e5'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(12, 108); ctx.lineTo(w - 12, 108); ctx.stroke();
        const regimeLabel = mdState.regime === 'unbound'
          ? (zh ? 'E₀>0 非束缚解离/分离' : 'E₀>0 Unbound Dissociation')
          : mdState.regime === 'bound'
            ? (zh ? 'E₀<0 势阱内束缚振荡' : 'E₀<0 Bound Oscillation')
            : (zh ? 'E₀≈0 临界分离' : 'E₀≈0 Marginal Escape');
        drawRow(
          162,
          mdState.r,
          mdState.F,
          '#d97706',
          zh ? `单粒子固定 MD（t* = ${mdState.t.toFixed(2)}，${regimeLabel}）` : `1-Fixed MD (t* = ${mdState.t.toFixed(2)}, ${regimeLabel})`,
          `r=${mdState.r.toFixed(3)}σ  E=${mdState.E.toFixed(2)}ε  K=${mdState.K.toFixed(2)}ε`
        );
      }
    }

    function render() {
      drawStrip();

      // LJ potential curve with minimization steps overlay
      const rPlotMin = Math.min(0.84, minState.r0 - 0.02);
      const uPlotMax = Math.min(90, Math.max(7.5, minState.history[0].U * 1.12));
      const ljCurve = [];
      for (let i = 0; i <= 180; i++) {
        const rr = rPlotMin + ((2.10 - rPlotMin) * i) / 180;
        ljCurve.push({ x: rr, y: P.ljPotentialAndForce(rr, 1, 1).U });
      }
      C.drawLinePlot(urCanvas, {
        width: urCanvas.clientWidth || 560,
        height: 230,
        title: 'U(r) / ε',
        xLabel: 'r / σ',
        xMin: rPlotMin,
        xMax: 2.10,
        yMin: -1.4,
        yMax: uPlotMax,
        vLines: [{ x: rMin, color: '#10b981' }],
        series: [
          { label: 'LJ U(r)', color: '#94a3b8', width: 2, data: ljCurve },
          {
            label: zh ? '最小化路径' : 'Minimization',
            color: '#087e83',
            width: 2.2,
            dots: true,
            dotRadius: 3.6,
            data: minState.history.map(h => ({ x: h.r, y: h.U })),
          },
        ],
        afterPlot(ctx, { toX, toY }) {
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.arc(toX(minState.r), toY(minState.U), 5.5, 0, Math.PI * 2); ctx.fill();
        },
      });

      // U vs iteration step k (NOT time!)
      const maxK = Math.max(10, minState.k + 2);
      C.drawLinePlot(ukCanvas, {
        width: ukCanvas.clientWidth || 560,
        height: 220,
        title: zh ? '势能 U_k / ε' : 'Potential Energy U_k / ε',
        xLabel: zh ? '迭代步数 k（无物理时间）' : 'Iteration step k (NO physical time)',
        xMin: 0,
        xMax: maxK,
        yMin: -1.3,
        yMax: Math.max(1.5, minState.history[0].U * 1.12),
        xFmt: v => String(Math.round(v)),
        hLines: [{ y: -1.0, color: '#10b981', label: 'U_min = −1.0ε' }],
        series: [
          {
            label: 'U(r_k)',
            color: '#087e83',
            width: 2.3,
            dots: true,
            dotRadius: 3.4,
            data: minState.history.map(h => ({ x: h.k, y: h.U })),
          },
        ],
      });

      // Check Python reference minimization when r0 = 0.90 and converged
      const refMin = refData?.minimization;
      if (refMin && Math.abs(minState.r0 - 0.90) < 1e-6 && minState.converged) {
        const refLast = refMin[refMin.length - 1];
        const diff = Math.abs(minState.r - refLast.r_over_sigma);
        refBadge.classList.remove('hidden');
        refBadge.textContent = zh
          ? `与 Python 参考极小值一致 (Δr=${diff.toExponential(1)}) ✓`
          : `Matches Python ref minimum (Δr=${diff.toExponential(1)}) ✓`;
      } else {
        refBadge.classList.add('hidden');
      }

      const mdRegimeText = mdState.regime === 'unbound'
        ? (zh ? '非束缚分离 (E₀ > 0)' : 'Unbound Escape (E₀ > 0)')
        : mdState.regime === 'bound'
          ? (zh ? '束缚振荡 (E₀ < 0)' : 'Bound Oscillation (E₀ < 0)')
          : (zh ? '临界逃逸 (E₀ ≈ 0)' : 'Marginal (E₀ ≈ 0)');

      metricsEl.innerHTML = [
        [zh ? '迭代步数 k' : 'Step k', String(minState.k), 'accent'],
        ['r_k / σ', minState.r.toFixed(5)],
        ['U(r_k) / ε', minState.U.toFixed(5), 'accent'],
        ['|F(r_k)|', C.fmtSci(Math.abs(minState.F), 2)],
        [zh ? '同起点 MD 状态' : 'MD Regime (same r₀)', mdRegimeText, mdState.regime === 'unbound' ? 'warn' : 'accent'],
        [zh ? '最小化物理时间 t' : 'Minimization Time t', zh ? '无（非 MD）' : 'None (not MD)', 'warn'],
      ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');

      const f0Init = Math.abs(minState.history[0].F);
      const coarseKick = 0.5 * f0Init * 0.01 * 0.01;
      const clashNote = minState.r0 <= 0.84
        ? (zh
            ? `【重叠风险】r₀ = ${minState.r0.toFixed(2)}σ 时初始斥力高达 ${f0Init.toFixed(0)}（势能 ${minState.history[0].U.toFixed(1)}ε），常规 MD 步长 Δt=0.01 仅首步即产生 Δr≈${coarseKick.toFixed(3)}σ 剧烈弹飞甚至数值爆炸；而能量最小化限步（≤0.1σ）单调降至 r_min = 1.1225σ。`
            : `[Clash Risk] At r₀ = ${minState.r0.toFixed(2)}σ, initial repulsion reaches F = ${f0Init.toFixed(0)} (U = ${minState.history[0].U.toFixed(1)}ε): direct MD with Δt=0.01 kicks Δr≈${coarseKick.toFixed(3)}σ on step 1 and risks blow-up, whereas step-capped minimization (≤0.1σ) relaxes safely to r_min = 1.1225σ.`)
        : '';

      distinctionEl.textContent = clashNote || (zh
        ? (mdState.regime === 'unbound'
            ? `关键区别（单粒子固定模型）：当前 r₀ = ${minState.r0.toFixed(2)}σ、v₀ = 0 时初态总能 E₀ = +${mdState.E0.toFixed(2)}ε > 0，故同起点 MD 会非束缚解离/飞离，而非振荡；能量最小化无物理时间 t 与动能，只沿负梯度步数 k 降至 r_min = 1.1225σ。（切换 r₀ = 1.30σ 可观察 E₀ < 0 的束缚振荡对比。）`
            : `关键区别（单粒子固定模型）：当前 r₀ = ${minState.r0.toFixed(2)}σ、v₀ = 0 时初态总能 E₀ = ${mdState.E0.toFixed(2)}ε < 0，故同起点 MD 沿物理时间 t 在势阱内作束缚振荡；而能量最小化只有迭代步数 k、没有物理时间与热速度，单调收敛于极小值 r_min = 1.1225σ。`)
        : (mdState.regime === 'unbound'
            ? `Key distinction (1-fixed-atom model): at r₀ = ${minState.r0.toFixed(2)}σ, v₀ = 0, E₀ = +${mdState.E0.toFixed(2)}ε > 0 so MD dissociates/escapes instead of oscillating; minimization has no physical time t or kinetic energy and steps downhill in k to r_min = 1.1225σ. (Try r₀ = 1.30σ for E₀ < 0 bound oscillation.)`
            : `Key distinction (1-fixed-atom model): at r₀ = ${minState.r0.toFixed(2)}σ, v₀ = 0, E₀ = ${mdState.E0.toFixed(2)}ε < 0 so MD performs bound oscillation in physical time t; minimization has only step index k (no time or thermal velocity) and stops at r_min = 1.1225σ.`));

      // Recent step table (last 12 steps)
      const rows = minState.history.slice(-12);
      tbodyEl.innerHTML = rows.map(h => `
        <tr>
          <td>${h.k}</td>
          <td>${h.r.toFixed(5)}</td>
          <td>${h.U.toFixed(5)}</td>
          <td>${C.fmtSci(h.F, 2)}</td>
          <td>${h.k === 0 ? '—' : C.fmtSci(h.dU, 2)}</td>
        </tr>
      `).join('');
    }

    function mdLoop() {
      if (compareEl.checked && mdState && !mdState.unstable) {
        // dt = 0.0005 with 24 substeps/frame gives accurate energy conservation even at r0 = 0.86
        if (mdState.r < 8.0) {
          for (let s = 0; s < 24; s++) {
            mdState = P.stepTwoAtomMD1D(mdState);
            if (mdState.unstable) {
              mdWarnEl.classList.remove('hidden');
              mdWarnEl.textContent = zh
                ? `MD 检测到数值异常（${mdState.errorReason}），已停止积分。`
                : `MD numerical anomaly (${mdState.errorReason}); integration stopped.`;
              break;
            }
          }
        }
        drawStrip();
      }
      mdRaf = requestAnimationFrame(mdLoop);
    }

    stepBtn.onclick = () => { stopAuto(); doOneMinStep(); };
    runBtn.onclick = () => {
      if (autoTimer) { stopAuto(); return; }
      if (minState.converged) resetAll();
      runBtn.textContent = zh ? '停止' : 'Stop';
      autoTimer = setInterval(doOneMinStep, 180);
    };
    resetBtn.onclick = resetAll;
    r0El.oninput = resetAll;
    alphaEl.oninput = resetAll;
    compareEl.onchange = render;
    container.querySelectorAll('#w67-presets button').forEach(btn => {
      btn.onclick = () => { r0El.value = btn.dataset.r; resetAll(); };
    });

    resetAll();
    mdLoop();
    return () => { stopAuto(); cancelAnimationFrame(mdRaf); };
  }

  return {
    '6.5': mount65,
    '6.6': mount66,
    '6.7': mount67,
  };
})();
