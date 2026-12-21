/* Dedicated workbenches for 6.8 (Running MD), 6.9 (Binary LJ Trajectory),
 * 6.10 (RDF & Stability Analysis), 6.11 (MD Resources), and 6.12 (Ice Growth Figures).
 */
window.Lesson06CaseWorkbenches = (function () {
  'use strict';
  const P = window.Lesson06Physics;
  const C = window.Lesson06Charts;

  function fmtBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '—';
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    let v = bytes;
    let idx = 0;
    while (v >= 1000 && idx < units.length - 1) {
      v /= 1000;
      idx++;
    }
    return `${v >= 100 ? v.toFixed(1) : v >= 10 ? v.toFixed(2) : v.toFixed(2)} ${units[idx]}`;
  }

  function fmtDuration(fs) {
    if (fs >= 1e9) return `${(fs / 1e9).toFixed(3)} μs`;
    if (fs >= 1e6) return `${(fs / 1e6).toFixed(3)} ns`;
    if (fs >= 1e3) return `${(fs / 1e3).toFixed(2)} ps`;
    return `${fs.toFixed(1)} fs`;
  }

  // ===========================================================================
  // 6.8 Running MD: dt / steps / duration / save stride / frames / storage cost
  // ===========================================================================
  function mount68(container, lang) {
    const zh = lang !== 'en';

    container.innerHTML = `
      <section class="panel toolbar">
        <div class="btn-group" id="w68-cases">
          <button type="button" class="btn active" data-case="course_lj">${zh ? '本课 LJ (5 fs, 10k 步, 216 粒子)' : 'Course LJ (5 fs, 10k, 216)'}</button>
          <button type="button" class="btn" data-case="million">${zh ? '百万算例 (10⁶ 步, 10⁶ 粒子)' : '1M Case (10⁶ steps, 10⁶ atoms)'}</button>
        </div>
        <div class="ctrl">
          <label for="w68-dt">${zh ? '时间步长 dt (fs)' : 'Time step dt (fs)'}</label>
          <input id="w68-dt" type="range" min="0.5" max="5.0" step="0.5" value="5.0">
          <span class="val-chip" id="w68-dt-val">5.0 fs</span>
        </div>
        <div class="btn-group" id="w68-dt-presets">
          <button type="button" class="btn" data-dt="0.5">0.5 fs</button>
          <button type="button" class="btn" data-dt="1.0">1.0 fs</button>
          <button type="button" class="btn" data-dt="2.0">2.0 fs</button>
          <button type="button" class="btn active" data-dt="5.0">5.0 fs</button>
        </div>
        <div class="ctrl">
          <label for="w68-steps">${zh ? '总积分步数' : 'Total Steps'}</label>
          <select id="w68-steps">
            <option value="10000" selected>10,000 (10⁴)</option>
            <option value="50000">50,000 (5×10⁴)</option>
            <option value="100000">100,000 (10⁵)</option>
            <option value="1000000">1,000,000 (10⁶)</option>
            <option value="5000000">5,000,000 (5×10⁶)</option>
            <option value="50000000">50,000,000 (5×10⁷)</option>
            <option value="500000000">500,000,000 (5×10⁸)</option>
          </select>
        </div>
        <div class="ctrl">
          <label for="w68-stride">${zh ? '保存间隔 (步/帧)' : 'Save Stride (steps)'}</label>
          <select id="w68-stride">
            <option value="1">${zh ? '1（每步都存）' : '1 (every step)'}</option>
            <option value="10">10</option>
            <option value="100" selected>100</option>
            <option value="1000">1,000</option>
            <option value="5000">5,000</option>
            <option value="10000">10,000</option>
          </select>
        </div>
        <div class="ctrl">
          <label for="w68-atoms">${zh ? '粒子/原子数 N' : 'Particles N'}</label>
          <select id="w68-atoms">
            <option value="216" selected>${zh ? '216（6.9 二元 LJ 盒）' : '216 (6.9 Binary LJ)'}</option>
            <option value="3000">${zh ? '3,000（小水盒）' : '3,000 (Small water box)'}</option>
            <option value="30000">${zh ? '30,000（溶剂化蛋白）' : '30,000 (Solvated protein)'}</option>
            <option value="100000">${zh ? '100,000（大界面/膜）' : '100,000 (Large slab/membrane)'}</option>
            <option value="1000000">${zh ? '1,000,000（百万粒子算例）' : '1,000,000 (1M-particle case)'}</option>
          </select>
        </div>
        <div class="ctrl">
          <label for="w68-prec">${zh ? '坐标精度' : 'Precision'}</label>
          <select id="w68-prec">
            <option value="4" selected>float32 (12 B/particle)</option>
            <option value="8">float64 (24 B/particle)</option>
          </select>
        </div>
        <label class="check-label">
          <input type="checkbox" id="w68-vel">
          <span>${zh ? '同时存速度 (×2)' : 'Save velocities (×2)'}</span>
        </label>
      </section>

      <div class="wb-grid-even">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '每步保存的成本（十进制仅坐标体积下界 vs 保存间隔）' : 'Cost of Saving Every Step (Decimal Coordinate-Only Lower Bound vs Stride)'}</h3>
          </div>
          <canvas id="w68-bar" class="plot" width="560" height="270"></canvas>
          <div style="margin-top:10px">
            <div class="canvas-head">
              <h3>${zh ? '积分步、轨迹帧与标量日志（中间结果）采样节奏示意' : 'Integration Steps vs Saved Frames vs Scalar Logs'}</h3>
            </div>
            <canvas id="w68-timeline" class="plot" width="560" height="125"></canvas>
          </div>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '当前模拟方案预算（实时计算，十进制单位）' : 'MD Run Budget (Live Calculation, Decimal Units)'}</h3>
            <div class="btn-group" id="w68-ens">
              <button type="button" class="btn" data-e="NVE">NVE</button>
              <button type="button" class="btn active" data-e="NVT">NVT</button>
              <button type="button" class="btn" data-e="NPT">NPT</button>
            </div>
          </div>
          <div class="metrics-grid" id="w68-metrics"></div>
          <div class="note-strip" id="w68-ens-note"></div>
          <div class="warn-strip" id="w68-warn"></div>
        </div>
      </div>
    `;

    const dtEl = container.querySelector('#w68-dt');
    const stepsEl = container.querySelector('#w68-steps');
    const strideEl = container.querySelector('#w68-stride');
    const atomsEl = container.querySelector('#w68-atoms');
    const precEl = container.querySelector('#w68-prec');
    const velEl = container.querySelector('#w68-vel');
    const barCanvas = container.querySelector('#w68-bar');
    const timeCanvas = container.querySelector('#w68-timeline');
    const metricsEl = container.querySelector('#w68-metrics');
    const ensNoteEl = container.querySelector('#w68-ens-note');
    const warnEl = container.querySelector('#w68-warn');

    let ensemble = 'NVT';

    function syncCaseButtons(dtFs, totalSteps, saveInterval, nAtoms) {
      const isCourse = Math.abs(dtFs - 5.0) < 1e-6 && totalSteps === 10000 && saveInterval === 100 && nAtoms === 216;
      const isMillion = totalSteps === 1000000 && nAtoms === 1000000;
      container.querySelector('#w68-cases button[data-case="course_lj"]').classList.toggle('active', isCourse);
      container.querySelector('#w68-cases button[data-case="million"]').classList.toggle('active', isMillion);
    }

    function render() {
      const dtFs = parseFloat(dtEl.value);
      const totalSteps = parseInt(stepsEl.value, 10);
      const saveInterval = parseInt(strideEl.value, 10);
      const nAtoms = parseInt(atomsEl.value, 10);
      const bytesPerCoord = parseInt(precEl.value, 10);
      const includeVelocities = velEl.checked;

      container.querySelector('#w68-dt-val').textContent = `${dtFs.toFixed(1)} fs`;
      container.querySelectorAll('#w68-dt-presets button').forEach(b => {
        b.classList.toggle('active', Math.abs(parseFloat(b.dataset.dt) - dtFs) < 1e-6);
      });
      container.querySelectorAll('#w68-ens button').forEach(b => {
        b.classList.toggle('active', b.dataset.e === ensemble);
      });
      syncCaseButtons(dtFs, totalSteps, saveInterval, nAtoms);

      const plan = P.computeMDRunPlan({
        dtFs, totalSteps, saveInterval, nAtoms, bytesPerCoord, includeVelocities,
      });

      // Metrics grid (base-1000 decimal units matching lecture 12 TB / 12 GB)
      metricsEl.innerHTML = [
        [zh ? '总模拟时长' : 'Total Duration', fmtDuration(plan.totalFs), 'accent'],
        [zh ? '保存轨迹帧数 (含初态)' : 'Saved Frames (incl. t=0)', plan.nFrames.toLocaleString()],
        [zh ? '帧间时间间隔' : 'Frame Spacing', fmtDuration(plan.frameIntervalPs * 1e3)],
        [zh ? '单帧仅坐标下界' : 'Coord Size / Frame', fmtBytes(plan.bytesPerFrame)],
        [zh ? '当前轨迹仅坐标下界' : 'Trajectory Lower Bound', fmtBytes(plan.totalBytes), plan.totalBytes > 50e9 ? 'warn' : 'accent'],
        [zh ? '每步都存 (stride=1)' : 'Saving Every Step (stride=1)', fmtBytes(plan.everyStepBytes), plan.everyStepBytes > 50e9 ? 'warn' : ''],
        [zh ? '减少保存带来的节省倍率' : 'Savings Factor from Striding', `${plan.reductionFactor.toFixed(1)}×`],
        [zh ? '标量日志粗估 (假设64 B/帧)' : 'Scalar Log Est. (64 B/rec)', fmtBytes(plan.scalarLogBytes)],
      ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');

      const ensNotes = {
        NVE: zh
          ? 'NVE（微正则）：关闭热浴与压浴，常用于先检查步长与积分稳定性。'
          : 'NVE: no thermostat or barostat; useful to check time-step and integrator stability first.',
        NVT: zh
          ? 'NVT（正则，本课 6.9 采用）：固定体积 + Langevin 热浴控温（300 K），无压浴；体系与热库交换能量，总机械能不必恒定。'
          : 'NVT (used in 6.9): fixed box + Langevin thermostat (300 K), no barostat; energy exchanges with the heat bath so mechanical energy need not stay constant.',
        NPT: zh
          ? 'NPT（等温等压）：同时开启热浴与压浴（如 Monte Carlo / Parrinello–Rahman），让盒子体积与密度随压力弛豫。'
          : 'NPT: thermostat + barostat (e.g., Monte Carlo / Parrinello–Rahman) allowing box volume and density to respond to pressure.',
      };
      ensNoteEl.textContent = ensNotes[ensemble];

      const dtWarn = dtFs > 2.0
        ? (zh
            ? `注：dt = ${dtFs.toFixed(1)} fs 仅适用于较重的粗粒度 LJ 模型（如 6.9），不可直接套用到无约束全原子分子模型。`
            : `Note: dt = ${dtFs.toFixed(1)} fs is for heavier coarse-grained LJ models (as in 6.9) and must not be applied directly to unconstrained all-atom models.`)
        : '';

      warnEl.textContent = (dtWarn ? dtWarn + ' ' : '') + (zh
        ? `计算口径：轨迹体积为仅坐标未压缩十进制下界（N_frames × N × ${plan.bytesPerAtomFrame} B，未计文件头/盒子信息/压缩）；标量日志粗估假设按当前保存间隔每 ${saveInterval.toLocaleString()} 步写 1 条、每条 64 字节（约含 step、t、T、U、K、E 字段），实际大小随字段与格式变化。`
        : `Assumptions: trajectory size is the decimal coordinate-only lower bound (N_frames × N × ${plan.bytesPerAtomFrame} B, excluding headers/box metadata/compression); scalar log estimate assumes 64 B/record (step, t, T, U, K, E) written every ${saveInterval.toLocaleString()} steps—actual CSV size varies with columns and formatting.`);

      // Log10 storage bar chart across strides (base-1000 decimal MB)
      const strides = [1, 10, 100, 1000, 10000];
      const bars = strides.map(st => {
        const p = P.computeMDRunPlan({ dtFs, totalSteps, saveInterval: st, nAtoms, bytesPerCoord, includeVelocities });
        return {
          stride: st,
          label: `stride=${st}`,
          sizeLabel: fmtBytes(p.totalBytes),
          bytes: p.totalBytes,
          logMB: Math.log10(Math.max(1e-4, p.totalBytes / 1e6)),
        };
      });
      const { ctx, w, h } = C.setupCanvas(barCanvas, barCanvas.clientWidth || 560, 270);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      // Measure actual monospace label widths so neither left ("stride=10000") nor right ("25.92 MB") ever clips!
      const labelFontSize = w < 380 ? 10.5 : 12;
      ctx.font = `700 ${labelFontSize}px ui-monospace, monospace`;
      const maxLeftW = Math.max(...bars.map(b => ctx.measureText(b.label).width));
      const maxRightW = Math.max(...bars.map(b => ctx.measureText(b.sizeLabel).width));
      const pad = {
        left: Math.ceil(maxLeftW) + 18,
        right: Math.ceil(maxRightW) + 18,
        top: 30,
        bottom: 20,
      };
      const pw = Math.max(60, w - pad.left - pad.right);
      const ph = h - pad.top - pad.bottom;
      const minLog = Math.min(-2, ...bars.map(b => b.logMB)) - 0.4;
      const maxLog = Math.max(1, ...bars.map(b => b.logMB)) + 0.5;
      const rowH = ph / bars.length;

      ctx.fillStyle = '#334e52';
      ctx.font = `600 ${w < 380 ? 11 : 12}px system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const chartTitle = zh
        ? (w < 400 ? '对数刻度：保存间隔 vs 仅坐标下界' : '对数刻度：保存间隔 vs 仅坐标体积下界（十进制）')
        : (w < 420 ? 'Log scale: Stride vs Coord Lower Bound' : 'Log scale: Save Stride vs Coordinate-Only Lower Bound (Decimal)');
      ctx.fillText(chartTitle, 12, 8);

      bars.forEach((b, i) => {
        const y = pad.top + i * rowH + rowH * 0.2;
        const bh = rowH * 0.58;
        const frac = Math.max(0.04, (b.logMB - minLog) / (maxLog - minLog));
        const bw = frac * pw;
        const isCurrent = b.stride === saveInterval;

        ctx.fillStyle = '#475569';
        ctx.font = `${isCurrent ? '700' : '400'} ${labelFontSize}px ui-monospace, monospace`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, pad.left - 8, y + bh / 2);

        ctx.fillStyle = b.stride === 1 ? '#dc2626' : (isCurrent ? '#087e83' : '#94b8b5');
        ctx.fillRect(pad.left, y, bw, bh);

        ctx.fillStyle = isCurrent ? '#075e63' : '#334155';
        ctx.textAlign = 'left';
        ctx.fillText(b.sizeLabel, pad.left + bw + 8, y + bh / 2);
      });

      // Timeline diagram showing integration steps vs saved frames (responsive safe text width)
      const tCtxObj = C.setupCanvas(timeCanvas, timeCanvas.clientWidth || 560, 128);
      const tctx = tCtxObj.ctx, tw = tCtxObj.w, th = tCtxObj.h;
      tctx.fillStyle = '#f8fbfa';
      tctx.fillRect(0, 0, tw, th);
      const x0 = 14, x1 = tw - 14;
      const maxLabelW = x1 - x0;
      const compact = tw < 440;

      const drawTrack = (y, label, count, color, radius) => {
        tctx.fillStyle = '#334155';
        tctx.font = `600 ${compact ? 10.5 : 11.5}px system-ui, sans-serif`;
        tctx.textAlign = 'left';
        tctx.textBaseline = 'bottom';
        tctx.fillText(label, x0, y - 6, maxLabelW);
        tctx.strokeStyle = '#cbd5e1';
        tctx.lineWidth = 1.5;
        tctx.beginPath(); tctx.moveTo(x0, y + 6); tctx.lineTo(x1, y + 6); tctx.stroke();
        tctx.fillStyle = color;
        for (let i = 0; i <= count; i++) {
          const px = x0 + ((x1 - x0) * i) / count;
          tctx.beginPath(); tctx.arc(px, y + 6, radius, 0, Math.PI * 2); tctx.fill();
        }
      };

      drawTrack(28, zh
        ? (compact ? `① 积分步（Δt=${dtFs.toFixed(1)} fs，总时长 ${fmtDuration(plan.totalFs)} 不变）` : `① 积分计算步（每步 Δt = ${dtFs.toFixed(1)} fs，改变保存间隔不改变总时长 ${fmtDuration(plan.totalFs)}）`)
        : (compact ? `1. Steps (Δt=${dtFs.toFixed(1)} fs, total ${fmtDuration(plan.totalFs)})` : `1. Integration steps (Δt = ${dtFs.toFixed(1)} fs; stride keeps duration ${fmtDuration(plan.totalFs)})`),
        48, '#94a3b8', 2.2);
      drawTrack(68, zh
        ? (compact ? `② 标量日志（假设每 ${saveInterval} 步 64 B：T, U, K）` : `② 标量日志（按假设每 ${saveInterval.toLocaleString()} 步记 64 B：T, U, K, 异类近邻等）`)
        : (compact ? `2. Scalar log (64 B / ${saveInterval} steps: T, U, K)` : `2. Scalar log (assumed 64 B every ${saveInterval.toLocaleString()} steps: T, U, K, etc.)`),
        12, '#d97706', 3.4);
      drawTrack(108, zh
        ? (compact ? `③ 轨迹帧（每 ${saveInterval} 步存 1 帧，共 ${plan.nFrames} 帧）` : `③ 轨迹构型帧（每 ${saveInterval.toLocaleString()} 步存 1 帧，共 ${plan.nFrames.toLocaleString()} 帧，间距 ${fmtDuration(plan.frameIntervalPs * 1e3)}）`)
        : (compact ? `3. Frames (every ${saveInterval} steps → ${plan.nFrames}f)` : `3. Trajectory frames (every ${saveInterval.toLocaleString()} steps → ${plan.nFrames.toLocaleString()} frames, Δt = ${fmtDuration(plan.frameIntervalPs * 1e3)})`),
        4, '#087e83', 4.6);
    }

    container.querySelector('#w68-cases button[data-case="course_lj"]').onclick = () => {
      dtEl.value = '5.0';
      stepsEl.value = '10000';
      strideEl.value = '100';
      atomsEl.value = '216';
      precEl.value = '4';
      velEl.checked = false;
      ensemble = 'NVT';
      render();
    };
    container.querySelector('#w68-cases button[data-case="million"]').onclick = () => {
      dtEl.value = '2.0';
      stepsEl.value = '1000000';
      strideEl.value = '1000';
      atomsEl.value = '1000000';
      precEl.value = '4';
      velEl.checked = false;
      ensemble = 'NPT';
      render();
    };
    container.querySelectorAll('#w68-dt-presets button').forEach(btn => {
      btn.onclick = () => { dtEl.value = btn.dataset.dt; render(); };
    });
    container.querySelectorAll('#w68-ens button').forEach(btn => {
      btn.onclick = () => {
        ensemble = btn.dataset.e;
        render();
      };
    });
    [dtEl, stepsEl, strideEl, atomsEl, precEl, velEl].forEach(el => {
      el.oninput = render;
      el.onchange = render;
    });

    render();
    return () => {};
  }

  // ===========================================================================
  // 6.9 Real OpenMM Binary LJ Trajectory Player (from data/demixing/)
  // ===========================================================================
  function mount69(container, lang) {
    const zh = lang !== 'en';
    let alive = true;
    let playing = false;
    let rafId = 0;
    let lastTick = 0;

    container.innerHTML = `
      <section class="panel toolbar" id="w69-toolbar">
        <div class="btn-group" id="w69-groups"></div>
        <div class="ctrl">
          <label for="w69-frame">${zh ? '轨迹帧' : 'Frame'}</label>
          <input id="w69-frame" type="range" min="0" max="0" step="1" value="0" disabled>
          <span class="val-chip" id="w69-frame-val">0 / 0</span>
        </div>
        <div class="btn-group">
          <button type="button" class="btn primary" id="w69-play" disabled>${zh ? '播放轨迹' : 'Play'}</button>
          <button type="button" class="btn" id="w69-view-3d">${zh ? '3D 视角' : '3D'}</button>
          <button type="button" class="btn" id="w69-view-xy">XY</button>
          <button type="button" class="btn" id="w69-view-xz">XZ</button>
        </div>
      </section>

      <div id="w69-status" class="panel muted">${zh ? '正在加载本地 OpenMM 真实模拟数据 data/demixing/manifest.json…' : 'Loading local OpenMM simulation data from data/demixing/manifest.json…'}</div>

      <div class="wb-grid-2 hidden" id="w69-body">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3 id="w69-title">${zh ? '真实 OpenMM 二元 LJ 轨迹回放（拖拽可旋转 3D 盒子）' : 'Real OpenMM Binary LJ Trajectory (Drag to Rotate 3D Box)'}</h3>
            <div class="legend-inline">
              <span class="legend-dot"><i class="swatch" style="background:#3b82f6"></i>${zh ? 'A 类 LJ 粒子' : 'Type A LJ'}</span>
              <span class="legend-dot"><i class="swatch" style="background:#f97316"></i>${zh ? 'B 类 LJ 粒子' : 'Type B LJ'}</span>
            </div>
          </div>
          <canvas id="w69-canvas" class="plot space-dark" width="620" height="450" style="cursor:grab"></canvas>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '当前帧信息与异类近邻比例' : 'Frame Readout & Cross-Neighbor Fraction'}</h3>
          </div>
          <canvas id="w69-curve" class="plot" width="520" height="220"></canvas>
          <div class="metrics-grid" id="w69-metrics"></div>
          <div class="warn-strip">
            ${zh
              ? '模型边界：此处 A/B 仅为两类简化 Lennard-Jones 球，不是真实油水分子（无电荷、极性与碳链）。异类近邻比例下降说明局部同类聚集，不能单独证明宏观平衡分相。真实交互式 3D 渲染请在配套 Notebook 中使用 nglview 运行。'
              : 'Model scope: A and B are simplified Lennard-Jones spheres, NOT real oil/water molecules (no charges, hydrogen bonds, or chains). A drop in AB neighbors indicates local clustering and does NOT alone prove macroscopic equilibrium phase separation. Use nglview in the companion Notebook for full interactive 3D inspection.'}
          </div>
        </div>
      </div>
    `;

    const statusEl = container.querySelector('#w69-status');
    const bodyEl = container.querySelector('#w69-body');
    const groupsEl = container.querySelector('#w69-groups');
    const frameEl = container.querySelector('#w69-frame');
    const frameVal = container.querySelector('#w69-frame-val');
    const playBtn = container.querySelector('#w69-play');
    const canvas = container.querySelector('#w69-canvas');
    const curveCanvas = container.querySelector('#w69-curve');
    const metricsEl = container.querySelector('#w69-metrics');

    let manifest = null;
    let activeGroup = null;
    let trajData = null;
    let frameIdx = 0;
    let yaw = 0.58;
    let pitch = 0.36;
    let dragging = false;
    let lastMouse = null;

    function normalizeGroups(m) {
      const list = m.groups || m.runs || m.cases || [];
      return list.map((g, i) => ({
        id: g.id || g.name || `group_${i}`,
        label: g.label || g.title || (g.cross != null ? `cross = ${g.cross}` : (g.id || `Group ${i + 1}`)),
        cross: g.cross ?? g.cross_scale ?? null,
        trajPath: g.trajectory || g.trajectory_file || g.path || `${g.id || g.name}/trajectory.json`,
        meta: g,
      }));
    }

    function extractFrameCoords(traj, analysis, idx) {
      const frames = traj.positions_nm || traj.frames || traj.positions || traj.xyz || [];
      const coords = frames[idx];
      if (!coords) return null;
      const timePs = (traj.times_ps || traj.time_ps || analysis?.series?.time_ps || [])[idx] ?? idx;
      const crossFrac = (analysis?.series?.unlike_fraction || traj.cross_fraction || [])[idx] ?? null;
      return { coords, timePs, crossFrac };
    }

    function extractTypes(traj, nAtoms) {
      const raw = traj.labels || traj.types || traj.species || [];
      if (raw.length === nAtoms) {
        return raw.map(v => (v === 1 || v === 'B' || v === 'BBB' ? 1 : 0));
      }
      const half = Math.floor(nAtoms / 2);
      return Array.from({ length: nAtoms }, (_, i) => (i < half ? 0 : 1));
    }

    let analysisData = null;

    function renderFrame() {
      if (!trajData) return;
      const frames = trajData.positions_nm || trajData.frames || trajData.positions || trajData.xyz || [];
      const nFrames = frames.length;
      if (!nFrames) return;
      frameIdx = Math.max(0, Math.min(nFrames - 1, frameIdx));
      frameEl.value = String(frameIdx);
      frameVal.textContent = `${frameIdx} / ${nFrames - 1}`;

      const frame = extractFrameCoords(trajData, analysisData, frameIdx);
      const coords = frame?.coords || [];
      const nAtoms = coords.length;
      const types = extractTypes(trajData, nAtoms);
      const boxL = trajData.box_nm || activeGroup?.meta?.box_nm || 2.16;
      const halfL = boxL * 0.5;

      const { ctx, w, h } = C.setupCanvas(canvas, canvas.clientWidth || 620, 450);
      ctx.fillStyle = '#0f1c24';
      ctx.fillRect(0, 0, w, h);

      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
      const camDist = boxL * 2.7;
      const focal = Math.min(w, h) * 0.92;
      const cx = w * 0.5, cy = h * 0.5;

      function project(x, y, z) {
        const dx = x - halfL, dy = y - halfL, dz = z - halfL;
        const rx = dx * cosY - dz * sinY;
        const rz1 = dx * sinY + dz * cosY;
        const ry = dy * cosP - rz1 * sinP;
        const rz = dy * sinP + rz1 * cosP;
        const depth = Math.max(0.2, camDist - rz);
        const s = focal / depth;
        return { sx: cx + rx * s, sy: cy - ry * s, rz, scale: s };
      }

      // Draw periodic box wireframe
      const corners = [
        [0, 0, 0], [boxL, 0, 0], [boxL, boxL, 0], [0, boxL, 0],
        [0, 0, boxL], [boxL, 0, boxL], [boxL, boxL, boxL], [0, boxL, boxL],
      ].map(c => project(c[0], c[1], c[2]));
      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      ctx.strokeStyle = 'rgba(148, 226, 213, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const [a, b] of edges) {
        ctx.moveTo(corners[a].sx, corners[a].sy);
        ctx.lineTo(corners[b].sx, corners[b].sy);
      }
      ctx.stroke();

      // Depth-sorted spheres
      const projected = coords.map((pt, i) => {
        const x = ((pt[0] % boxL) + boxL) % boxL;
        const y = ((pt[1] % boxL) + boxL) % boxL;
        const z = ((pt[2] % boxL) + boxL) % boxL;
        const p = project(x, y, z);
        return { ...p, type: types[i] };
      });
      projected.sort((a, b) => a.rz - b.rz);

      const sphereR = 0.145; // nm visual radius for LJ sphere
      for (const p of projected) {
        const rPx = Math.max(3.2, sphereR * p.scale);
        const shade = Math.max(0.45, Math.min(1, 0.72 + p.rz / (boxL * 1.4)));
        ctx.fillStyle = p.type === 0
          ? `rgba(${Math.round(59 * shade)}, ${Math.round(130 * shade)}, ${Math.round(246 * shade)}, 0.94)`
          : `rgba(${Math.round(249 * shade)}, ${Math.round(115 * shade)}, ${Math.round(22 * shade)}, 0.94)`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 28, 36, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Cross-neighbor fraction curve from real analysis.json series
      const seriesPts = [];
      const uFrac = analysisData?.series?.unlike_fraction || [];
      const tArr = analysisData?.series?.time_ps || trajData.times_ps || [];
      for (let i = 0; i < uFrac.length; i++) {
        seriesPts.push({ x: tArr[i] ?? i, y: uFrac[i] * 100 });
      }
      if (seriesPts.length) {
        C.drawLinePlot(curveCanvas, {
          width: curveCanvas.clientWidth || 520,
          height: 220,
          title: zh ? '异类近邻比例 unlike_fraction (%)' : 'Unlike-Neighbor Fraction (%)',
          xLabel: zh ? '时间 t (ps)' : 'Time t (ps)',
          yMin: 0,
          yMax: 60,
          vLines: [{ x: frame.timePs, color: '#dc2626' }],
          series: [{ label: 'AB %', color: '#087e83', width: 2.2, data: seriesPts }],
        });
      }

      const crossStr = activeGroup?.cross != null ? `cross = ${activeGroup.cross}` : (activeGroup?.label || '—');
      const sum = analysisData?.summary;
      const summaryStr = sum && sum.initial_unlike_fraction != null && sum.final_unlike_fraction != null
        ? `${(sum.initial_unlike_fraction * 100).toFixed(1)}% → ${(sum.final_unlike_fraction * 100).toFixed(1)}%`
        : '—';
      metricsEl.innerHTML = [
        [zh ? '模拟组 / 来源' : 'Case / Source', `${crossStr} (${trajData.source || 'OpenMM'})`, 'accent'],
        [zh ? '帧 / 时刻' : 'Frame / Time', `${frameIdx}/${nFrames - 1} (${Number(frame.timePs).toFixed(1)} ps)`],
        [zh ? '粒子数 / 盒长' : 'N / Box L', `${nAtoms} / ${Number(boxL).toFixed(2)} nm`],
        [zh ? '当前帧异类近邻' : 'Frame AB %', frame.crossFrac != null ? `${(frame.crossFrac * 100).toFixed(1)}%` : '—', 'accent'],
        [zh ? '初态 → 末态 (summary)' : 'Init → Final (summary)', summaryStr, 'accent'],
        [zh ? '后期均值 (40–50 ps)' : 'Late Mean AB %', sum?.late_mean_unlike_fraction != null ? `${(sum.late_mean_unlike_fraction * 100).toFixed(1)}%` : '—'],
      ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    }

    async function loadGroup(grp) {
      activeGroup = grp;
      playing = false;
      playBtn.textContent = zh ? '播放轨迹' : 'Play';
      groupsEl.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.gid === grp.id));
      statusEl.classList.remove('hidden');
      statusEl.textContent = zh ? `正在加载 ${grp.label} 真实轨迹…` : `Loading real trajectory for ${grp.label}…`;
      try {
        const baseDemix = new URL('../data/demixing/', location.href);
        const trajUrl = new URL(grp.trajPath, baseDemix);
        const fetches = [fetch(trajUrl, { cache: 'no-store' })];
        if (grp.meta?.analysis) {
          fetches.push(fetch(new URL(grp.meta.analysis, baseDemix), { cache: 'no-store' }));
        }
        const responses = await Promise.all(fetches);
        if (!responses[0].ok) throw new Error(`HTTP ${responses[0].status}`);
        trajData = await responses[0].json();
        analysisData = responses[1] && responses[1].ok ? await responses[1].json() : null;
        if (!alive) return;
        const nFrames = (trajData.positions_nm || trajData.frames || []).length;
        frameEl.max = String(Math.max(0, nFrames - 1));
        frameEl.disabled = nFrames <= 1;
        playBtn.disabled = nFrames <= 1;
        frameIdx = 0;
        statusEl.classList.add('hidden');
        bodyEl.classList.remove('hidden');
        renderFrame();
      } catch (err) {
        if (!alive) return;
        statusEl.textContent = zh
          ? `无法读取轨迹文件（${grp.trajPath}：${err.message}）。请确认已运行 OpenMM 生成本地真实轨迹数据。`
          : `Could not load trajectory (${grp.trajPath}: ${err.message}). Generate local OpenMM trajectory data first.`;
      }
    }

    function tick(ts) {
      if (!playing || !alive || !trajData) return;
      if (ts - lastTick >= 90) {
        lastTick = ts;
        const nFrames = (trajData.positions_nm || trajData.frames || []).length;
        frameIdx = (frameIdx + 1) % Math.max(1, nFrames);
        renderFrame();
      }
      rafId = requestAnimationFrame(tick);
    }

    playBtn.onclick = () => {
      playing = !playing;
      playBtn.textContent = playing ? (zh ? '暂停' : 'Pause') : (zh ? '播放轨迹' : 'Play');
      if (playing) { lastTick = 0; rafId = requestAnimationFrame(tick); }
    };
    frameEl.oninput = () => {
      playing = false;
      playBtn.textContent = zh ? '播放轨迹' : 'Play';
      frameIdx = parseInt(frameEl.value, 10);
      renderFrame();
    };
    container.querySelector('#w69-view-3d').onclick = () => { yaw = 0.58; pitch = 0.36; renderFrame(); };
    container.querySelector('#w69-view-xy').onclick = () => { yaw = 0; pitch = 0; renderFrame(); };
    container.querySelector('#w69-view-xz').onclick = () => { yaw = 0; pitch = Math.PI / 2 - 0.01; renderFrame(); };

    canvas.onpointerdown = e => { dragging = true; lastMouse = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = e => {
      if (!dragging || !lastMouse) return;
      yaw += (e.clientX - lastMouse.x) * 0.01;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + (e.clientY - lastMouse.y) * 0.01));
      lastMouse = { x: e.clientX, y: e.clientY };
      renderFrame();
    };
    canvas.onpointerup = () => { dragging = false; };

    (async () => {
      if (location.protocol === 'file:') {
        statusEl.textContent = zh
          ? '请通过本地 HTTP 服务打开本页以加载 data/demixing/manifest.json 真实轨迹数据（本页不使用手工伪造动画）。'
          : 'Open via local HTTP server to load real trajectory data from data/demixing/manifest.json (no synthetic fallback animation).';
        return;
      }
      try {
        const res = await fetch('../data/demixing/manifest.json', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        manifest = await res.json();
        if (!alive) return;
        const groups = normalizeGroups(manifest);
        if (!groups.length) throw new Error('manifest contains no groups');
        groupsEl.replaceChildren();
        for (const grp of groups) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn';
          btn.dataset.gid = grp.id;
          btn.textContent = grp.label;
          btn.onclick = () => loadGroup(grp);
          groupsEl.append(btn);
        }
        loadGroup(groups[0]);
      } catch {
        if (!alive) return;
        statusEl.innerHTML = zh
          ? '等待本地真实 OpenMM 轨迹数据 <code>data/demixing/manifest.json</code>。本工作台严格播放真实模拟轨迹，不提供手工伪造动画；在配套 Jupyter Notebook 中可直接运行 OpenMM 并用 <code>nglview</code> 交互观察。'
          : 'Waiting for local OpenMM simulation data at <code>data/demixing/manifest.json</code>. This player strictly renders real computed trajectories (no fabricated animation); run the companion Notebook for live OpenMM + <code>nglview</code>.';
      }
    })();

    return () => { alive = false; playing = false; cancelAnimationFrame(rafId); };
  }

  // ===========================================================================
  // 6.10 Real RDF (AA / AB / BB) & Temperature / Energy Analysis Viewer
  // ===========================================================================
  function mount610(container, lang) {
    const zh = lang !== 'en';
    let alive = true;

    container.innerHTML = `
      <section class="panel toolbar">
        <div class="btn-group" id="w610-groups"></div>
        <div class="btn-group" id="w610-windows">
          <button type="button" class="btn" data-w="early">${zh ? '前期窗口 (0–10 ps)' : 'Early (0–10 ps)'}</button>
          <button type="button" class="btn active" data-w="late">${zh ? '后期窗口 (40–50 ps)' : 'Late (40–50 ps)'}</button>
        </div>
        <div class="btn-group">
          <label class="check-label"><input type="checkbox" id="w610-aa" checked><span>g_AA(r)</span></label>
          <label class="check-label"><input type="checkbox" id="w610-ab" checked><span>g_AB(r)</span></label>
          <label class="check-label"><input type="checkbox" id="w610-bb" checked><span>g_BB(r)</span></label>
        </div>
      </section>

      <div id="w610-status" class="panel muted">${zh ? '正在加载本地真实分析数据 data/demixing/manifest.json…' : 'Loading real analysis data from data/demixing/manifest.json…'}</div>

      <div class="wb-grid-even hidden" id="w610-body">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '径向分布函数 RDF（AA / AB / BB，截断至半盒长 L/2）' : 'Radial Distribution Function RDF (AA / AB / BB up to L/2)'}</h3>
          </div>
          <canvas id="w610-rdf" class="plot" width="560" height="300"></canvas>
          <div class="note-strip" id="w610-rdf-note">
            ${zh
              ? '归一化基准 g(r) = 1 对应均匀全局密度（finite-N global-density）；周期性边界条件下有效统计半径不超过半盒长 L/2。'
              : 'g(r) = 1 corresponds to uniform global density (finite-N global-density); under PBC minimum-image convention, RDF is valid up to half box length L/2.'}
          </div>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '温度 T(t) 与能量随时间演化（绿线标注当前 RDF 采样窗口）' : 'Temperature T(t) & Energy Evolution (Green = Active RDF Window)'}</h3>
          </div>
          <canvas id="w610-temp" class="plot" width="560" height="165"></canvas>
          <div style="margin-top:10px">
            <canvas id="w610-energy" class="plot" width="560" height="165"></canvas>
          </div>
          <div class="metrics-grid" id="w610-metrics"></div>
        </div>
      </div>
    `;

    const statusEl = container.querySelector('#w610-status');
    const bodyEl = container.querySelector('#w610-body');
    const groupsEl = container.querySelector('#w610-groups');
    const rdfCanvas = container.querySelector('#w610-rdf');
    const tempCanvas = container.querySelector('#w610-temp');
    const energyCanvas = container.querySelector('#w610-energy');
    const metricsEl = container.querySelector('#w610-metrics');
    const rdfNoteEl = container.querySelector('#w610-rdf-note');
    const aaEl = container.querySelector('#w610-aa');
    const abEl = container.querySelector('#w610-ab');
    const bbEl = container.querySelector('#w610-bb');

    let loadedCases = [];
    let activeIdx = 0;
    let windowKey = 'late';

    function render() {
      const entry = loadedCases[activeIdx];
      if (!entry) return;
      const { meta, analysis } = entry;
      groupsEl.querySelectorAll('button').forEach((b, i) => b.classList.toggle('active', i === activeIdx));
      container.querySelectorAll('#w610-windows button').forEach(b => b.classList.toggle('active', b.dataset.w === windowKey));

      const rdf = analysis.rdf || {};
      const rVals = rdf.r_nm || [];
      const winObj = rdf.windows?.[windowKey] || rdf.windows?.late || Object.values(rdf.windows || {})[0] || {};
      const gAA = winObj.AA || [];
      const gAB = winObj.AB || [];
      const gBB = winObj.BB || [];
      const halfBox = (meta.box_nm || 2.16) * 0.5;

      const rdfSeries = [];
      if (aaEl.checked && gAA.length) rdfSeries.push({ label: 'g_AA(r)', color: '#2563eb', width: 2.2, data: rVals.map((r, i) => ({ x: r, y: gAA[i] })) });
      if (abEl.checked && gAB.length) rdfSeries.push({ label: 'g_AB(r)', color: '#dc2626', width: 2.2, data: rVals.map((r, i) => ({ x: r, y: gAB[i] })) });
      if (bbEl.checked && gBB.length) rdfSeries.push({ label: 'g_BB(r)', color: '#ea580c', width: 2.0, dash: [5, 3], data: rVals.map((r, i) => ({ x: r, y: gBB[i] })) });

      C.drawLinePlot(rdfCanvas, {
        width: rdfCanvas.clientWidth || 560,
        height: 300,
        title: `g(r) [${winObj.start_ps ?? 0}–${winObj.end_ps ?? 50} ps, ${winObj.frames ?? 0} ${zh ? '帧' : 'frames'}]`,
        xLabel: 'r (nm)',
        xMin: 0,
        xMax: halfBox * 1.04,
        yMin: 0,
        hLines: [{ y: 1.0, color: '#64748b', label: 'g(r) = 1' }],
        vLines: [{ x: halfBox, color: '#087e83' }],
        series: rdfSeries,
      });

      rdfNoteEl.textContent = zh
        ? `归一化方式：${rdf.normalization || 'finite-N global-density'}（g(r) = 1 为全局均匀密度参考）；竖线为半盒长 L/2 = ${halfBox.toFixed(2)} nm，超过半盒长将受周期镜像截断影响。`
        : `Normalization: ${rdf.normalization || 'finite-N global-density'} (g(r) = 1 = uniform density); vertical line marks half box length L/2 = ${halfBox.toFixed(2)} nm.`;

      const ts = analysis.series || {};
      const tPs = ts.time_ps || [];
      const tempK = ts.temperature_K || [];
      const potE = ts.potential_energy_kJ_mol || [];
      const totE = ts.total_energy_kJ_mol || [];

      const winVLines = (winObj.start_ps != null && winObj.end_ps != null)
        ? [{ x: winObj.start_ps, color: '#10b981' }, { x: winObj.end_ps, color: '#10b981' }]
        : [];

      if (tPs.length && tempK.length) {
        C.drawLinePlot(tempCanvas, {
          width: tempCanvas.clientWidth || 560,
          height: 165,
          title: zh ? '温度 T (K)' : 'Temperature T (K)',
          xLabel: 't (ps)',
          hLines: [{ y: meta.temperature_K || 300, color: '#94a3b8', label: `${meta.temperature_K || 300} K` }],
          vLines: winVLines,
          series: [{ label: 'T (K)', color: '#ea580c', width: 1.9, data: tPs.map((t, i) => ({ x: t, y: tempK[i] })) }],
        });
      }

      const eSeries = [];
      if (tPs.length && potE.length) eSeries.push({ label: 'U', color: '#087e83', width: 1.9, data: tPs.map((t, i) => ({ x: t, y: potE[i] })) });
      if (tPs.length && totE.length) eSeries.push({ label: 'E_tot', color: '#2563eb', width: 1.7, dash: [5, 3], data: tPs.map((t, i) => ({ x: t, y: totE[i] })) });
      if (eSeries.length) {
        C.drawLinePlot(energyCanvas, {
          width: energyCanvas.clientWidth || 560,
          height: 165,
          title: zh ? '势能 U 与总能量 E_tot (kJ/mol)' : 'Potential U & Total Energy E_tot (kJ/mol)',
          xLabel: 't (ps)',
          vLines: winVLines,
          series: eSeries,
        });
      }

      const sum = analysis.summary || {};
      metricsEl.innerHTML = [
        [zh ? '当前分组' : 'Case', `cross = ${meta.cross}`, 'accent'],
        [zh ? '半盒长 L/2' : 'Half-box L/2', `${halfBox.toFixed(2)} nm`],
        [zh ? 'RDF 采样窗口' : 'RDF Window', `${winObj.start_ps ?? 0}–${winObj.end_ps ?? 50} ps (${winObj.frames ?? 0}f)`, 'accent'],
        [zh ? '后期平均温度' : 'Late Mean T', sum.late_mean_temperature_K != null ? `${sum.late_mean_temperature_K.toFixed(1)} K` : '—'],
        [zh ? '初始异类近邻' : 'Initial AB %', sum.initial_unlike_fraction != null ? `${(sum.initial_unlike_fraction * 100).toFixed(1)}%` : '—'],
        [zh ? '后期异类近邻' : 'Late Mean AB %', sum.late_mean_unlike_fraction != null ? `${(sum.late_mean_unlike_fraction * 100).toFixed(1)}%` : '—', 'accent'],
      ].map(([k, v, cls]) => `<div class="metric-box ${cls || ''}"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    }

    container.querySelectorAll('#w610-windows button').forEach(btn => {
      btn.onclick = () => { windowKey = btn.dataset.w; render(); };
    });
    [aaEl, abEl, bbEl].forEach(el => { el.onchange = render; });

    (async () => {
      if (location.protocol === 'file:') {
        statusEl.textContent = zh
          ? '请通过本地 HTTP 服务打开本页以加载真实 RDF 与能量分析数据 data/demixing/manifest.json。'
          : 'Open via local HTTP server to load real RDF & energy analysis data from data/demixing/manifest.json.';
        return;
      }
      try {
        const baseDemix = new URL('../data/demixing/', location.href);
        const mRes = await fetch(new URL('manifest.json', baseDemix), { cache: 'no-store' });
        if (!mRes.ok) throw new Error(`HTTP ${mRes.status}`);
        const manifest = await mRes.json();
        const cases = manifest.cases || [];
        const fetched = await Promise.all(
          cases.map(async c => {
            const aRes = await fetch(new URL(c.analysis, baseDemix), { cache: 'no-store' });
            if (!aRes.ok) throw new Error(`${c.analysis} HTTP ${aRes.status}`);
            return { meta: c, analysis: await aRes.json() };
          })
        );
        if (!alive) return;
        loadedCases = fetched;
        // Default to the weak-unlike case (cross = 0.2) if present so RDF AA vs AB separation is immediately clear
        const weakIdx = loadedCases.findIndex(x => Number(x.meta.cross) < 0.5);
        activeIdx = weakIdx >= 0 ? weakIdx : 0;

        groupsEl.replaceChildren();
        loadedCases.forEach((entry, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn';
          btn.textContent = `${entry.meta.label || entry.meta.id} (cross=${entry.meta.cross})`;
          btn.onclick = () => { activeIdx = idx; render(); };
          groupsEl.append(btn);
        });
        statusEl.classList.add('hidden');
        bodyEl.classList.remove('hidden');
        render();
      } catch (err) {
        if (!alive) return;
        statusEl.innerHTML = zh
          ? `无法加载本地真实分析数据（${err.message}）。本页严格读取真实计算的 <code>analysis.json</code>，不伪造 RDF 或能量曲线。`
          : `Could not load real analysis data (${err.message}). This viewer reads real <code>analysis.json</code> and does not fabricate RDF or energy curves.`;
      }
    })();

    return () => { alive = false; };
  }

  // ===========================================================================
  // 6.11 MD Software, Force Fields, Websites & Communities (No Fake Simulation!)
  // ===========================================================================
  function mount611(container, lang) {
    const zh = lang !== 'en';
    let alive = true;

    container.innerHTML = `
      <section class="panel">
        <div class="canvas-head">
          <h2>${zh ? '分子动力学常用软件、力场、学习网站与交流渠道' : 'MD Software, Force Fields, Websites & Communities'}</h2>
          <span class="muted" id="w611-src">${zh ? '本节为学习资源索引，不附加模拟动画' : 'Curated resource directory (no synthetic simulation)'}</span>
        </div>
        <div class="res-grid" id="w611-grid"></div>
        <div class="note-strip" id="w611-qq"></div>
      </section>
    `;

    const gridEl = container.querySelector('#w611-grid');
    const srcEl = container.querySelector('#w611-src');
    const qqEl = container.querySelector('#w611-qq');

    function renderResourceList(data) {
      const items = data.resources || [];
      const groups = [
        {
          title: zh ? '常用 MD 软件' : 'MD Software',
          items: items.filter(r => r.category === 'software'),
        },
        {
          title: zh ? '常见力场与势函数库' : 'Force Fields & Potentials',
          items: items.filter(r => r.category === 'forcefield'),
        },
        {
          title: zh ? '轨迹可视化与分析工具' : 'Visualization & Analysis Tools',
          items: items.filter(r => r.category === 'visualization' || r.category === 'analysis'),
        },
        {
          title: zh ? '社区与交流网站' : 'Communities & Forums',
          items: items.filter(r => r.category === 'community'),
        },
      ];

      gridEl.innerHTML = groups.map(sec => {
        const sorted = [...sec.items].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
        return `
        <div class="res-card">
          <h3>${sec.title}</h3>
          <ul class="res-list">
            ${sorted.map(item => {
              const desc = zh ? (item.description_zh || item.zh || '') : (item.description_en || item.en || '');
              const badge = item.featured ? `<span class="card-tag" style="margin-left:6px">${zh ? '重点推荐' : 'Featured'}</span>` : '';
              const link = item.url
                ? `<a href="${item.url}" target="_blank" rel="noopener noreferrer"><strong>${item.name}</strong> ↗</a>${badge}`
                : `<strong>${item.name}</strong>${badge}`;
              return `<li class="${item.featured ? 'featured-item' : ''}"><div>${link}</div><span class="res-desc">${desc}</span></li>`;
            }).join('')}
          </ul>
        </div>`;
      }).join('');

      const qqList = data.qq_groups || [];
      if (qqList.length) {
        const statusText = zh
          ? (data.qq_status_zh || '教师提供的推荐清单；群号已按原信息录入，未验证当前入群状态，非官方认证。')
          : (data.qq_status_en || 'Instructor recommendations, transcribed as supplied; current admission status has not been verified (not officially endorsed).');
        const qqCard = document.createElement('div');
        qqCard.className = 'res-card';
        qqCard.style.gridColumn = '1 / -1';
        qqCard.innerHTML = `
          <h3>${zh ? '教师推荐 QQ 交流群（点击群号右侧按钮可复制）' : 'Instructor-Recommended QQ Groups (Copyable Numbers)'}</h3>
          <p class="muted" style="margin-bottom:10px">${statusText} ${zh ? '（非官方认证）' : '(Not officially verified)'}</p>
          <ul class="res-list qq-grid">
            ${qqList.map(q => {
              const desc = zh ? (q.description_zh || '') : (q.description_en || q.description_zh || '');
              const srcTag = zh ? '教师推荐' : (q.source || 'Instructor rec.');
              return `
                <li class="qq-item">
                  <div class="qq-row">
                    <strong>${q.name}</strong>
                    <span class="card-tag">${srcTag}</span>
                  </div>
                  <div class="qq-row">
                    <code class="val-chip qq-num">${q.number}</code>
                    <button type="button" class="btn qq-copy" data-copy="${q.number}">${zh ? '复制群号' : 'Copy'}</button>
                  </div>
                  <span class="res-desc">${desc}</span>
                </li>`;
            }).join('')}
          </ul>
        `;
        qqCard.querySelectorAll('.qq-copy').forEach(btn => {
          btn.onclick = async () => {
            const num = btn.dataset.copy;
            try {
              await navigator.clipboard.writeText(num);
              btn.textContent = zh ? '已复制 ✓' : 'Copied ✓';
            } catch {
              btn.textContent = num;
            }
            setTimeout(() => { if (alive) btn.textContent = zh ? '复制群号' : 'Copy'; }, 1600);
          };
        });
        gridEl.append(qqCard);
        qqEl.textContent = statusText;
      } else {
        qqEl.textContent = zh
          ? `QQ 群状态：${data.qq_status_zh || '未指定（待教师后续补充，不编造群号）'}`
          : `QQ Groups: ${data.qq_status_en || 'Not specified (to be supplied by the instructor; no number fabricated)'}`;
      }
      if (data.checked_date) {
        srcEl.textContent = zh
          ? `已加载本地 data/md_resources.json（核对日期 ${data.checked_date}）· 本节不附加模拟`
          : `Loaded data/md_resources.json (checked ${data.checked_date}) · Resource directory only`;
      }
    }

    (async () => {
      if (location.protocol === 'file:') {
        qqEl.textContent = zh
          ? '请通过本地 HTTP 服务打开以读取 data/md_resources.json；QQ 群未指定（不编造群号）。'
          : 'Open via local HTTP server to load data/md_resources.json; QQ groups not specified.';
        return;
      }
      try {
        const res = await fetch('../data/md_resources.json', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!alive) return;
        renderResourceList(json);
      } catch (err) {
        if (!alive) return;
        qqEl.textContent = zh
          ? `无法读取 data/md_resources.json（${err.message}）。QQ 群未指定（不编造群号）。`
          : `Could not load data/md_resources.json (${err.message}). QQ groups not specified.`;
      }
    })();

    return () => { alive = false; };
  }

  // ===========================================================================
  // 6.12 Small-Molecule Ice Growth Inhibition Case (Migrated Original Figures)
  // ===========================================================================
  const ICE_FIGURES = [
    {
      id: 'fig4-1',
      file: 'fig4-1.png',
      zhTitle: '图 4-1 · 冷台显微照片与晶界识别',
      enTitle: 'Fig 4-1 · Cold-Stage Micrographs & Grain Boundaries',
      zhPrompts: [
        '核对标尺单位（微米尺度），对比实验视野中的多晶粒统计与分子模拟的纳米尺度单界面。',
        '结合第四课实例分割思路，在图 c 中找出可能漏分或误分的晶界位置。',
      ],
      enPrompts: [
        'Read the micron scale bar and contrast macroscopic multi-grain experiments with nanoscale single-interface MD.',
        'Using Lesson 04 segmentation ideas, spot possible missed or merged grain boundaries in panel c.',
      ],
    },
    {
      id: 'fig4-4',
      file: 'fig4-4.jpeg',
      zhTitle: '图 4-4 · 冷台冰晶再结晶实验对照',
      enTitle: 'Fig 4-4 · Cold-Stage Ice Recrystallization Comparison',
      zhPrompts: [
        '比较同浓度条件下不同氨基酸组的平均晶粒尺寸差异（如 Phe 组晶粒更小）。',
        '注意：宏观冷台平均晶粒尺寸与单个晶面生长速率不能直接等价换算。',
      ],
      enPrompts: [
        'Compare mean ice grain sizes across amino acid groups at the same concentration (e.g., smaller grains with Phe).',
        'Note: macroscopic mean grain size cannot be converted 1-to-1 from a single simulated crystal face velocity.',
      ],
    },
    {
      id: 'fig4-5',
      file: 'fig4-5.png',
      zhTitle: '图 4-5 · 冰面位置随时间演化（His vs Phe）',
      enTitle: 'Fig 4-5 · Ice Front Position vs Time (His vs Phe)',
      zhPrompts: [
        '辨认灰色冰前沿与彩色溶质位置，具体接触/吞没判据需查原方法。',
        '可在左图约 40–100 ns 区间读数估算表观速率（提示：1 nm/ns = 1 m/s），再与右图 Phe 附近的界面停滞对比。',
      ],
      enPrompts: [
        'Identify the gray ice front and colored solute positions; check the original methods for the exact contact/engulfment criteria.',
        'Estimate the apparent slope between ~40–100 ns on the left (1 nm/ns = 1 m/s) and contrast with the interface pausing near Phe on the right.',
      ],
    },
    {
      id: 'fig4-6',
      file: 'fig4-6.png',
      zhTitle: '图 4-6 · 停留时间与冰面生长速率统计',
      enTitle: 'Fig 4-6 · Residence Time & Growth Rate Statistics',
      zhPrompts: [
        '观察重复观察的分布，样本独立性和误差棒定义须查原始方法。',
        '注意在观察截止时间内尚未被越过的记录，其截尾处理与统计口径同样需核对原方法。',
      ],
      enPrompts: [
        'Inspect the distribution of repeated observations; check the original methods for sample independence and error-bar definitions.',
        'Note runs not engulfed within the observation window; verify how censored observations are handled in the original methods.',
      ],
    },
    {
      id: 'fig3-2',
      file: 'fig3-2.png',
      zhTitle: '图 3-2 · 冰种–水层–氨基酸平板模拟体系',
      enTitle: 'Fig 3-2 · Ice Seed–Water–Amino Acid Slab Setup',
      zhPrompts: [
        '在图中辨认中心冰种、两侧冰水界面及向相反方向推进的生长区域。',
        '若使用含真空的平板盒，不应把真空体积直接算入液体密度；具体边界条件与控压设置需核对原始方法。',
      ],
      enPrompts: [
        'Identify the central ice seed, two ice–water interfaces, and opposite growth regions.',
        'If a slab box includes vacuum layers, do not include vacuum volume in liquid density; verify exact boundary and barostat settings in the original methods.',
      ],
    },
    {
      id: 'fig3-6',
      file: 'fig3-6.png',
      zhTitle: '图 3-6 · Met 与甲硫氨酸亚砜体系冰生长快照',
      enTitle: 'Fig 3-6 · Ice Growth Snapshots: Met vs Met(O)–OH',
      zhPrompts: [
        '对比不同时刻两类小分子在冰面附近的停留状态与冰层推进厚度。',
        '思考：更换初始随机速度后，单次模拟中分子首次结合的时刻是否会完全相同？',
      ],
      enPrompts: [
        'Compare molecule binding near the ice front and ice layer thickness across timestamps.',
        'Ask: if initial random velocities change, would the first binding time in a single run stay identical?',
      ],
    },
    {
      id: 'fig3-7',
      file: 'fig3-7.png',
      zhTitle: '图 3-7 · 冰分子数随时间变化',
      enTitle: 'Fig 3-7 · Ice Molecule Count vs Time',
      zhPrompts: [
        '先看前段再看后段：模拟时长不足可能错过两组体系在后期的分化趋势。',
        '比较曲线与阴影；阴影的统计定义需查原始方法。同盒两界面不可自动当独立重复。',
      ],
      enPrompts: [
        'Compare early versus later times: stopping too early can miss divergence between systems.',
        'Compare the curves and shaded bands; check the original methods for the statistical definition of the shading. Two interfaces in the same box cannot automatically be treated as independent replicates.',
      ],
    },
    {
      id: 'fig3-9',
      file: 'fig3-9.png',
      zhTitle: '图 3-9 · 亚砜结合构型与氧–氧距离匹配分布',
      enTitle: 'Fig 3-9 · Sulfoxide Binding Geometry & O–O Distance Match',
      zhPrompts: [
        '对比溶液中、结合后两氧间距分布与冰晶格氧间距的重叠程度。',
        '注意结论边界：几何匹配支持结合机制假说，但仅凭距离分布不能直接得出结合自由能。',
      ],
      enPrompts: [
        'Compare solution vs bound O–O distance distributions against the ice lattice O–O spacing.',
        'Mind the boundary: geometric matching supports a binding mechanism but does not directly compute binding free energy.',
      ],
    },
  ];

  function mount612(container, lang) {
    const zh = lang !== 'en';
    let activeIdx = 0;
    let zoomed = false;

    container.innerHTML = `
      <section class="panel">
        <div class="canvas-head">
          <h2>${zh ? '小分子抑制冰晶生长案例：论文原图浏览与读图提示' : 'Small-Molecule Ice Growth Inhibition: Original Figures & Reading Prompts'}</h2>
          <div class="btn-group">
            <button type="button" class="btn" id="w612-prev">← ${zh ? '上一张' : 'Prev'}</button>
            <button type="button" class="btn" id="w612-next">${zh ? '下一张' : 'Next'} →</button>
            <button type="button" class="btn" id="w612-zoom">${zh ? '放大查看' : 'Toggle Zoom'}</button>
            <a class="btn" id="w612-open" target="_blank" rel="noopener">${zh ? '新窗口看原图 ↗' : 'Open Original ↗'}</a>
          </div>
        </div>
        <div class="ice-thumbs" id="w612-thumbs"></div>
      </section>

      <div class="wb-grid-2">
        <div class="canvas-card">
          <div class="canvas-head">
            <h3 id="w612-fig-title"></h3>
            <span class="muted" id="w612-fig-path"></span>
          </div>
          <div class="ice-stage" id="w612-stage">
            <img id="w612-img" alt="">
          </div>
        </div>

        <div class="canvas-card">
          <div class="canvas-head">
            <h3>${zh ? '读图提示' : 'Reading Prompts'}</h3>
          </div>
          <ul class="ice-prompts" id="w612-prompts"></ul>
          <div class="note-strip">
            ${zh
              ? '数据来源说明：本节仅展示迁移至 references/ice/ 的原始论文与实验图像，配合读图练习；不伪造任何冰生长模拟轨迹或合成曲线。'
              : 'Provenance: This view displays only the original research figures migrated to references/ice/ with brief reading prompts; no synthetic ice-growth trajectories or fabricated curves are generated.'}
          </div>
        </div>
      </div>
    `;

    const thumbsEl = container.querySelector('#w612-thumbs');
    const titleEl = container.querySelector('#w612-fig-title');
    const pathEl = container.querySelector('#w612-fig-path');
    const imgEl = container.querySelector('#w612-img');
    const stageEl = container.querySelector('#w612-stage');
    const promptsEl = container.querySelector('#w612-prompts');
    const openEl = container.querySelector('#w612-open');
    const zoomBtn = container.querySelector('#w612-zoom');

    ICE_FIGURES.forEach((fig, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.textContent = fig.id;
      btn.onclick = () => { activeIdx = idx; render(); };
      thumbsEl.append(btn);
    });

    function render() {
      const fig = ICE_FIGURES[activeIdx];
      const relUrl = `../references/ice/${fig.file}`;
      thumbsEl.querySelectorAll('button').forEach((b, i) => b.classList.toggle('active', i === activeIdx));
      titleEl.textContent = zh ? fig.zhTitle : fig.enTitle;
      pathEl.textContent = `references/ice/${fig.file}`;
      imgEl.src = relUrl;
      imgEl.alt = zh ? fig.zhTitle : fig.enTitle;
      openEl.href = relUrl;
      stageEl.classList.toggle('zoomed', zoomed);
      zoomBtn.textContent = zoomed ? (zh ? '恢复适应窗口' : 'Fit View') : (zh ? '放大查看' : 'Zoom In');
      promptsEl.innerHTML = (zh ? fig.zhPrompts : fig.enPrompts).map(p => `<li>${p}</li>`).join('');
    }

    container.querySelector('#w612-prev').onclick = () => { activeIdx = (activeIdx - 1 + ICE_FIGURES.length) % ICE_FIGURES.length; render(); };
    container.querySelector('#w612-next').onclick = () => { activeIdx = (activeIdx + 1) % ICE_FIGURES.length; render(); };
    zoomBtn.onclick = () => { zoomed = !zoomed; render(); };
    imgEl.onclick = () => { zoomed = !zoomed; render(); };

    render();
    return () => {};
  }

  // ===========================================================================
  // 6.13 Common MD Properties Quick-Reference & Selector (Sole Source: JSON)
  // ===========================================================================
  function mount613(container, lang) {
    const zh = lang !== 'en';
    let alive = true;
    let activeCat = 'all';
    let dataset = null;

    container.innerHTML = `
      <section class="panel">
        <div class="canvas-head">
          <h2>${zh ? '常见 MD 性质速查与分析工具选择' : 'Common MD Properties Quick-Reference & Tool Selector'}</h2>
          <span class="muted" id="w613-src">${zh ? '正在加载 data/property_analysis_resources.json…' : 'Loading data/property_analysis_resources.json…'}</span>
        </div>
        <div id="w613-error" class="warn-strip hidden"></div>
        <div id="w613-body" class="hidden">
          <div class="btn-group" id="w613-filters" style="margin-top:8px">
            <button type="button" class="btn active" data-cat="all">${zh ? '全部性质' : 'All Properties'}</button>
            <button type="button" class="btn" data-cat="structure">${zh ? '结构 (RDF/配位/密度/团簇/序)' : 'Structure'}</button>
            <button type="button" class="btn" data-cat="motion">${zh ? '运动与扩散 (MSD/VACF)' : 'Motion'}</button>
            <button type="button" class="btn" data-cat="shape">${zh ? '构象与柔性 (RMSD/RMSF/Rg)' : 'Shape'}</button>
            <button type="button" class="btn" data-cat="contacts">${zh ? '接触与氢键' : 'Contacts & H-Bonds'}</button>
            <button type="button" class="btn" data-cat="stability">${zh ? '运行日志与稳定性' : 'Stability'}</button>
          </div>
          <div class="prop-grid" id="w613-props"></div>
        </div>
      </section>

      <section class="panel hidden" id="w613-tools-panel">
        <div class="canvas-head">
          <h3>${zh ? '推荐 Python 分析库（MDAnalysis 与 freud）' : 'Recommended Python Analysis Libraries (MDAnalysis & freud)'}</h3>
        </div>
        <div class="res-grid" id="w613-tools"></div>
        <div class="note-strip">
          ${zh
            ? '说明：本页数据直接来自 data/property_analysis_resources.json，不生成任何虚构的 MSD/RDF 曲线；真实计算请参考 6.9–6.10 轨迹或配套 Notebook。'
            : 'Note: This page reads directly from data/property_analysis_resources.json with no fabricated MSD/RDF curves; refer to 6.9–6.10 and the companion Notebook for real calculations.'}
        </div>
      </section>
    `;

    const propsEl = container.querySelector('#w613-props');
    const toolsEl = container.querySelector('#w613-tools');
    const bodyEl = container.querySelector('#w613-body');
    const toolsPanel = container.querySelector('#w613-tools-panel');
    const srcEl = container.querySelector('#w613-src');
    const errorEl = container.querySelector('#w613-error');

    function render() {
      if (!dataset) return;
      container.querySelectorAll('#w613-filters button').forEach(b => {
        b.classList.toggle('active', b.dataset.cat === activeCat);
      });
      const allProps = Array.isArray(dataset.properties) ? dataset.properties : [];
      const allTools = Array.isArray(dataset.tools) ? dataset.tools : [];
      const filtered = activeCat === 'all'
        ? allProps
        : allProps.filter(p => p.category === activeCat);

      propsEl.innerHTML = filtered.map(p => {
        const docsHtml = (p.docs || []).map(d =>
          `<a class="prop-doc-link" href="${d.url}" target="_blank" rel="noopener noreferrer">${d.label || d.name} ↗</a>`
        ).join('');
        const question = zh ? p.question_zh : p.question_en;
        const inputs = zh ? p.inputs_zh : p.inputs_en;
        const caution = zh ? p.caution_zh : p.caution_en;
        const avail = zh ? p.availability_zh : p.availability_en;
        return `
          <article class="prop-card">
            <h3>${p.name || ''}</h3>
            <dl class="prop-dl">
              <dt>${zh ? '回答什么问题' : 'Question'}</dt>
              <dd>${question || '—'}</dd>
              <dt>${zh ? '需要什么数据' : 'Required Inputs'}</dt>
              <dd>${inputs || '—'}</dd>
              <dt>${zh ? '常见易错点' : 'Caution'}</dt>
              <dd class="prop-pitfall">${caution || '—'}</dd>
              <dt>${zh ? '随课数据可用性' : 'Bundled Data'}</dt>
              <dd>${avail || '—'}</dd>
            </dl>
            ${docsHtml ? `<div class="prop-docs">${docsHtml}</div>` : ''}
          </article>
        `;
      }).join('');

      toolsEl.innerHTML = allTools.map(t => `
        <div class="res-card">
          <h3>${t.url ? `<a href="${t.url}" target="_blank" rel="noopener noreferrer">${t.name} ↗</a>` : t.name}</h3>
          <p class="res-desc" style="margin:0 0 8px">${zh ? (t.description_zh || '') : (t.description_en || '')}</p>
          ${t.url ? `<a class="prop-doc-link" href="${t.url}" target="_blank" rel="noopener noreferrer">${zh ? '官方文档入口 ↗' : 'Official Docs ↗'}</a>` : ''}
        </div>
      `).join('');
    }

    function showLoadError(reason) {
      dataset = null;
      propsEl.replaceChildren();
      toolsEl.replaceChildren();
      bodyEl.classList.add('hidden');
      toolsPanel.classList.add('hidden');
      srcEl.textContent = zh ? '加载失败' : 'Load failed';
      errorEl.classList.remove('hidden');
      errorEl.innerHTML = `
        <span>${zh
          ? `无法读取本地数据文件 data/property_analysis_resources.json（${reason}）。请通过本地 HTTP 服务打开本页后重试（本页不静默回退到旧硬编码内容）。`
          : `Could not load data/property_analysis_resources.json (${reason}). Open via a local HTTP server and retry (no silent hardcoded fallback).`}</span>
        <button type="button" class="btn" id="w613-retry" style="margin-left:10px">${zh ? '重试' : 'Retry'}</button>
      `;
      errorEl.querySelector('#w613-retry').onclick = loadData;
    }

    async function loadData() {
      errorEl.classList.add('hidden');
      srcEl.textContent = zh ? '正在加载 data/property_analysis_resources.json…' : 'Loading data/property_analysis_resources.json…';
      if (location.protocol === 'file:') {
        showLoadError(zh ? 'file:// 协议不支持读取 JSON' : 'file:// cannot fetch JSON');
        return;
      }
      try {
        const res = await fetch('../data/property_analysis_resources.json', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!alive) return;
        if (!Array.isArray(json.properties) || !json.properties.length) {
          throw new Error('empty properties list');
        }
        dataset = json;
        const propCount = dataset.properties.length;
        const toolCount = Array.isArray(dataset.tools) ? dataset.tools.length : 0;
        srcEl.textContent = zh
          ? `已加载 data/property_analysis_resources.json（共 ${propCount} 项性质、${toolCount} 个分析库）`
          : `Loaded data/property_analysis_resources.json (${propCount} properties, ${toolCount} tools)`;
        bodyEl.classList.remove('hidden');
        toolsPanel.classList.remove('hidden');
        render();
      } catch (err) {
        if (!alive) return;
        showLoadError(err.message);
      }
    }

    container.querySelectorAll('#w613-filters button').forEach(btn => {
      btn.onclick = () => { activeCat = btn.dataset.cat; render(); };
    });

    loadData();
    return () => { alive = false; };
  }

  // ===========================================================================
  // 6.14 How to Learn a New Technology in the Agent Era (Macro→Detail + Bilibili Channels)
  // ===========================================================================
  function mount614(container, lang) {
    const zh = lang !== 'en';
    let alive = true;

    const steps = [
      {
        num: '01',
        zhTitle: '先从宏观整体出发：找到一个好样例或文献',
        enTitle: 'Start Macro: Find One Strong Example or Paper',
        zhDesc: '不要一上来就钻进某行 API 或繁琐推导。先搞清“输入是什么、输出是什么、这个分析方法解决哪类科学问题”，锁定一篇好文献或一个可运行的最小样例。',
        enDesc: 'Do not start by memorizing API flags. First map inputs, outputs, and the scientific question using one solid paper or runnable minimal example.',
        zhExample: '分析方法示例：学 MSD/RDF 前，先看完整流程“轨迹坐标 → 选采样窗口 → 统计曲线 → 物理判读”，而非先背公式细节。',
        enExample: 'Analysis example: Before deriving formulas for MSD/RDF, map the macro workflow: trajectory → sampling window → curve → physical interpretation.',
      },
      {
        num: '02',
        zhTitle: '扫清语言障碍：了解各种缩写的含义',
        enTitle: 'Decode the Acronyms & Core Vocabulary',
        zhDesc: '把领域里反复出现的缩写还原为全称与物理/数据含义，才能看懂文档、分辨方法适用条件，并向 Agent 提出无歧义的需求。',
        enDesc: 'Expand recurring acronyms into full terms and physical meaning so you can read docs accurately and prompt an agent without ambiguity.',
        zhExample: '本课高频缩写：ODE、LJ、PBC、NVE/NVT/NPT、RDF、MSD、RMSD/RMSF、PDB/DCD、EAM/OPLS。',
        enExample: 'Lesson 06 acronyms: ODE, LJ, PBC, NVE/NVT/NPT, RDF, MSD, RMSD/RMSF, PDB/DCD, EAM/OPLS.',
      },
      {
        num: '03',
        zhTitle: '由宏观深入细节：抓住数学方法与核心思想',
        enTitle: 'Zoom Into Detail: Math Method & Core Idea',
        zhDesc: '在整体流程清晰后，再深入背后的数学定义、关键假设与边界条件（如归一化基准、截断范围、连续展开坐标、统计独立性），知道什么时候结果会失真。',
        enDesc: 'Once the macro flow is clear, inspect the governing equation, key assumptions, and failure boundaries (normalization, cutoffs, continuous coordinates, independence).',
        zhExample: '分析方法示例：深入 RDF 的球壳体积归一化与 L/2 截断；MSD 使用连续坐标，仅在正常扩散区间拟合 D。',
        enExample: 'Analysis example: zoom into spherical-shell normalization & L/2 for RDF; MSD uses continuous coordinates, and D is fitted only in a normal-diffusion regime.',
      },
      {
        num: '04',
        zhTitle: '在 Agent 的帮助下，亲手复现并独立核验',
        enTitle: 'Reproduce with an Agent & Verify Independently',
        zhDesc: '按“先整体框架、再逐段代码”让 Agent 辅助写出数据处理脚本（如调用 MDAnalysis / freud），再用极限情形、守恒量、合成基准或已知算例检验每一步输出。',
        enDesc: 'Use an agent to scaffold and run the analysis script (e.g., MDAnalysis/freud) step by step, then verify with limiting cases, conservation checks, or reference data.',
        zhExample: '本课实践：用 Kepler 方程核对 Euler/Verlet、跑 6.9 OpenMM 轨迹并用独立脚本核验 6.10 RDF 与异类近邻。',
        enExample: 'Lesson 06 practice: verify Euler/Verlet vs Kepler, run 6.9 OpenMM, and cross-check 6.10 RDF & unlike-neighbor metrics.',
      },
    ];

    container.innerHTML = `
      <section class="panel">
        <div class="canvas-head">
          <h2>${zh ? '在 Agent 时代如何学习一项新技术：先宏观整体，再深入公式与代码' : 'How to Learn a New Technology with Agents: Macro Overview → Math & Code Detail'}</h2>
          <span class="muted">${zh ? '经验分享 · 从整体流程到可核对结果' : 'Learning guide · From overall workflow to verifiable results'}</span>
        </div>

        <div class="macro-flow" aria-label="${zh ? '由宏观到细节流程' : 'Macro to detail flow'}">
          <span>${zh ? '① 宏观问题与样例' : '1. Macro Goal & Example'}</span>
          <span class="flow-sep">→</span>
          <span>${zh ? '② 拆解缩写术语' : '2. Decode Acronyms'}</span>
          <span class="flow-sep">→</span>
          <span>${zh ? '③ 深入公式与边界' : '3. Math & Pitfalls'}</span>
          <span class="flow-sep">→</span>
          <span>${zh ? '④ Agent 复现与核验' : '4. Agent Repro & Check'}</span>
        </div>

        <div class="pathway-grid" id="w614-steps">
          ${steps.map((s, idx) => `
            <article class="pathway-card" data-step="${idx}">
              <div class="pathway-head">
                <span class="pathway-num">${s.num}</span>
                <h3>${zh ? s.zhTitle : s.enTitle}</h3>
              </div>
              <p class="pathway-desc">${zh ? s.zhDesc : s.enDesc}</p>
              <div class="pathway-example">${zh ? s.zhExample : s.enExample}</div>
            </article>
          `).join('')}
        </div>
        <div class="note-strip">
          ${zh
            ? '关键原则：面对任何新的数据分析方法（XRD、光谱、电镜、RDF/MSD 等），先搞清整体输入输出与科学目标，再借 Agent 逐层拆解公式与代码，并用物理直觉和独立基准核验。'
            : 'Key principle: For any new data-analysis method (XRD, spectroscopy, microscopy, RDF/MSD), grasp the macro workflow first, then use an agent to unpack equations and code while verifying against physical limits.'}
        </div>
      </section>

      <section class="panel">
        <div class="canvas-head">
          <h3>${zh ? '教师推荐 B 站学习频道' : 'Instructor-Recommended Bilibili Channels'}</h3>
          <span class="muted" id="w614-ch-status">${zh ? '正在加载 data/learning_channels.json…' : 'Loading data/learning_channels.json…'}</span>
        </div>
        <div class="channel-grid" id="w614-channels"></div>
      </section>
    `;

    const chGrid = container.querySelector('#w614-channels');
    const chStatus = container.querySelector('#w614-ch-status');

    function renderChannels(data) {
      const list = data.channels || data.items || data.bilibili_channels || [];
      if (!list.length) {
        chStatus.textContent = zh ? '暂未配置频道列表' : 'No channels listed yet';
        return;
      }
      chStatus.textContent = zh
        ? (data.note_zh || data.status_zh || `教师推荐 B 站频道（共 ${list.length} 个）`)
        : (data.note_en || data.status_en || `Instructor-recommended Bilibili channels (${list.length})`);
      const catLabel = c => ({
        math: zh ? '数学直觉' : 'Math',
        science: zh ? '科学直觉' : 'Science',
      }[c] || c || 'Bilibili');
      chGrid.innerHTML = list.map(ch => {
        const name = (!zh && ch.name_en) ? ch.name_en : (ch.name || ch.name_zh || '');
        const desc = zh
          ? (ch.description_zh || (ch.source ? '来源：教师个人推荐（Bilibili）' : ''))
          : (ch.description_en || (ch.source ? `Source: ${ch.source} (Bilibili)` : ''));
        const tag = catLabel(ch.category);
        const link = ch.url
          ? `<a href="${ch.url}" target="_blank" rel="noopener noreferrer"><strong>${name}</strong> ↗</a>`
          : `<strong>${name}</strong>`;
        return `
          <div class="res-card">
            <div class="qq-row" style="margin-bottom:6px">
              ${link}
              <span class="card-tag">${tag}</span>
            </div>
            <p class="res-desc" style="margin:0">${desc}</p>
          </div>
        `;
      }).join('');
    }

    (async () => {
      if (location.protocol === 'file:') {
        chStatus.textContent = zh
          ? '请通过本地 HTTP 服务打开以读取 data/learning_channels.json（本页不编造频道链接）。'
          : 'Open via local HTTP server to load data/learning_channels.json (no fabricated links).';
        return;
      }
      try {
        const res = await fetch('../data/learning_channels.json', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!alive) return;
        renderChannels(json);
      } catch {
        if (!alive) return;
        chStatus.textContent = zh
          ? '等待本地 data/learning_channels.json 写入教师推荐的 4 个 B 站频道（不编造频道名称或链接）。'
          : 'Waiting for local data/learning_channels.json with instructor-recommended Bilibili channels (no fabricated links).';
      }
    })();

    return () => { alive = false; };
  }

  return {
    '6.8': mount68,
    '6.9': mount69,
    '6.10': mount610,
    '6.11': mount611,
    '6.12': mount612,
    '6.13': mount613,
    '6.14': mount614,
  };
})();
