/* Real-time physical calculation engine for Lesson 06 workbenches.
 * Works both in browser (window.Lesson06Physics) and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Lesson06Physics = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. Mercury Constants & Kepler Equation Solver (6.1 - 6.3)
  // ---------------------------------------------------------------------------
  const DAY_S = 86400;
  const MERCURY = Object.freeze({
    a: 5.790905e10,          // semi-major axis (m)
    e: 0.205630,             // orbital eccentricity
    mu: 1.32712440018e20,    // solar GM (m^3/s^2)
    m: 3.3011e23,            // Mercury mass (kg)
    M_sun: 1.98847e30,       // Sun mass (kg)
    daySeconds: DAY_S,
    observedPeriodDays: 87.969,
  });

  function keplerPeriodSeconds(a = MERCURY.a, mu = MERCURY.mu) {
    return 2 * Math.PI * Math.sqrt((a * a * a) / mu);
  }

  function keplerPeriodDays(a = MERCURY.a, mu = MERCURY.mu) {
    return keplerPeriodSeconds(a, mu) / DAY_S;
  }

  function mercuryPerihelionState(params = MERCURY) {
    const r0 = params.a * (1 - params.e);
    const v0 = Math.sqrt((params.mu * (1 + params.e)) / (params.a * (1 - params.e)));
    return { x: r0, y: 0, vx: 0, vy: v0, r0, v0 };
  }

  function specificOrbitalEnergy(x, y, vx, vy, mu = MERCURY.mu) {
    const r = Math.hypot(x, y);
    return 0.5 * (vx * vx + vy * vy) - mu / r;
  }

  function solveKeplerE(meanAnomaly, e) {
    // Wrap M into [-pi, pi] for fast, reliable Newton-Raphson convergence.
    const twoPi = 2 * Math.PI;
    let M = ((meanAnomaly + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 16; i++) {
      const f = E - e * Math.sin(E) - M;
      const fp = 1 - e * Math.cos(E);
      const dE = f / fp;
      E -= dE;
      if (Math.abs(dE) < 1e-14) break;
    }
    return E;
  }

  function keplerStateAtTime(tSeconds, params = MERCURY) {
    const { a, e, mu } = params;
    const n = Math.sqrt(mu / (a * a * a));
    const E = solveKeplerE(n * tSeconds, e);
    const cosE = Math.cos(E);
    const sinE = Math.sin(E);
    const bFactor = Math.sqrt(1 - e * e);
    const x = a * (cosE - e);
    const y = a * bFactor * sinE;
    const r = a * (1 - e * cosE);
    const coeff = (n * a * a) / r;
    const vx = -coeff * sinE;
    const vy = coeff * bFactor * cosE;
    const accelMag = mu / (r * r);
    const fx = -params.m * mu * x / (r * r * r);
    const fy = -params.m * mu * y / (r * r * r);
    return { t: tSeconds, x, y, vx, vy, r, v: Math.hypot(vx, vy), fx, fy, fMag: params.m * accelMag, E_anom: E };
  }

  function keplerOrbitCurve(numPoints = 360, params = MERCURY) {
    const T = keplerPeriodSeconds(params.a, params.mu);
    const pts = [];
    for (let i = 0; i <= numPoints; i++) {
      const t = (T * i) / numPoints;
      const s = keplerStateAtTime(t, params);
      pts.push({ x: s.x, y: s.y, tDays: t / DAY_S });
    }
    return pts;
  }

  // Conic analysis for arbitrary perihelion/apsidal initial (r0, 0), (0, v0) in 6.1
  function analyzeInitialOrbit(r0, v0, mu = MERCURY.mu) {
    const eps = 0.5 * v0 * v0 - mu / r0;
    const vEscape = Math.sqrt((2 * mu) / r0);
    const vCircular = Math.sqrt(mu / r0);
    const bound = eps < -1e-9;
    if (!bound) {
      return { bound: false, eps, vEscape, vCircular, type: eps > 1e-9 ? 'hyperbola' : 'parabola', a: Infinity, e: Math.abs((v0 * v0 * r0) / mu - 1), periodDays: Infinity };
    }
    const a = -mu / (2 * eps);
    const ex = (v0 * v0 * r0) / mu - 1;
    const e = Math.abs(ex);
    const periodDays = keplerPeriodDays(a, mu);
    // Curve parameterized by eccentric anomaly E around focus at origin (rotated 180 deg when ex < 0)
    const sign = ex >= 0 ? 1 : -1; // +1: start is perihelion (+x); -1: start is aphelion (+x)
    const b = a * Math.sqrt(Math.max(0, 1 - e * e));
    const curve = [];
    for (let i = 0; i <= 240; i++) {
      const E = (2 * Math.PI * i) / 240;
      const x = sign * a * (Math.cos(E) - e);
      const y = sign * b * Math.sin(E);
      curve.push({ x, y });
    }
    return { bound: true, eps, vEscape, vCircular, type: e < 1e-3 ? 'circle' : 'ellipse', a, e, ex, sign, periodDays, curve };
  }

  // Exact bound Keplerian state at time tSeconds for apsidal initial state (r0, 0), (0, v0 > 0)
  function boundOrbitStateAtTime(r0, v0, tSeconds, mu = MERCURY.mu, mass = MERCURY.m) {
    const orbit = analyzeInitialOrbit(r0, v0, mu);
    if (!orbit.bound) return null;
    const { a, e, sign } = orbit;
    const n = Math.sqrt(mu / (a * a * a));
    const M = n * tSeconds + (sign < 0 ? Math.PI : 0);
    const E = solveKeplerE(M, e);
    const cosE = Math.cos(E);
    const sinE = Math.sin(E);
    const bFactor = Math.sqrt(Math.max(0, 1 - e * e));
    const x = sign * a * (cosE - e);
    const y = sign * a * bFactor * sinE;
    const r = a * (1 - e * cosE);
    const coeff = (n * a * a) / r;
    const vx = -sign * coeff * sinE;
    const vy = sign * coeff * bFactor * cosE;
    const v = Math.hypot(vx, vy);
    const fMag = (mu * mass) / (r * r);
    return {
      t: tSeconds, x, y, vx, vy, r, v,
      fx: -fMag * (x / r), fy: -fMag * (y / r), fMag,
    };
  }

  function gravityAccel(x, y, mu = MERCURY.mu) {
    const r2 = x * x + y * y;
    const r3 = r2 * Math.sqrt(r2);
    return { ax: (-mu * x) / r3, ay: (-mu * y) / r3 };
  }

  function stepMercuryEuler(state, hSeconds, mu = MERCURY.mu) {
    const { ax, ay } = gravityAccel(state.x, state.y, mu);
    return {
      x: state.x + hSeconds * state.vx,
      y: state.y + hSeconds * state.vy,
      vx: state.vx + hSeconds * ax,
      vy: state.vy + hSeconds * ay,
      t: state.t + hSeconds,
    };
  }

  function stepMercuryVerlet(state, hSeconds, mu = MERCURY.mu) {
    const a0 = gravityAccel(state.x, state.y, mu);
    const nx = state.x + hSeconds * state.vx + 0.5 * hSeconds * hSeconds * a0.ax;
    const ny = state.y + hSeconds * state.vy + 0.5 * hSeconds * hSeconds * a0.ay;
    const a1 = gravityAccel(nx, ny, mu);
    return {
      x: nx,
      y: ny,
      vx: state.vx + 0.5 * hSeconds * (a0.ax + a1.ax),
      vy: state.vy + 0.5 * hSeconds * (a0.ay + a1.ay),
      t: state.t + hSeconds,
    };
  }

  function simulateMercury(method, stepDays, orbits = 5, params = MERCURY) {
    const h = stepDays * DAY_S;
    const Tref = keplerPeriodSeconds(params.a, params.mu);
    const totalSeconds = orbits * Tref;
    const steps = Math.ceil(totalSeconds / h);
    const init = mercuryPerihelionState(params);
    let s = { x: init.x, y: init.y, vx: init.vx, vy: init.vy, t: 0 };
    const E0 = specificOrbitalEnergy(s.x, s.y, s.vx, s.vy, params.mu);
    const absE0 = Math.abs(E0);

    const stepFn = method === 'euler' ? stepMercuryEuler : stepMercuryVerlet;
    const trajectory = [];
    let maxAbsRelErr = 0;
    let firstReturnDays = null;
    const returnDaysList = [];

    // Sample cleanly without huge arrays while keeping every step for period/error precision
    const stride = Math.max(1, Math.floor(steps / 1200));

    for (let i = 0; i <= steps; i++) {
      const E = specificOrbitalEnergy(s.x, s.y, s.vx, s.vy, params.mu);
      const relErr = (E - E0) / absE0;
      const absErr = Math.abs(relErr);
      if (absErr > maxAbsRelErr) maxAbsRelErr = absErr;

      if (i % stride === 0 || i === steps) {
        const ref = keplerStateAtTime(s.t, params);
        trajectory.push({
          step: i,
          timeDays: s.t / DAY_S,
          x: s.x,
          y: s.y,
          vx: s.vx,
          vy: s.vy,
          refX: ref.x,
          refY: ref.y,
          energy: E,
          relErr,
        });
      }

      if (i < steps) {
        const prev = s;
        s = stepFn(prev, h, params.mu);
        // Upward crossing of positive x-axis (perihelion return)
        if (prev.y < 0 && s.y >= 0 && (prev.x + s.x) > 0) {
          const frac = -prev.y / (s.y - prev.y);
          const tCrossDays = (prev.t + frac * h) / DAY_S;
          returnDaysList.push(tCrossDays);
          if (firstReturnDays === null) firstReturnDays = tCrossDays;
        }
      }
    }

    return {
      method,
      stepDays,
      orbits,
      steps,
      E0,
      referencePeriodDays: Tref / DAY_S,
      observedPeriodDays: params.observedPeriodDays,
      firstReturnDays,
      returnDaysList,
      maxRelativeEnergyError: maxAbsRelErr,
      trajectory,
    };
  }

  // ---------------------------------------------------------------------------
  // 2. Two-Body & Three-Body Velocity Verlet (6.4)
  // ---------------------------------------------------------------------------
  function computeNBodyForces(bodies, G = 1, softening = 0) {
    const n = bodies.length;
    const ax = new Float64Array(n);
    const ay = new Float64Array(n);
    let U = 0;
    const soft2 = softening * softening;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = bodies[j].x - bodies[i].x;
        const dy = bodies[j].y - bodies[i].y;
        const r2 = dx * dx + dy * dy + soft2;
        if (r2 < 1e-12) {
          return { ax, ay, U: NaN, collision: true };
        }
        const r = Math.sqrt(r2);
        const invR3 = G / (r2 * r);
        ax[i] += bodies[j].m * dx * invR3;
        ay[i] += bodies[j].m * dy * invR3;
        ax[j] -= bodies[i].m * dx * invR3;
        ay[j] -= bodies[i].m * dy * invR3;
        U -= (G * bodies[i].m * bodies[j].m) / r;
      }
    }
    return { ax, ay, U, collision: false };
  }

  function nBodyEnergy(bodies, G = 1, softening = 0) {
    let K = 0;
    for (const b of bodies) K += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy);
    const { U, collision } = computeNBodyForces(bodies, G, softening);
    return { K, U, E: K + U, collision };
  }

  function stepNBodyVerlet(bodies, dt, G = 1, softening = 0) {
    const n = bodies.length;
    const f0 = computeNBodyForces(bodies, G, softening);
    if (f0.collision) {
      return { bodies, K: NaN, U: NaN, E: NaN, collision: true };
    }
    const next = bodies.map((b, i) => ({
      ...b,
      x: b.x + dt * b.vx + 0.5 * dt * dt * f0.ax[i],
      y: b.y + dt * b.vy + 0.5 * dt * dt * f0.ay[i],
    }));
    const f1 = computeNBodyForces(next, G, softening);
    if (f1.collision) {
      return { bodies, K: NaN, U: NaN, E: NaN, collision: true };
    }
    for (let i = 0; i < n; i++) {
      next[i].vx = bodies[i].vx + 0.5 * dt * (f0.ax[i] + f1.ax[i]);
      next[i].vy = bodies[i].vy + 0.5 * dt * (f0.ay[i] + f1.ay[i]);
    }
    let K = 0;
    for (const b of next) K += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy);
    return { bodies: next, K, U: f1.U, E: K + f1.U, collision: false };
  }

  function createTwoBodyState(massRatio = 0.5, eccentricity = 0.25, r0 = 1.6) {
    const m1 = 1.0;
    const m2 = massRatio;
    const M = m1 + m2;
    const G = 1.0;
    const vRel = Math.sqrt((G * M * (1 + eccentricity)) / r0);
    const bodies = [
      { id: 'm1', m: m1, x: (-m2 / M) * r0, y: 0, vx: 0, vy: (-m2 / M) * vRel },
      { id: 'm2', m: m2, x: (m1 / M) * r0, y: 0, vx: 0, vy: (m1 / M) * vRel },
    ];
    const energy = nBodyEnergy(bodies, G, 0);
    return { bodies, G, softening: 0, t: 0, E0: energy.E, ...energy };
  }

  function createThreeBodyPreset(preset = 'figure8') {
    let bodies;
    let softening = 0;
    if (preset === 'figure8') {
      // Chenciner & Montgomery (2000) classic figure-8 equal-mass periodic orbit
      const vx3 = -0.93240737;
      const vy3 = -0.86473146;
      bodies = [
        { id: 'b1', m: 1, x: -0.97000436, y: 0.24308753, vx: -0.5 * vx3, vy: -0.5 * vy3 },
        { id: 'b2', m: 1, x: 0.97000436, y: -0.24308753, vx: -0.5 * vx3, vy: -0.5 * vy3 },
        { id: 'b3', m: 1, x: 0, y: 0, vx: vx3, vy: vy3 },
      ];
    } else if (preset === 'perturbed') {
      // Small initial-condition offset (+0.02 in x1, -0.02 in x3 to keep COM=0) under the EXACT SAME force law (softening = 0)
      const vx3 = -0.93240737;
      const vy3 = -0.86473146;
      bodies = [
        { id: 'b1', m: 1, x: -0.95000436, y: 0.24308753, vx: -0.5 * vx3, vy: -0.5 * vy3 },
        { id: 'b2', m: 1, x: 0.97000436, y: -0.24308753, vx: -0.5 * vx3, vy: -0.5 * vy3 },
        { id: 'b3', m: 1, x: -0.02, y: 0, vx: vx3, vy: vy3 },
      ];
      softening = 0;
    } else {
      // Chaotic unequal-mass bound triple in COM frame
      const raw = [
        { id: 'b1', m: 1.3, x: -0.85, y: -0.25, vx: 0.22, vy: 0.42 },
        { id: 'b2', m: 1.0, x: 0.95, y: -0.1, vx: -0.12, vy: -0.48 },
        { id: 'b3', m: 0.75, x: 0.05, y: 0.92, vx: -0.18, vy: -0.08 },
      ];
      const M = raw.reduce((s, b) => s + b.m, 0);
      const cx = raw.reduce((s, b) => s + b.m * b.x, 0) / M;
      const cy = raw.reduce((s, b) => s + b.m * b.y, 0) / M;
      const cvx = raw.reduce((s, b) => s + b.m * b.vx, 0) / M;
      const cvy = raw.reduce((s, b) => s + b.m * b.vy, 0) / M;
      bodies = raw.map(b => ({ ...b, x: b.x - cx, y: b.y - cy, vx: b.vx - cvx, vy: b.vy - cvy }));
      softening = 0.04;
    }
    const energy = nBodyEnergy(bodies, 1.0, softening);
    return { bodies, G: 1.0, softening, t: 0, E0: energy.E, ...energy };
  }

  // ---------------------------------------------------------------------------
  // 3. Molecular Force Field Potentials & Forces (6.5)
  // ---------------------------------------------------------------------------
  const KE_MD = 138.935458; // kJ * nm / (mol * e^2)
  const LJ_RMIN_FACTOR = Math.pow(2, 1 / 6); // 1.122462048309373

  function ljPotentialAndForce(r, epsilon = 1.0, sigma = 0.34) {
    if (!Number.isFinite(r) || r <= 0) {
      return { U: Infinity, F: Infinity, rMin: LJ_RMIN_FACTOR * sigma, invalid: true };
    }
    const sr = sigma / r;
    const sr6 = Math.pow(sr, 6);
    const sr12 = sr6 * sr6;
    const U = 4 * epsilon * (sr12 - sr6);
    const F = (24 * epsilon / r) * (2 * sr12 - sr6); // -dU/dr (>0 repulsive, <0 attractive)
    return { U, F, rMin: LJ_RMIN_FACTOR * sigma, invalid: false };
  }

  function coulombPotentialAndForce(rNm, q1 = 1.0, q2 = -1.0) {
    const U = (KE_MD * q1 * q2) / rNm;
    const F = (KE_MD * q1 * q2) / (rNm * rNm); // -dU/dr
    return { U, F };
  }

  function bondPotentialAndForce(rNm, r0Nm = 0.143, kBond = 260000) {
    const dr = rNm - r0Nm;
    const U = 0.5 * kBond * dr * dr;
    const F = -kBond * dr;
    return { U, F };
  }

  function anglePotentialAndForce(thetaDeg, theta0Deg = 109.5, kAngle = 450) {
    const dRad = ((thetaDeg - theta0Deg) * Math.PI) / 180;
    const U = 0.5 * kAngle * dRad * dRad;
    const torque = -kAngle * dRad; // -dU/dtheta (kJ/mol/rad)
    return { U, torque };
  }

  function dihedralPotentialAndForce(phiDeg, n = 3, Vn = 12.0, gammaDeg = 0) {
    const phi = (phiDeg * Math.PI) / 180;
    const gamma = (gammaDeg * Math.PI) / 180;
    const U = 0.5 * Vn * (1 + Math.cos(n * phi - gamma));
    const torque = 0.5 * n * Vn * Math.sin(n * phi - gamma); // -dU/dphi
    return { U, torque };
  }

  function gravityVsElectrostaticsAt03nm() {
    const r = 0.3e-9; // m
    const eCharge = 1.602176634e-19; // C
    const kE = 8.9875517923e9; // N m^2 / C^2
    const G = 6.67430e-11; // m^3 / (kg s^2)
    const mProton = 1.67262192369e-27; // kg
    const fCoulomb = (kE * eCharge * eCharge) / (r * r);
    const fGravity = (G * mProton * mProton) / (r * r);
    return { rNm: 0.3, fCoulombN: fCoulomb, fGravityN: fGravity, ratio: fCoulomb / fGravity };
  }

  // ---------------------------------------------------------------------------
  // 4. 2D Periodic Boundary Condition LJ MD & Ensembles (6.6)
  // ---------------------------------------------------------------------------
  const SCALE_ESTIMATE = Object.freeze({
    volumeMm3: 1,
    waterDensityGcm3: 1.0,
    molarMassGmol: 18.0,
    avogadro: 6.02214076e23,
    molecules: (1e-3 * 1.0 / 18.0) * 6.02214076e23, // ~3.3456e19
    steps1msAt1fs: 1e12,
    opsPerSecond: 1e8,
    years: ((1e-3 * 1.0 / 18.0) * 6.02214076e23 * 1e12) / (1e8 * 365.25 * 86400), // ~1.0602e16
  });

  function createLJBox2D(options = {}) {
    const N = options.N || 16;
    const L = Math.max(5.4, options.L || 6.4);
    const targetT = options.targetT ?? 1.0;
    const wallConfined = Boolean(options.wallConfined ?? options.surfaceMode);
    const cols = Math.ceil(Math.sqrt(N));
    const rows = Math.ceil(N / cols);
    const spacingX = L / cols;
    const spacingY = (wallConfined ? L * 0.68 : L) / rows;
    const yOffset = wallConfined ? L * 0.16 : 0;

    // Deterministic pseudo-random generator for reproducible classroom behavior
    let seed = options.seed ?? 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const particles = [];
    for (let i = 0; i < N; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = ((col + 0.5) * spacingX + (rand() - 0.5) * 0.14 * spacingX + L) % L;
      const y = yOffset + (row + 0.5) * spacingY + (rand() - 0.5) * 0.10 * spacingY;
      // Box-Muller approximate Gaussian velocities
      const u1 = Math.max(1e-6, rand());
      const u2 = rand();
      const mag = Math.sqrt(-2 * Math.log(u1));
      const vx = mag * Math.cos(2 * Math.PI * u2);
      const vy = mag * Math.sin(2 * Math.PI * u2);
      particles.push({ id: i, x, y, vx, vy, fx: 0, fy: 0 });
    }

    // Remove conserved COM drift: both x & y in 2D PBC (f = 2N - 2); x only in Y-walled channel (f = 2N - 1)
    let meanVx = 0, meanVy = 0;
    for (const p of particles) { meanVx += p.vx; meanVy += p.vy; }
    meanVx /= N; meanVy /= N;
    for (const p of particles) {
      p.vx -= meanVx;
      if (!wallConfined) p.vy -= meanVy;
    }

    const dof = wallConfined ? (2 * N - 1) : (2 * N - 2);
    let sumV2 = 0;
    for (const p of particles) sumV2 += p.vx * p.vx + p.vy * p.vy;
    const currentT = sumV2 / dof;
    const scale = currentT > 0 ? Math.sqrt(targetT / currentT) : 1;
    for (const p of particles) { p.vx *= scale; p.vy *= scale; }

    const sim = {
      N,
      dof,
      L,
      dt: 0.004,
      rc: 2.5,
      t: 0,
      wallConfined,
      surfaceMode: wallConfined,
      particles,
      lastWraps: [],
      unstable: false,
      errorReason: null,
      T: targetT,
      P: wallConfined ? null : 0,
      K: 0,
      U: 0,
      E: 0,
    };
    computeLJBoxForces(sim);
    updateLJBoxObservables(sim);
    return sim;
  }

  function computeLJBoxForces(sim) {
    const { particles, L, rc, wallConfined } = sim;
    const n = particles.length;
    if (L <= 2 * rc) {
      sim.unstable = true;
      sim.errorReason = 'box_too_small_for_cutoff';
      return;
    }
    const rc2 = rc * rc;
    const invRc6 = Math.pow(1 / rc, 6);
    const uShift = 4 * (invRc6 * invRc6 - invRc6);
    for (let i = 0; i < n; i++) {
      particles[i].fx = 0;
      particles[i].fy = 0;
    }
    let U = 0;
    let virial = 0;

    for (let i = 0; i < n; i++) {
      const pi = particles[i];
      for (let j = i + 1; j < n; j++) {
        const pj = particles[j];
        let dx = pj.x - pi.x;
        let dy = pj.y - pi.y;
        // Minimum image convention in periodic directions
        dx -= L * Math.round(dx / L);
        if (!wallConfined) {
          dy -= L * Math.round(dy / L);
        }
        const r2 = dx * dx + dy * dy;
        if (r2 < 0.20) {
          // Do NOT silently clamp r2 and distort F = -dU/dr; halt and report anomaly instead.
          sim.unstable = true;
          sim.errorReason = 'severe_overlap';
          return;
        }
        if (r2 < rc2) {
          const invR2 = 1 / r2;
          const invR6 = invR2 * invR2 * invR2;
          const invR12 = invR6 * invR6;
          U += 4 * (invR12 - invR6) - uShift;
          // Exact derivative F = -dU/dr (no silent clamping)
          const fOverR = 24 * invR2 * (2 * invR12 - invR6);
          const fx = fOverR * dx;
          const fy = fOverR * dy;
          pi.fx -= fx;
          pi.fy -= fy;
          pj.fx += fx;
          pj.fy += fy;
          virial += dx * fx + dy * fy;
        }
      }
    }

    // Smooth conservative confining walls in y (NOT a free vacuum surface)
    if (wallConfined) {
      const kWall = 60;
      const margin = 0.65;
      for (let i = 0; i < n; i++) {
        const p = particles[i];
        if (p.y <= 0 || p.y >= L) {
          sim.unstable = true;
          sim.errorReason = 'wall_escape';
          return;
        }
        if (p.y < margin) {
          const d = margin - p.y;
          p.fy += kWall * d;
          U += 0.5 * kWall * d * d;
        } else if (p.y > L - margin) {
          const d = p.y - (L - margin);
          p.fy -= kWall * d;
          U += 0.5 * kWall * d * d;
        }
      }
    }

    if (!Number.isFinite(U) || Math.abs(U) > 1e6) {
      sim.unstable = true;
      sim.errorReason = 'energy_overflow';
      return;
    }

    sim.U = U;
    sim.virial = virial;
  }

  function updateLJBoxObservables(sim) {
    let sumV2 = 0;
    for (const p of sim.particles) sumV2 += p.vx * p.vx + p.vy * p.vy;
    sim.K = 0.5 * sumV2;
    sim.T = sumV2 / sim.dof; // 2D k_B = 1; dof = 2N-2 (2D PBC) or 2N-1 (X-PBC + Y walls)
    sim.E = sim.K + sim.U;
    if (sim.wallConfined) {
      // Bulk isotropic 2D virial pressure does not apply with external confining walls in y
      sim.P = null;
    } else {
      const area = sim.L * sim.L;
      sim.P = (sumV2 + (sim.virial || 0)) / (2 * area);
    }
  }

  function scaleVelocitiesExact(sim, targetT) {
    if (sim.unstable || sim.T <= 1e-8) return;
    const factor = Math.sqrt(Math.max(0.05, targetT) / sim.T);
    for (const p of sim.particles) {
      p.vx *= factor;
      p.vy *= factor;
    }
    updateLJBoxObservables(sim);
  }

  function stepLJBox2D(sim, controls = {}) {
    if (sim.unstable) return sim;
    const {
      ensemble = 'NVE',
      targetT = 1.0,
      tauT = 0.5,
      targetP = 0.35,
      tauP = 1.5,
    } = controls;
    const dt = sim.dt;
    const halfDt2 = 0.5 * dt * dt;
    const wraps = [];

    // 1. Velocity Verlet position update + PBC wrapping
    for (const p of sim.particles) {
      p.oldFx = p.fx;
      p.oldFy = p.fy;
      let nx = p.x + dt * p.vx + halfDt2 * p.fx;
      let ny = p.y + dt * p.vy + halfDt2 * p.fy;
      let wx = 0, wy = 0;

      if (nx < 0) { nx += sim.L; wx = -1; }
      else if (nx >= sim.L) { nx -= sim.L; wx = 1; }
      nx = ((nx % sim.L) + sim.L) % sim.L;

      if (!sim.wallConfined) {
        if (ny < 0) { ny += sim.L; wy = -1; }
        else if (ny >= sim.L) { ny -= sim.L; wy = 1; }
        ny = ((ny % sim.L) + sim.L) % sim.L;
      } else if (ny <= 0 || ny >= sim.L) {
        sim.unstable = true;
        sim.errorReason = 'wall_escape';
        return sim;
      }

      if (wx !== 0 || wy !== 0) {
        wraps.push({ id: p.id, wx, wy, x: nx, y: ny });
      }
      p.x = nx;
      p.y = ny;
    }

    // 2. Recompute forces at new positions
    computeLJBoxForces(sim);
    if (sim.unstable) return sim;

    // 3. Velocity Verlet velocity update
    for (const p of sim.particles) {
      p.vx += 0.5 * dt * (p.oldFx + p.fx);
      p.vy += 0.5 * dt * (p.oldFy + p.fy);
    }

    sim.t += dt;
    sim.lastWraps = wraps;
    updateLJBoxObservables(sim);

    // 4. Thermostat (NVT / schematic NPT): Berendsen relaxation with timescale tauT
    if ((ensemble === 'NVT' || ensemble === 'NPT') && sim.T > 1e-8) {
      const effTauT = Math.max(0.05, tauT);
      const lambda2 = Math.max(0.25, Math.min(4.0, 1 + (dt / effTauT) * (targetT / sim.T - 1)));
      const lambda = Math.sqrt(lambda2);
      for (const p of sim.particles) {
        p.vx *= lambda;
        p.vy *= lambda;
      }
      updateLJBoxObservables(sim);
    }

    // 5. Schematic Barostat (NPT illustrative box scaling, NOT rigorous NPT sampling)
    // Strictly maintain L > 2 * rc (Lmin = 5.2 for rc = 2.5)
    if (ensemble === 'NPT' && !sim.wallConfined && sim.P !== null) {
      const effTauP = Math.max(0.15, tauP);
      const kappa = 0.45;
      const rawMu = 1 + (dt / effTauP) * kappa * (sim.P - targetP);
      const muScale = Math.max(0.992, Math.min(1.008, rawMu));
      const Lmin = 2 * sim.rc + 0.2; // 5.2 > 2 * 2.5
      const newL = Math.max(Lmin, Math.min(9.5, sim.L * muScale));
      const actualScale = newL / sim.L;
      sim.L = newL;
      for (const p of sim.particles) {
        p.x *= actualScale;
        p.y *= actualScale;
      }
      computeLJBoxForces(sim);
      if (!sim.unstable) updateLJBoxObservables(sim);
    }

    return sim;
  }

  // ---------------------------------------------------------------------------
  // 5. Two-Particle LJ Energy Minimization vs 1D One-Particle-Fixed MD (6.7)
  // ---------------------------------------------------------------------------
  function createMinimizationState(r0 = 0.9, alpha = 0.015, maxStep = 0.1) {
    const { U, F } = ljPotentialAndForce(r0, 1.0, 1.0);
    return {
      r0,
      alpha,
      maxStep,
      k: 0,
      r: r0,
      U,
      F,
      converged: Math.abs(F) < 1e-6,
      history: [{ k: 0, r: r0, U, F, dU: 0 }],
    };
  }

  function stepMinimization(state) {
    if (state.converged) return state;
    const { r, U, F, alpha, maxStep } = state;
    // Limit single-step displacement to maxStep (<= 0.1 sigma) so steep repulsion cannot overshoot the well
    let dr = alpha * F;
    if (Math.abs(dr) > maxStep) dr = Math.sign(dr) * maxStep;
    let nextR = r + dr;
    let next = nextR > 0 ? ljPotentialAndForce(nextR, 1.0, 1.0) : { U: Infinity, F: Infinity };
    let guard = 0;
    while ((nextR <= 0 || !Number.isFinite(next.U) || next.U > U) && guard < 32) {
      dr *= 0.5;
      nextR = r + dr;
      next = nextR > 0 ? ljPotentialAndForce(nextR, 1.0, 1.0) : { U: Infinity, F: Infinity };
      guard++;
    }
    const nextK = state.k + 1;
    const dU = next.U - U;
    const converged = Math.abs(next.F) < 1e-5 || Math.abs(dr) < 1e-8;
    const entry = { k: nextK, r: nextR, U: next.U, F: next.F, dU };
    return {
      ...state,
      k: nextK,
      r: nextR,
      U: next.U,
      F: next.F,
      converged,
      history: [...state.history, entry],
    };
  }

  // 1D one-particle-fixed MD comparator: Particle 1 fixed at origin, Particle 2 (m=1) moves along r
  function createTwoAtomMD1D(r0 = 0.9, dt = 0.0005) {
    const { U, F } = ljPotentialAndForce(r0, 1.0, 1.0);
    const E0 = U; // v0 = 0 => K0 = 0
    const regime = E0 > 1e-9 ? 'unbound' : (E0 < -1e-9 ? 'bound' : 'marginal');
    return {
      r0,
      dt,
      t: 0,
      r: r0,
      v: 0,
      U,
      K: 0,
      E: E0,
      E0,
      F,
      regime,
      unstable: false,
      errorReason: null,
      history: [{ t: 0, r: r0, U, K: 0, E: E0 }],
    };
  }

  function stepTwoAtomMD1D(md) {
    if (md.unstable) return md;
    const dt = md.dt;
    const f0 = ljPotentialAndForce(md.r, 1.0, 1.0).F;
    const nr = md.r + dt * md.v + 0.5 * dt * dt * f0;
    // Do NOT clamp r silently; detect unphysical r <= 0.1 or non-finite values and halt.
    if (!Number.isFinite(nr) || nr <= 0.1) {
      return { ...md, unstable: true, errorReason: 'overlap_or_divergence' };
    }
    const nextEval = ljPotentialAndForce(nr, 1.0, 1.0);
    const nv = md.v + 0.5 * dt * (f0 + nextEval.F);
    const K = 0.5 * nv * nv;
    const E = K + nextEval.U;
    if (!Number.isFinite(E) || !Number.isFinite(nv)) {
      return { ...md, unstable: true, errorReason: 'energy_overflow' };
    }
    const nt = md.t + dt;
    const history = md.history.length > 260 ? md.history.slice(-220) : md.history.slice();
    history.push({ t: nt, r: nr, U: nextEval.U, K, E });
    return { ...md, t: nt, r: nr, v: nv, U: nextEval.U, K, E, F: nextEval.F, history };
  }

  // ---------------------------------------------------------------------------
  // 6. Running MD Cost Calculator (6.8)
  // ---------------------------------------------------------------------------
  function computeMDRunPlan(opts = {}) {
    const dtFs = Math.max(0.1, Number(opts.dtFs) || 2.0);
    const totalSteps = Math.max(1, Math.round(Number(opts.totalSteps) || 5000000));
    const saveInterval = Math.max(1, Math.round(Number(opts.saveInterval) || 1000));
    const nAtoms = Math.max(1, Math.round(Number(opts.nAtoms) || 30000));
    const bytesPerCoord = Number(opts.bytesPerCoord) === 8 ? 8 : 4;
    const includeVelocities = Boolean(opts.includeVelocities);

    const totalFs = dtFs * totalSteps;
    const totalPs = totalFs / 1e3;
    const totalNs = totalFs / 1e6;
    const nFrames = Math.floor(totalSteps / saveInterval) + 1;
    const everyStepFrames = totalSteps + 1;
    const frameIntervalPs = (dtFs * saveInterval) / 1e3;
    const bytesPerAtomFrame = 3 * bytesPerCoord * (includeVelocities ? 2 : 1);
    const bytesPerFrame = nAtoms * bytesPerAtomFrame;
    const totalBytes = nFrames * bytesPerFrame;
    const everyStepBytes = everyStepFrames * bytesPerFrame;
    // Scalar log (step, t, T, E_pot, E_kin, P) ~ 64 bytes/record
    const scalarLogBytes = nFrames * 64;

    return {
      dtFs,
      totalSteps,
      saveInterval,
      nAtoms,
      bytesPerCoord,
      includeVelocities,
      totalFs,
      totalPs,
      totalNs,
      nFrames,
      everyStepFrames,
      frameIntervalPs,
      bytesPerAtomFrame,
      bytesPerFrame,
      totalBytes,
      everyStepBytes,
      scalarLogBytes,
      reductionFactor: everyStepBytes / totalBytes,
    };
  }

  return {
    MERCURY,
    DAY_S,
    KE_MD,
    LJ_RMIN_FACTOR,
    SCALE_ESTIMATE,
    keplerPeriodSeconds,
    keplerPeriodDays,
    mercuryPerihelionState,
    specificOrbitalEnergy,
    solveKeplerE,
    keplerStateAtTime,
    keplerOrbitCurve,
    analyzeInitialOrbit,
    boundOrbitStateAtTime,
    stepMercuryEuler,
    stepMercuryVerlet,
    simulateMercury,
    computeNBodyForces,
    nBodyEnergy,
    stepNBodyVerlet,
    createTwoBodyState,
    createThreeBodyPreset,
    ljPotentialAndForce,
    coulombPotentialAndForce,
    bondPotentialAndForce,
    anglePotentialAndForce,
    dihedralPotentialAndForce,
    gravityVsElectrostaticsAt03nm,
    createLJBox2D,
    computeLJBoxForces,
    updateLJBoxObservables,
    scaleVelocitiesExact,
    stepLJBox2D,
    createMinimizationState,
    stepMinimization,
    createTwoAtomMD1D,
    stepTwoAtomMD1D,
    computeMDRunPlan,
  };
});
