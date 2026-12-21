const assert = require('assert');
const fs = require('fs');
const path = require('path');
const P = require('../demos/physics.js');

const refPath = path.resolve(__dirname, '../data/orbit_reference.json');
const ref = JSON.parse(fs.readFileSync(refPath, 'utf8'));

// 1. Constants & Kepler reference check against orbit_reference.json
assert.strictEqual(P.MERCURY.a, ref.constants.a_m);
assert.strictEqual(P.MERCURY.e, ref.constants.eccentricity);
assert.strictEqual(P.MERCURY.mu, ref.constants.mu_m3_s2);
assert.strictEqual(P.MERCURY.m, ref.constants.mercury_mass_kg);
assert.strictEqual(P.MERCURY.observedPeriodDays, 87.969);
assert(Math.abs(P.keplerPeriodDays() - ref.constants.reference_period_days) < 1e-12);

// Verify Kepler solver satisfies M = E - e sin(E) to 1e-13 across full orbit
for (let deg = 0; deg <= 360; deg += 15) {
  const M = (deg * Math.PI) / 180;
  const E = P.solveKeplerE(M, P.MERCURY.e);
  const diff = Math.atan2(Math.sin(E - P.MERCURY.e * Math.sin(E) - M), Math.cos(E - P.MERCURY.e * Math.sin(E) - M));
  assert(Math.abs(diff) < 1e-13, `Kepler residual too large at ${deg} deg: ${diff}`);
}

// Verify Mercury perihelion initial state matches reference samples[0]
const init = P.mercuryPerihelionState();
assert(Math.abs(init.x - ref.runs[0].samples[0].x_m) < 1e-3);
assert(Math.abs(init.y - 0) < 1e-12);
const E0 = P.specificOrbitalEnergy(init.x, init.y, init.vx, init.vy);
assert(Math.abs(E0 - ref.runs[0].samples[0].energy_J_kg) < 1e-6);

// Verify 6.1 boundOrbitStateAtTime velocity matches dr/dt direction & magnitude for BOTH perihelion (ex>0) and aphelion (ex<0) starts!
for (const [rScale, vScale] of [[1.0, 1.0], [1.0, 0.70], [1.30, 0.80], [0.85, 1.15]]) {
  const r0 = init.r0 * rScale;
  const v0 = init.v0 * vScale;
  const orb = P.analyzeInitialOrbit(r0, v0);
  assert(orb.bound, `Expected bound orbit for rScale=${rScale}, vScale=${vScale}`);
  const s0 = P.boundOrbitStateAtTime(r0, v0, 0);
  assert(Math.abs(s0.x - r0) / r0 < 1e-12 && Math.abs(s0.y) < 1e-3, 't=0 must start at (+r0, 0)');
  assert(Math.abs(s0.vx) < 1e-6 && Math.abs(s0.vy - v0) / v0 < 1e-12, `t=0 velocity must be (0, +v0), got (${s0.vx}, ${s0.vy})`);
  const Tsec = orb.periodDays * P.DAY_S;
  const dtSmall = 10.0; // seconds
  for (const frac of [0.05, 0.25, 0.5, 0.75, 0.92]) {
    const t = frac * Tsec;
    const s = P.boundOrbitStateAtTime(r0, v0, t);
    const sNext = P.boundOrbitStateAtTime(r0, v0, t + dtSmall);
    const numVx = (sNext.x - s.x) / dtSmall;
    const numVy = (sNext.y - s.y) / dtSmall;
    const dot = numVx * s.vx + numVy * s.vy;
    const cosAngle = dot / (Math.hypot(numVx, numVy) * s.v);
    assert(cosAngle > 0.99999, `Velocity direction disagreed with motion (cos=${cosAngle}) at rScale=${rScale}, vScale=${vScale}, frac=${frac}`);
  }
}

// 2. Exact cross-check of Euler and Verlet against all 4 runs in orbit_reference.json
for (const run of ref.runs) {
  const sim = P.simulateMercury(run.method, run.step_days, run.orbits);
  const periodDiff = Math.abs(sim.firstReturnDays - run.first_return_days);
  const errDiff = Math.abs(sim.maxRelativeEnergyError - run.max_relative_energy_error);
  assert(
    periodDiff < 1e-6,
    `${run.method} h=${run.step_days}d period mismatch: JS=${sim.firstReturnDays} vs ref=${run.first_return_days}`
  );
  assert(
    errDiff < 1e-9,
    `${run.method} h=${run.step_days}d energy err mismatch: JS=${sim.maxRelativeEnergyError} vs ref=${run.max_relative_energy_error}`
  );
  console.log(
    `[OK] ${run.method.padEnd(6)} h=${String(run.step_days).padEnd(4)}d: T=${sim.firstReturnDays.toFixed(4)}d (ref ${run.first_return_days.toFixed(4)}d), max|dE/E0|=${sim.maxRelativeEnergyError.toExponential(4)}`
  );
}

// Verify Verlet preserves energy much better than Euler at same step size (and scales O(h^2))
const verlet1 = P.simulateMercury('verlet', 1.0, 5);
const verlet025 = P.simulateMercury('verlet', 0.25, 5);
const ratio = verlet1.maxRelativeEnergyError / verlet025.maxRelativeEnergyError;
assert(ratio > 14 && ratio < 18, `Expected O(h^2) ~16x improvement for Verlet, got ${ratio}`);
assert(verlet025.maxRelativeEnergyError > 0, 'Verlet is approximate, not exact energy conservation');

// 3. Two-body & Three-body COM and energy conservation checks (6.4)
let tb = P.createTwoBodyState(0.5, 0.3);
const tbE0 = tb.E;
for (let i = 0; i < 1500; i++) {
  const res = P.stepNBodyVerlet(tb.bodies, 0.005, tb.G, tb.softening);
  tb = { ...tb, ...res, t: tb.t + 0.005 };
}
const tbRelErr = Math.abs(tb.E - tbE0) / Math.abs(tbE0);
const comX = (tb.bodies[0].m * tb.bodies[0].x + tb.bodies[1].m * tb.bodies[1].x) / (tb.bodies[0].m + tb.bodies[1].m);
const comY = (tb.bodies[0].m * tb.bodies[0].y + tb.bodies[1].m * tb.bodies[1].y) / (tb.bodies[0].m + tb.bodies[1].m);
assert(tbRelErr < 1e-4, `Two-body energy drift too high: ${tbRelErr}`);
assert(Math.hypot(comX, comY) < 1e-10, `Two-body COM drifted: (${comX}, ${comY})`);

let fig8 = P.createThreeBodyPreset('figure8');
const pert = P.createThreeBodyPreset('perturbed');
assert.strictEqual(fig8.softening, 0);
assert.strictEqual(pert.softening, 0, 'figure8 and perturbed must share identical force law (softening=0)');
const f8E0 = fig8.E;
for (let i = 0; i < 1200; i++) {
  const res = P.stepNBodyVerlet(fig8.bodies, 0.002, fig8.G, fig8.softening);
  assert(!res.collision);
  fig8 = { ...fig8, ...res, t: fig8.t + 0.002 };
}
assert(Math.abs(fig8.E - f8E0) / Math.abs(f8E0) < 1e-4, 'Figure-8 energy drift too high');

// Singularity protection checks (r <= 0 in LJ, r^2 < 1e-12 in N-body)
assert.strictEqual(P.ljPotentialAndForce(0, 1, 0.34).invalid, true);
assert.strictEqual(P.ljPotentialAndForce(-0.5, 1, 0.34).invalid, true);
const collRes = P.computeNBodyForces([{ m: 1, x: 0, y: 0 }, { m: 1, x: 1e-8, y: 0 }], 1, 0);
assert.strictEqual(collRes.collision, true, 'N-body must detect near-zero separation instead of NaN');

// 4. Force field finite-difference derivative checks F = -dU/dr (6.5)
const eps = 1e-6;
const ljTest = P.ljPotentialAndForce(0.4, 1.2, 0.34);
const ljNumF = -(P.ljPotentialAndForce(0.4 + eps, 1.2, 0.34).U - P.ljPotentialAndForce(0.4 - eps, 1.2, 0.34).U) / (2 * eps);
assert(Math.abs(ljTest.F - ljNumF) < 1e-4, `LJ force derivative mismatch: ${ljTest.F} vs ${ljNumF}`);
const ljMin = P.ljPotentialAndForce(P.LJ_RMIN_FACTOR * 0.34, 1.2, 0.34);
assert(Math.abs(ljMin.F) < 1e-9 && Math.abs(ljMin.U + 1.2) < 1e-9, 'LJ minimum check failed');

const coulTest = P.coulombPotentialAndForce(0.4, 1, -1);
const coulNumF = -(P.coulombPotentialAndForce(0.4 + eps, 1, -1).U - P.coulombPotentialAndForce(0.4 - eps, 1, -1).U) / (2 * eps);
assert(Math.abs(coulTest.F - coulNumF) < 1e-3, 'Coulomb force mismatch');

const gravCmp = P.gravityVsElectrostaticsAt03nm();
assert(gravCmp.ratio > 1e35 && gravCmp.ratio < 1e37, `Unexpected Coulomb/gravity ratio: ${gravCmp.ratio}`);

// 5. Scale estimate check (~1.06e16 years, NOT 1e3 years) & 2D PBC / Ensembles (6.6)
assert(P.SCALE_ESTIMATE.years > 1.0e16 && P.SCALE_ESTIMATE.years < 1.1e16, `Scale estimate mismatch: ${P.SCALE_ESTIMATE.years}`);

const boxNVE = P.createLJBox2D({ N: 16, L: 6.4, targetT: 1.0 });
assert.strictEqual(boxNVE.dof, 2 * 16 - 2, '2D PBC with removed COM velocity must use f = 2N - 2');
assert(Math.abs(boxNVE.T - 1.0) < 1e-10, `Initial T mismatch: ${boxNVE.T}`);
const nveE0 = boxNVE.E;
for (let i = 0; i < 200; i++) P.stepLJBox2D(boxNVE, { ensemble: 'NVE' });
assert(!boxNVE.unstable, 'NVE box should stay stable');
assert(Math.abs(boxNVE.E - nveE0) / Math.abs(nveE0) < 0.02, `NVE box energy drifted too far: ${boxNVE.E} vs ${nveE0}`);
assert(boxNVE.particles.every(p => p.x >= 0 && p.x < boxNVE.L && p.y >= 0 && p.y < boxNVE.L), 'PBC wrap failed');

const boxNVT = P.createLJBox2D({ N: 16, L: 6.4, targetT: 0.4 });
for (let i = 0; i < 400; i++) P.stepLJBox2D(boxNVT, { ensemble: 'NVT', targetT: 1.8, tauT: 0.3 });
assert(!boxNVT.unstable && boxNVT.T > 1.3 && boxNVT.T < 2.2, `NVT failed to relax T toward 1.8, got ${boxNVT.T}`);

// Verify NPT schematic box length always satisfies L > 2 * rc (5.0) even under high targetP compression
const boxNPT = P.createLJBox2D({ N: 16, L: 5.5, targetT: 0.8 });
for (let i = 0; i < 300; i++) P.stepLJBox2D(boxNPT, { ensemble: 'NPT', targetT: 0.8, tauT: 0.4, targetP: 10.0, tauP: 0.2 });
assert(boxNPT.L > 2 * boxNPT.rc, `NPT box violated L > 2*rc: L=${boxNPT.L}, rc=${boxNPT.rc}`);

// Verify wall-confined mode sets P = null and uses f = 2N - 1
const boxWall = P.createLJBox2D({ N: 16, L: 6.4, targetT: 0.8, wallConfined: true });
assert.strictEqual(boxWall.dof, 2 * 16 - 1);
assert.strictEqual(boxWall.P, null, 'Wall-confined mode must not report bulk isotropic virial pressure');

// Verify severe overlap sets unstable flag instead of silently clamping r^2
const boxOverlap = P.createLJBox2D({ N: 4, L: 6.4, targetT: 0.5 });
boxOverlap.particles[0].x = 2.0; boxOverlap.particles[0].y = 2.0;
boxOverlap.particles[1].x = 2.1; boxOverlap.particles[1].y = 2.0;
P.computeLJBoxForces(boxOverlap);
assert.strictEqual(boxOverlap.unstable, true, 'Severe overlap must halt with unstable=true instead of silent clamping');

// 6. Energy minimization monotonic decrease & convergence (6.7)
let minState = P.createMinimizationState(0.9, 0.015, 0.1);
for (let i = 0; i < 40; i++) {
  const prevU = minState.U;
  const prevR = minState.r;
  minState = P.stepMinimization(minState);
  assert(minState.U <= prevU + 1e-12, `Minimization increased U at step ${minState.k}`);
  assert(Math.abs(minState.r - prevR) <= 0.1 + 1e-12, 'Minimization single step must not exceed 0.1 sigma');
}
assert(Math.abs(minState.r - P.LJ_RMIN_FACTOR) < 1e-4, `Minimization did not converge to r_min: ${minState.r}`);
assert(Math.abs(minState.U + 1.0) < 1e-6, `Minimization U did not reach -1.0: ${minState.U}`);
assert(Math.abs(minState.r - ref.minimization[ref.minimization.length - 1].r_over_sigma) < 1e-4);

// 7. 6.7 One-particle-fixed MD tests: E0 > 0 escape, E0 < 0 bound oscillation, high-repulsion r0=0.86 energy error
// 7a. E0 > 0 unbound dissociation (r0 = 0.90, v0 = 0 => E0 = +6.636 > 0)
let mdUnbound = P.createTwoAtomMD1D(0.90, 0.0005);
assert(mdUnbound.E0 > 0 && mdUnbound.regime === 'unbound', 'r0=0.90 must be E0 > 0 unbound');
let maxRelErrUnbound = 0;
for (let i = 0; i < 4000; i++) {
  mdUnbound = P.stepTwoAtomMD1D(mdUnbound);
  assert(!mdUnbound.unstable, 'r0=0.90 dt=0.0005 MD must stay stable');
  maxRelErrUnbound = Math.max(maxRelErrUnbound, Math.abs(mdUnbound.E - mdUnbound.E0) / Math.abs(mdUnbound.E0));
}
assert(mdUnbound.r > 4.0 && mdUnbound.v > 0, `E0 > 0 must escape/dissociate, got r=${mdUnbound.r}, v=${mdUnbound.v}`);
assert(maxRelErrUnbound < 1e-3, `r0=0.90 MD energy error too large: ${maxRelErrUnbound}`);

// 7b. E0 < 0 bound oscillation (r0 = 1.30, v0 = 0 => E0 = -0.659 < 0)
let mdBound = P.createTwoAtomMD1D(1.30, 0.0005);
assert(mdBound.E0 < 0 && mdBound.regime === 'bound', 'r0=1.30 must be E0 < 0 bound');
let minRSeen = mdBound.r, maxRSeen = mdBound.r, maxRelErrBound = 0;
let crossedBelowRmin = false, returnedAboveRmin = false;
for (let i = 0; i < 6000; i++) {
  mdBound = P.stepTwoAtomMD1D(mdBound);
  assert(!mdBound.unstable, 'r0=1.30 MD must stay stable');
  if (mdBound.r < minRSeen) minRSeen = mdBound.r;
  if (mdBound.r > maxRSeen) maxRSeen = mdBound.r;
  if (mdBound.r < P.LJ_RMIN_FACTOR) crossedBelowRmin = true;
  if (crossedBelowRmin && mdBound.r > P.LJ_RMIN_FACTOR) returnedAboveRmin = true;
  maxRelErrBound = Math.max(maxRelErrBound, Math.abs(mdBound.E - mdBound.E0) / Math.abs(mdBound.E0));
}
assert(crossedBelowRmin && returnedAboveRmin, 'E0 < 0 must oscillate across r_min');
assert(maxRSeen <= 1.305 && minRSeen > 0.99, `E0 < 0 oscillation bounds unexpected: [${minRSeen}, ${maxRSeen}]`);
assert(maxRelErrBound < 1e-4, `r0=1.30 MD energy error too large: ${maxRelErrBound}`);

// 7c. High repulsion r0 = 0.86 energy error check with dt = 0.0005 (no clamping!)
let mdSteep = P.createTwoAtomMD1D(0.86, 0.0005);
assert(mdSteep.E0 > 14, 'r0=0.86 should have large positive E0');
let maxRelErrSteep = 0;
for (let i = 0; i < 2000; i++) {
  mdSteep = P.stepTwoAtomMD1D(mdSteep);
  assert(!mdSteep.unstable);
  maxRelErrSteep = Math.max(maxRelErrSteep, Math.abs(mdSteep.E - mdSteep.E0) / Math.abs(mdSteep.E0));
}
assert(mdSteep.r > 4.0, 'r0=0.86 must dissociate cleanly');
assert(maxRelErrSteep < 5e-3, `r0=0.86 dt=0.0005 energy error too large: ${maxRelErrSteep}`);

console.log(
  `[OK] 6.7 MD: E0>0 escape (r0=0.90 -> r=${mdUnbound.r.toFixed(2)}, max|dE/E0|=${maxRelErrUnbound.toExponential(2)}), ` +
  `E0<0 bound (r0=1.30 in [${minRSeen.toFixed(3)}, ${maxRSeen.toFixed(3)}], max|dE/E0|=${maxRelErrBound.toExponential(2)}), ` +
  `steep r0=0.86 (max|dE/E0|=${maxRelErrSteep.toExponential(2)})`
);

// 8. 6.8 Running MD calculator checks (matching both lecture examples: course LJ & 1M particles/steps)
const planLJ = P.computeMDRunPlan({ dtFs: 5.0, totalSteps: 10000, saveInterval: 100, nAtoms: 216, bytesPerCoord: 4 });
assert.strictEqual(planLJ.totalPs, 50.0, '5 fs * 10000 steps must equal 50 ps');
assert.strictEqual(planLJ.nFrames, 101, '1 + 10000/100 must equal 101 frames');
assert.strictEqual(planLJ.frameIntervalPs, 0.5);
assert.strictEqual(planLJ.totalBytes, 101 * 216 * 12);

const plan1M = P.computeMDRunPlan({ dtFs: 2.0, totalSteps: 1000000, saveInterval: 1000, nAtoms: 1000000, bytesPerCoord: 4 });
assert.strictEqual(plan1M.nFrames, 1001);
assert.strictEqual(plan1M.totalBytes, 1001 * 1000000 * 12); // 12.012 GB (decimal)
assert.strictEqual(plan1M.everyStepBytes, 1000001 * 1000000 * 12); // 12.000012 TB (decimal)
assert(Math.abs(plan1M.everyStepBytes / 1e12 - 12.0) < 1e-4, '1M atoms x 1M steps must be ~12 TB decimal');
console.log(`[OK] 6.8 MD calculator: LJ (5fs, 10k, 216) -> 50ps / 101f / ${(planLJ.totalBytes / 1e3).toFixed(1)} KB; 1M case -> ${(plan1M.totalBytes / 1e9).toFixed(2)} GB vs ${(plan1M.everyStepBytes / 1e12).toFixed(2)} TB`);

// 9. Verify real local demixing & resources data files if present
const demixManifestPath = path.resolve(__dirname, '../data/demixing/manifest.json');
if (fs.existsSync(demixManifestPath)) {
  const dm = JSON.parse(fs.readFileSync(demixManifestPath, 'utf8'));
  assert(Array.isArray(dm.cases) && dm.cases.length >= 2, 'demixing manifest must have >= 2 cases');
  for (const c of dm.cases) {
    const tj = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/demixing', c.trajectory), 'utf8'));
    const aj = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/demixing', c.analysis), 'utf8'));
    assert.strictEqual(tj.positions_nm.length, c.frame_count);
    assert.strictEqual(tj.labels.length, c.particle_count);
    assert(aj.rdf.r_nm[aj.rdf.r_nm.length - 1] <= c.box_nm * 0.5 + 1e-6, 'RDF r_nm must not exceed L/2');
  }
  console.log(`[OK] 6.9/6.10 real OpenMM demixing data validated (${dm.cases.length} cases)`);
}

console.log('ALL LESSON 06 PHYSICS CHECKS PASSED');
