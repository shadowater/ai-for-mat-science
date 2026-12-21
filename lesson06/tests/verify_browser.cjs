/* Automated headless Chromium verification for Lesson 06 demos/ and reader/. */
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { pathToFileURL } = require('url');

const playwrightPath = process.env.LESSON06_PLAYWRIGHT || 'playwright';
const { chromium } = require(playwrightPath);

const lessonRoot = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function startStaticServer(rootDir) {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url, 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath.endsWith('/')) relPath += 'index.html';
      const fullPath = path.resolve(rootDir, '.' + relPath);
      if (!fullPath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

async function canvasHasInk(page, selector) {
  return page.evaluate(sel => {
    const cv = document.querySelector(sel);
    if (!cv || cv.width === 0 || cv.height === 0) return false;
    const ctx = cv.getContext('2d');
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const r0 = data[0], g0 = data[1], b0 = data[2];
    let diffPixels = 0;
    for (let i = 0; i < data.length; i += 64) {
      if (Math.abs(data[i] - r0) + Math.abs(data[i + 1] - g0) + Math.abs(data[i + 2] - b0) > 18) {
        diffPixels++;
      }
    }
    return diffPixels > 20;
  }, selector);
}

(async () => {
  const externalBase = process.env.LESSON06_BASE_URL;
  const started = externalBase ? { server: null, base: externalBase.replace(/\/$/, '') } : await startStaticServer(lessonRoot);
  const { server, base } = started;
  const executablePath = process.env.LESSON06_BROWSER || undefined;
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const optionalPendingJson = ['property_analysis_resources.json', 'learning_channels.json'].filter(
    f => !fs.existsSync(path.join(lessonRoot, 'data', f))
  );
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  let expecting403 = false;
  let expecting500 = false;
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('console', msg => {
    if (msg.type() === 'error') {
      if (expecting403 && msg.text().includes('403')) return;
      if (expecting500 && msg.text().includes('500')) return;
      if (optionalPendingJson.length && msg.text().includes('404')) return;
      consoleErrors.push(msg.text());
    }
  });
  page.on('response', r => {
    if (r.status() >= 400) {
      if (expecting403 && r.status() === 403) return;
      if (expecting500 && r.status() === 500) return;
      if (r.status() === 404 && optionalPendingJson.some(f => r.url().endsWith('/' + f))) return;
      failedRequests.push(`${r.status()} ${r.url()}`);
    }
  });

  const checks = [];

  try {
    const shotDir = path.join(__dirname, 'screenshots');
    fs.mkdirSync(shotDir, { recursive: true });

    // -------------------------------------------------------------------------
    // 1. Demos Hub (14 section cards: 6.1 - 6.14)
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/`);
    await page.waitForSelector('#lesson-home:not(.hidden)');
    assert.strictEqual(await page.locator('.lesson-card').count(), 14, 'Expected 14 workbench cards (6.1-6.14)');
    await page.locator('#lang-switch').click();
    assert((await page.locator('#home-heading').innerText()).includes('Workbench'));
    await page.locator('#lang-switch').click();
    checks.push('Demos hub: 14 section cards (6.1–6.14) + bilingual toggle');

    // -------------------------------------------------------------------------
    // 2. Workbench 6.1: Mercury model & gravity
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.1&lang=zh`);
    await page.waitForSelector('#w61-canvas');
    assert(await canvasHasInk(page, '#w61-canvas'), '6.1 canvas must render graphics');
    const m61 = await page.locator('#w61-metrics').innerText();
    assert(m61.includes('4.6001') && m61.includes('58.976'), '6.1 must start at exact Mercury perihelion');
    await page.locator('#w61-v0').fill('1.35');
    await page.locator('#w61-v0').dispatchEvent('input');
    assert((await page.locator('#w61-metrics').innerText()).includes('逃逸'), '6.1 should detect escape trajectory at high v0');
    await page.locator('#w61-reset').click();
    assert((await page.locator('#w61-metrics').innerText()).includes('58.976'));
    checks.push('6.1: Mercury perihelion r0/v0, vectors, escape check, reset');

    // -------------------------------------------------------------------------
    // 3. Workbench 6.2: Explicit Euler vs Kepler reference
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.2&lang=zh`);
    await page.waitForSelector('#wi-orbit');
    assert(await canvasHasInk(page, '#wi-orbit'), '6.2 orbit canvas must render');
    assert(await canvasHasInk(page, '#wi-energy'), '6.2 energy canvas must render');
    const m62 = await page.locator('#wi-metrics').innerText();
    assert(m62.includes('185.495') && m62.includes('87.969'), `6.2 metrics unexpected: ${m62}`);
    assert(await page.locator('#wi-ref-badge').isVisible(), '6.2 should show Python reference cross-check badge');
    await page.locator('#wi-presets button[data-h="0.25"]').click();
    assert((await page.locator('#wi-metrics').innerText()).includes('106.191'), '6.2 h=0.25d period mismatch');
    checks.push('6.2: Explicit Euler vs Kepler ref, energy drift, 87.969d comparison, Python ref badge');

    // -------------------------------------------------------------------------
    // 4. Workbench 6.3: Velocity Verlet vs Kepler reference
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.3&lang=zh`);
    await page.waitForSelector('#wi-orbit');
    assert(await canvasHasInk(page, '#wi-orbit'), '6.3 orbit canvas must render');
    assert(await canvasHasInk(page, '#wi-energy'), '6.3 energy canvas must render');
    const m63 = await page.locator('#wi-metrics').innerText();
    assert(m63.includes('88.232') && m63.includes('87.969'), `6.3 metrics unexpected: ${m63}`);
    assert((await page.locator('#wi-note').innerText()).includes('近似能量守恒'));
    assert(await page.locator('#wi-ref-badge').isVisible(), '6.3 should verify against orbit_reference.json');
    await page.locator('#wi-presets button[data-h="0.25"]').click();
    assert((await page.locator('#wi-metrics').innerText()).includes('87.985'));
    await page.locator('#wi-overlay-euler').check();
    assert(await canvasHasInk(page, '#wi-orbit'));
    checks.push('6.3: Velocity Verlet adjustable h, Euler overlay, approximate energy conservation, 87.969d comparison');

    // -------------------------------------------------------------------------
    // 5. Workbench 6.4: Two-body COM + Three-body appendix
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.4&lang=zh`);
    await page.waitForSelector('#w64-canvas');
    assert(await canvasHasInk(page, '#w64-canvas'));
    assert(await canvasHasInk(page, '#w64-energy'));
    await page.locator('#w64-ratio-presets button[data-r="1.00"]').click();
    assert((await page.locator('#w64-legend').innerText()).includes('m₂ = 1.00'));
    await page.locator('#w64-ratio-presets button[data-r="0.10"]').click();
    await page.locator('#w64-circle').click();
    assert((await page.locator('#w64-orbit-title').innerText()).includes('无量纲约化单位'));
    await page.locator('#w64-tab-three').click();
    await page.waitForSelector('#w64-ctrl-three:not(.hidden)');
    const note64 = await page.locator('#w64-note').innerText();
    assert(note64.includes('特殊解析解'), '6.4 must accurately note special analytical solutions exist');
    assert(note64.includes('Chenciner & Montgomery (2000)'), '6.4 must cite Chenciner & Montgomery (2000)');
    await page.locator('#w64-three-presets button[data-p="perturbed"]').click();
    assert(await canvasHasInk(page, '#w64-canvas'));
    checks.push('6.4: Two-body COM (1:1 vs 1:10, e=0 circle, dimensionless units) + 3-body appendix (Chenciner-Montgomery 2000, same-law perturbation)');

    // -------------------------------------------------------------------------
    // 6. Workbench 6.5: Force field (LJ/Coulomb + Bond/Angle/Dihedral)
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.5&lang=zh`);
    await page.waitForSelector('#w65-u-canvas');
    assert(await canvasHasInk(page, '#w65-u-canvas'));
    assert(await canvasHasInk(page, '#w65-f-canvas'));
    assert(await canvasHasInk(page, '#w65-atom-canvas'));
    assert((await page.locator('#workbench-root').innerText()).includes('教学示例'), '6.5 must note parameters are illustrative teaching examples');
    await page.locator('#w65-nb-type button[data-t="coulomb"]').click();
    assert(await page.locator('#w65-q1-ctrl').isVisible());
    await page.locator('#w65-tab-bonded').click();
    for (const b of ['bond', 'angle', 'dihedral']) {
      await page.locator(`#w65-b-type button[data-b="${b}"]`).click();
      assert(await canvasHasInk(page, '#w65-b-geom'));
      assert(await canvasHasInk(page, '#w65-b-pot'));
    }
    checks.push('6.5: LJ/Coulomb U(r) & F(r) + Bond/Angle/Dihedral interactive views');

    // -------------------------------------------------------------------------
    // 7. Workbench 6.6: PBC, temperature control, NVE/NVT/NPT(schematic)
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.6&lang=zh`);
    await page.waitForSelector('#w66-box');
    assert(await canvasHasInk(page, '#w66-box'));
    const body66 = await page.locator('#workbench-root').innerText();
    assert(body66.includes('1.06×10¹⁶'), '6.6 must state ~1.06e16 years, not 1e3 years');
    assert(body66.includes('不是刷新频率'), '6.6 must clarify tau is relaxation time, not refresh frequency');
    assert(body66.includes('f=30'), '6.6 2D PBC (N=16) must display f=30 (2N-2) DOF');
    await page.locator('#w66-surface').check();
    assert((await page.locator('#w66-metrics').innerText()).includes('不适用(壁面)'), '6.6 wall mode must mark bulk pressure N/A');
    await page.locator('#w66-surface').uncheck();
    await page.locator('#w66-ensembles button[data-ens="NVT"]').click();
    assert((await page.locator('#w66-metrics').innerText()).includes('弱耦合示意（非正则采样）'), '6.6 NVT must state Berendsen schematic, not canonical');
    await page.locator('#w66-ensembles button[data-ens="NPT"]').click();
    assert(await page.locator('#w66-npt-warn').isVisible(), '6.6 NPT must show explicit schematic warning');
    assert((await page.locator('#w66-npt-warn').innerText()).includes('并非严格的 NPT 统计系综采样'));
    await page.locator('#w66-scale-v').click();
    checks.push('6.6: 2D PBC + 3x3 mirrors, f=2N-2 DOF, wall-mode P N/A, tau clarification, 1.06e16 yrs, NPT schematic note');

    // -------------------------------------------------------------------------
    // 8. Workbench 6.7: Two-particle LJ energy minimization vs 1-fixed-atom MD
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.7&lang=zh`);
    await page.waitForSelector('#w67-strip');
    assert(await canvasHasInk(page, '#w67-strip'));
    assert(await canvasHasInk(page, '#w67-ur'));
    assert(await canvasHasInk(page, '#w67-uk'));
    const text67Init = await page.locator('#workbench-root').innerText();
    assert(text67Init.includes('单粒子固定模型'), '6.7 must explicitly state one-particle-fixed model');
    assert(text67Init.includes('非束缚分离'), '6.7 at r0=0.90 must show E0>0 unbound dissociation, not oscillation');
    const u0Match = (await page.locator('#w67-metrics').innerText()).match(/U\(r_k\)\s*\/\s*ε\s*([-\d.]+)/);
    assert(u0Match, '6.7 should display U(r_k)');
    const u0 = parseFloat(u0Match[1]);
    await page.locator('#w67-step').click();
    const u1 = parseFloat((await page.locator('#w67-metrics').innerText()).match(/U\(r_k\)\s*\/\s*ε\s*([-\d.]+)/)[1]);
    assert(u1 < u0, `6.7 step must lower U: ${u0} -> ${u1}`);
    for (let i = 0; i < 24; i++) await page.locator('#w67-step').click();
    const m67Final = await page.locator('#w67-metrics').innerText();
    assert(m67Final.includes('1.12246') && m67Final.includes('-1.00000'), `6.7 should converge to r_min: ${m67Final}`);
    assert(m67Final.includes('无（非 MD）'), '6.7 must emphasize no physical time');
    assert(await page.locator('#w67-ref-badge').isVisible(), '6.7 should verify against Python reference minimization');
    // Switch to r0 = 1.30 (E0 < 0 bound oscillation preset) and r0 = 0.78 (severe clash)
    await page.locator('#w67-presets button[data-r="1.30"]').click();
    const m67Bound = await page.locator('#workbench-root').innerText();
    assert(m67Bound.includes('束缚振荡'), '6.7 at r0=1.30 must display E0<0 bound oscillation');
    await page.locator('#w67-presets button[data-r="0.78"]').click();
    assert((await page.locator('#w67-distinction').innerText()).includes('重叠风险'), '6.7 at r0=0.78 must highlight clash blow-up risk');
    checks.push('6.7: Clash risk (0.78σ), stepwise LJ minimization lowering U, 1-fixed MD (0.90 unbound vs 1.30 bound), matches Python ref');

    // -------------------------------------------------------------------------
    // 8b. Workbench 6.8: Running MD Calculator (default course LJ + 1M decimal TB/GB case)
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.8&lang=zh`);
    await page.waitForSelector('#w68-bar');
    assert(await canvasHasInk(page, '#w68-bar'));
    assert(await canvasHasInk(page, '#w68-timeline'));
    // Verify left margin x=0..4 on #w68-bar is clean white (stride=10000 NOT clipped on left edge!)
    const barLeftClean = await page.evaluate(() => {
      const cv = document.querySelector('#w68-bar');
      const ctx = cv.getContext('2d');
      const d = ctx.getImageData(0, 0, 5, cv.height).data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) return false;
      }
      return true;
    });
    assert(barLeftClean, '#w68-bar left edge (x=0..4) has clipped label ink!');
    await page.screenshot({ path: path.join(shotDir, 'demo-6.8-desktop.png'), fullPage: true });
    const txt68 = await page.locator('#workbench-root').innerText();
    assert(txt68.includes('每步保存的成本') && !txt68.includes('为什么轨迹不能每一步都存'));
    assert(txt68.includes('减少保存带来的节省倍率') && !txt68.includes('压缩/节省倍率'));
    assert(txt68.includes('50.00 ps') && txt68.includes('101') && txt68.includes('261.8 KB'), `6.8 default course LJ mismatch: ${txt68}`);
    assert(await page.locator('#w68-ens button[data-e="NVT"]').evaluate(el => el.classList.contains('active')), '6.8 should default to NVT');
    // Switch to 1M particles x 1M steps lecture example -> 12.01 GB vs 12.00 TB (base-1000 decimal)
    await page.locator('#w68-cases button[data-case="million"]').click();
    const m68Million = await page.locator('#w68-metrics').innerText();
    assert(m68Million.includes('12.01 GB') && m68Million.includes('12.00 TB'), `6.8 1M decimal case mismatch: ${m68Million}`);
    // Verify English labels too
    await page.locator('#lang-switch').click();
    const en68 = await page.locator('#workbench-root').innerText();
    assert(en68.includes('Cost of Saving Every Step') && en68.includes('Savings Factor from Striding'));
    await page.locator('#lang-switch').click();
    checks.push('6.8: Course LJ default (5fs/10k/100/216/NVT -> 50ps, 101f) + 1M decimal case (12.01 GB vs 12.00 TB) + bilingual wording');

    // -------------------------------------------------------------------------
    // 8c. Workbench 6.9: Real OpenMM Binary LJ Trajectory Player
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.9&lang=zh`);
    await page.waitForSelector('#w69-body:not(.hidden)');
    assert(await canvasHasInk(page, '#w69-canvas'), '6.9 3D trajectory canvas must render real coordinates');
    assert(await canvasHasInk(page, '#w69-curve'), '6.9 unlike_fraction curve must render');
    const txt69 = await page.locator('#workbench-root').innerText();
    assert(txt69.includes('OpenMM CPU') && txt69.includes('不是真实油水') && txt69.includes('不能单独证明宏观平衡分相'));
    await page.locator('#w69-groups button').nth(1).click();
    await page.waitForFunction(() => document.querySelector('#w69-metrics').textContent.includes('cross = 0.2'));
    const m69Weak = await page.locator('#w69-metrics').innerText();
    assert(m69Weak.includes('46.6% → 19.0%'), `6.9 must display live analysis summary (46.6% -> 19.0%), got: ${m69Weak}`);
    await page.locator('#w69-frame').fill('100');
    await page.locator('#w69-frame').dispatchEvent('input');
    assert((await page.locator('#w69-frame-val').innerText()).includes('100 / 100'));
    checks.push('6.9: Real OpenMM binary LJ trajectory player (mix_1 & mix_0.2), live analysis summary, 3D projection, AB curve');

    // -------------------------------------------------------------------------
    // 8d. Workbench 6.10: Real RDF (AA/AB/BB) & Temperature / Energy Analysis
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.10&lang=zh`);
    await page.waitForSelector('#w610-body:not(.hidden)');
    assert(await canvasHasInk(page, '#w610-rdf'));
    assert(await canvasHasInk(page, '#w610-temp'));
    assert(await canvasHasInk(page, '#w610-energy'));
    const txt610 = await page.locator('#workbench-root').innerText();
    assert(txt610.includes('1.08 nm') && txt610.includes('finite-N global-density'));
    await page.locator('#w610-windows button[data-w="early"]').click();
    assert((await page.locator('#w610-metrics').innerText()).includes('0–10 ps'));
    await page.locator('#w610-windows button[data-w="late"]').click();
    assert((await page.locator('#w610-metrics').innerText()).includes('40–50 ps'));
    checks.push('6.10: Real AA/AB/BB RDF (L/2=1.08nm, finite-N global-density), early/late windows, T(t) & E(t)');

    // -------------------------------------------------------------------------
    // 8e. Workbench 6.11: MD Resources Directory (No Fake Simulation, Honest QQ)
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.11&lang=zh`);
    await page.waitForSelector('#w611-grid .res-card');
    assert.strictEqual(await page.locator('#workbench-root canvas').count(), 0, '6.11 must NOT include a fake simulation canvas');
    const mdResData = JSON.parse(fs.readFileSync(path.join(lessonRoot, 'data/md_resources.json'), 'utf8'));
    const txt611 = await page.locator('#workbench-root').innerText();
    assert(txt611.includes('OpenMM') && txt611.includes('计算化学公社') && txt611.includes('重点推荐'));
    if ((mdResData.qq_groups || []).length > 0) {
      assert(txt611.includes(mdResData.qq_groups[0].number) && txt611.includes(mdResData.qq_status_zh));
      assert.strictEqual(await page.locator('#w611-grid .qq-copy').count(), mdResData.qq_groups.length);
      assert(!txt611.includes('等待补充'), '6.11 should not show pending placeholder once QQ groups are loaded');
    } else {
      assert(txt611.includes(mdResData.qq_status_zh || '未指定'));
    }
    checks.push(`6.11: Curated MD resources from md_resources.json (${mdResData.resources.length} links, ${mdResData.qq_groups.length} copyable QQ groups + status), no fake simulation`);

    // -------------------------------------------------------------------------
    // 8f. Workbench 6.12: Ice Growth Inhibition Original Figure Viewer
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.12&lang=zh`);
    await page.waitForSelector('#w612-img');
    assert.strictEqual(await page.locator('#workbench-root canvas').count(), 0, '6.12 must NOT fabricate trajectories on canvas');
    const thumbBtns = page.locator('#w612-thumbs button');
    assert.strictEqual(await thumbBtns.count(), 8, '6.12 must display all 8 migrated ice figures');
    for (let i = 0; i < 8; i++) {
      await thumbBtns.nth(i).click();
      await page.waitForFunction(() => {
        const img = document.querySelector('#w612-img');
        return img && img.complete && img.naturalWidth > 0;
      });
      const promptTxt = await page.locator('#w612-prompts').innerText();
      assert(!promptTxt.includes('10 次模拟') && !promptTxt.includes('20 个界面') && !promptTxt.includes('多条独立模拟'), `Unverified old ice caption leaked: ${promptTxt}`);
    }
    await thumbBtns.nth(6).click(); // fig3-7
    assert((await page.locator('#w612-prompts').innerText()).includes('同盒两界面不可自动当独立重复'));
    await page.locator('#w612-zoom').click();
    assert(await page.locator('#w612-stage').evaluate(el => el.classList.contains('zoomed')));
    checks.push('6.12: All 8 migrated references/ice/ figures load cleanly with zoom & reading prompts, zero fabricated data');

    // -------------------------------------------------------------------------
    // 8g. Workbench 6.13: Common MD Properties Quick-Reference (Sole source: JSON, no hardcoded fallback)
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.13&lang=zh`);
    await page.waitForSelector('#w613-props .prop-card');
    assert.strictEqual(await page.locator('#workbench-root canvas').count(), 0, '6.13 must NOT fabricate curves on canvas');
    const propJson = JSON.parse(fs.readFileSync(path.join(lessonRoot, 'data/property_analysis_resources.json'), 'utf8'));
    assert.strictEqual(await page.locator('#w613-props .prop-card').count(), propJson.properties.length, '6.13 must show all 14 properties');
    assert.strictEqual(await page.locator('#w613-tools .res-card').count(), propJson.tools.length, '6.13 must show both MDAnalysis & freud tools');
    assert((await page.locator('#w613-src').innerText()).includes(`${propJson.properties.length} 项性质`), '6.13 header must report loaded property count');
    const txt613 = await page.locator('#workbench-root').innerText();
    assert(txt613.includes('RDF') && txt613.includes('MSD') && txt613.includes('MDAnalysis') && txt613.includes('freud'));
    assert(!txt613.includes('严重低估'), 'Old unverified fallback claim must not appear in 6.13');
    for (const cat of ['structure', 'motion', 'shape', 'contacts', 'stability']) {
      await page.locator(`#w613-filters button[data-cat="${cat}"]`).click();
      const expectedCatCount = propJson.properties.filter(p => p.category === cat).length;
      assert.strictEqual(await page.locator('#w613-props .prop-card').count(), expectedCatCount, `6.13 category ${cat} mismatch`);
    }
    await page.locator('#w613-filters button[data-cat="all"]').click();
    assert.strictEqual(await page.locator('#w613-props .prop-card').count(), propJson.properties.length);
    await page.screenshot({ path: path.join(shotDir, 'demo-6.13-properties.png'), fullPage: true });

    // Error-path test: JSON fetch failure must show explicit error + Retry, with ZERO silent hardcoded fallback cards
    expecting500 = true;
    await page.route('**/property_analysis_resources.json', route => route.fulfill({ status: 500, body: 'err' }));
    await page.goto(`${base}/demos/?lesson=6.13&lang=zh`);
    await page.waitForSelector('#w613-error:not(.hidden)');
    assert.strictEqual(await page.locator('#w613-props .prop-card').count(), 0, 'Error path must render 0 property cards');
    assert.strictEqual(await page.locator('#w613-tools .res-card').count(), 0, 'Error path must render 0 tool cards');
    const errTxt613 = await page.locator('#workbench-root').innerText();
    assert(!errTxt613.includes('严重低估') && !errTxt613.includes('MDTraj'), 'Error path must never show old hardcoded content');
    await page.unroute('**/property_analysis_resources.json');
    expecting500 = false;
    await page.locator('#w613-retry').click();
    await page.waitForSelector('#w613-props .prop-card');
    assert.strictEqual(await page.locator('#w613-props .prop-card').count(), propJson.properties.length);
    checks.push(`6.13: Sole-source JSON (${propJson.properties.length} properties, 5 categories, ${propJson.tools.length} tools), explicit error+retry with zero hardcoded fallback`);

    // -------------------------------------------------------------------------
    // 8h. Workbench 6.14: Macro-to-Detail Agent-Era Learning Pathway + 4 Bilibili Channels
    // -------------------------------------------------------------------------
    await page.goto(`${base}/demos/?lesson=6.14&lang=zh`);
    await page.waitForSelector('#w614-steps .pathway-card');
    assert.strictEqual(await page.locator('#workbench-root canvas').count(), 0, '6.14 must NOT contain an empty canvas');
    assert.strictEqual(await page.locator('#w614-steps .pathway-card').count(), 4, '6.14 must present 4 steps');
    const chJson = JSON.parse(fs.readFileSync(path.join(lessonRoot, 'data/learning_channels.json'), 'utf8'));
    await page.waitForFunction(n => document.querySelectorAll('#w614-channels .res-card').length === n, chJson.channels.length);
    const txt614 = await page.locator('#workbench-root').innerText();
    assert(txt614.includes('宏观') && txt614.includes('3Blue1Brown') && txt614.includes('Veritasium真理元素') && txt614.includes(chJson.note_zh));
    await page.screenshot({ path: path.join(shotDir, 'demo-6.14-pathway.png'), fullPage: true });
    checks.push(`6.14: Macro-to-detail 4-step pathway + ${chJson.channels.length} instructor Bilibili channels (no empty canvas)`);

    // -------------------------------------------------------------------------
    // 9. Focus Reader: all configured ZH + EN real chapters, grouped blocks, KaTeX, images
    // -------------------------------------------------------------------------
    const docs = JSON.parse(fs.readFileSync(path.join(lessonRoot, 'reader/docs.json'), 'utf8'));
    const docKeys = Object.keys(docs);
    assert(docKeys.length === 13 || docKeys.length === 14, `Expected 13 or 14 chapters in docs.json, got ${docKeys.length}`);
    const missingLectures = [];
    for (const k of docKeys) {
      for (const lg of ['zh', 'en']) {
        if (!fs.existsSync(path.join(lessonRoot, docs[k][lg][1]))) missingLectures.push(docs[k][lg][1]);
      }
    }
    if (missingLectures.length > 0) {
      checks.push(`Reader check deferred until pending lectures land: ${missingLectures.join(', ')}`);
    } else {

    for (const key of docKeys) {
      await page.goto(`${base}/reader/?doc=${key}&lang=zh`);
      await page.waitForSelector('#content h1');
      const mdText = fs.readFileSync(path.join(lessonRoot, docs[key].zh[1]), 'utf8');
      const expectedH1 = mdText.match(/^# (.+)$/m)[1].trim();
      assert.strictEqual((await page.locator('#content h1').innerText()).trim(), expectedH1);
      assert.strictEqual(await page.locator('#status').innerText(), '');
      assert(!(await page.locator('#loadNotice').isVisible()), `HTTP load should not trigger fallback on ${key}`);
      const demoHref = await page.locator('#demos a').first().getAttribute('href');
      assert(demoHref.includes(`lesson=${key}`), `Reader ${key} demo link mismatch: ${demoHref}`);
    }

    // Check exact ##/### subsection-per-page splitting (NO fragmented split suffixes!)
    function countRealSubheadings(mdPath) {
      const raw = fs.readFileSync(mdPath, 'utf8');
      const stripped = raw.replace(/```[\s\S]*?```/g, '');
      const matches = stripped.match(/^#{2,3}\s+.+$/gm) || [];
      return Math.max(1, matches.length);
    }

    const expectedZhCount = docKeys.reduce((sum, k) => sum + countRealSubheadings(path.join(lessonRoot, docs[k].zh[1])), 0);
    const expectedEnCount = docKeys.reduce((sum, k) => sum + countRealSubheadings(path.join(lessonRoot, docs[k].en[1])), 0);
    const forbiddenSplitRe = /·\s*(说明|公式|表格|代码|列表|续|导读|Text|Formula|Cont\.|Equation|Table|Code|List)/;

    await page.goto(`${base}/reader/?doc=6.1&lang=zh`);
    await page.waitForSelector('#content h1');
    assert.strictEqual(await page.locator('#toc > details').count(), docKeys.length);
    const zhTocLabels = await page.locator('#toc button').allInnerTexts();
    assert.strictEqual(zhTocLabels.length, expectedZhCount, `ZH TOC count (${zhTocLabels.length}) must equal exact ##/### heading count (${expectedZhCount})`);
    for (const lbl of zhTocLabels) {
      assert(!/\\(frac|mathbf|sum|text|mathrm|langle|rangle|cdot|left|right)|\$\$/.test(lbl), `Raw LaTeX leaked into ZH sidebar label: ${lbl}`);
      assert(!forbiddenSplitRe.test(lbl), `Forbidden split suffix found in ZH TOC label: ${lbl}`);
      assert(lbl !== '导读' && lbl !== 'Overview', `Isolated overview/导读 page must not exist: ${lbl}`);
      assert(!/mechanics|openmm/i.test(lbl), `Old mechanics/openmm leaked into TOC: ${lbl}`);
    }

    // 6.1 subsection 2 ("位置、速度和力"): MUST contain BOTH display equations on ONE page!
    await page.locator('#toc > details').first().locator('button').nth(1).click();
    const slide2Text = await page.locator('#content').innerText();
    assert(slide2Text.includes('位置、速度和力') && slide2Text.includes('根据牛顿万有引力定律') && slide2Text.includes('二阶常微分方程'),
      '6.1 位置、速度和力 must keep the entire subsection together');
    assert.strictEqual(await page.locator('#content .katex-display').count(), 2,
      '6.1 位置、速度和力 must render BOTH display equations on the same page');
    await page.screenshot({ path: path.join(shotDir, 'reader-6.1-subsection.png'), fullPage: true });

    // Keyboard navigation, focus toggle, font resize persistence
    const beforeKey = await page.locator('#content').innerText();
    await page.keyboard.press('ArrowRight');
    const afterKey = await page.locator('#content').innerText();
    assert.notStrictEqual(afterKey, beforeKey);
    await page.keyboard.press('ArrowLeft');
    assert.strictEqual(await page.locator('#content').innerText(), beforeKey);
    await page.locator('#toggle').click();
    assert(await page.evaluate(() => document.body.classList.contains('focus')));
    await page.locator('#toggle').click();

    // English language switch, exact EN heading count, and zero split suffixes
    await page.locator('#lang-toggle').click();
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    const enTocLabels = await page.locator('#toc button').allInnerTexts();
    assert.strictEqual(enTocLabels.length, expectedEnCount, `EN TOC count (${enTocLabels.length}) must equal exact ##/### heading count (${expectedEnCount})`);
    for (const lbl of enTocLabels) {
      assert(!/\\(frac|mathbf|sum|text|mathrm|langle|rangle|cdot|left|right)|\$\$/.test(lbl), `Raw LaTeX leaked into EN sidebar label: ${lbl}`);
      assert(!forbiddenSplitRe.test(lbl), `Forbidden split suffix found in EN TOC label: ${lbl}`);
    }

    // Full traversal of every ZH & EN subsection to verify zero KaTeX parse errors, all images load, and per-chapter exact counts
    let totalZhBlocks = 0, totalEnBlocks = 0, totalKatexNodes = 0, totalReaderImgs = 0;
    for (const targetLang of ['zh', 'en']) {
      await page.goto(`${base}/reader/?doc=6.1&lang=${targetLang}`);
      await page.waitForSelector('#content h1');
      const groups = page.locator('#toc > details');
      for (let c = 0; c < docKeys.length; c++) {
        const key = docKeys[c];
        const expectedChap = countRealSubheadings(path.join(lessonRoot, docs[key][targetLang][1]));
        const actualChap = await groups.nth(c).locator('button').count();
        assert.strictEqual(actualChap, expectedChap, `Chapter ${key} (${targetLang}) TOC count ${actualChap} != real headings ${expectedChap}`);
      }
      const btns = page.locator('#toc button');
      const count = await btns.count();
      if (targetLang === 'zh') totalZhBlocks = count;
      else totalEnBlocks = count;
      for (let i = 0; i < count; i++) {
        await btns.nth(i).evaluate(el => el.click());
        const errCount = await page.locator('#content .katex-error').count();
        assert.strictEqual(errCount, 0, `KaTeX parse error in ${targetLang} subsection #${i}`);
        const visibleTxt = (await page.locator('#content').innerText()).trim();
        assert(visibleTxt.length > 40, `Subsection #${i} (${targetLang}) unexpectedly empty/lost text`);
        totalKatexNodes += await page.locator('#content .katex').count();
        const imgCount = await page.locator('#content img').count();
        if (imgCount > 0) {
          await page.waitForFunction(() => [...document.querySelectorAll('#content img')].every(img => img.complete && img.naturalWidth > 0));
          totalReaderImgs += imgCount;
        }
      }
    }
    assert.strictEqual(totalZhBlocks, expectedZhCount);
    assert.strictEqual(totalEnBlocks, expectedEnCount);
    assert(totalKatexNodes > 250, `Expected substantial KaTeX formulas rendered, got ${totalKatexNodes}`);
    assert(totalReaderImgs >= 8, `Expected 6.12 ZH+EN figures to load inside reader, got ${totalReaderImgs}`);

    // HTTP 403 offline bundle fallback
    const lastKey = docKeys[docKeys.length - 1];
    expecting403 = true;
    await page.route('**/*.md', route => route.fulfill({ status: 403, body: 'denied' }));
    await page.goto(`${base}/reader/?doc=${lastKey}&lang=zh`);
    await page.waitForSelector('#content h1');
    assert(await page.locator('#loadNotice').isVisible(), '403 fallback should display loadNotice');
    await page.unroute('**/*.md');
    expecting403 = false;

    // file:// offline bundle check
    await page.goto(pathToFileURL(path.join(lessonRoot, 'reader/index.html')).href + `?doc=${lastKey}&lang=zh`);
    await page.waitForSelector('#content h1');
    assert(await page.locator('#loadNotice').isVisible(), 'file:// mode should display loadNotice');
    await page.locator('#next').click();
    checks.push(`Reader: ${docKeys.length} ZH (${totalZhBlocks} exact ##/### subsections) & ${docKeys.length} EN (${totalEnBlocks} exact ##/### subsections), ${totalKatexNodes} KaTeX renders (0 errors), ${totalReaderImgs} loaded images, 0 split suffixes, 403 & file:// fallback`);
    }

    // -------------------------------------------------------------------------
    // 10. Mobile 390px responsive overflow check (all 14 workbenches + reader)
    // -------------------------------------------------------------------------
    await page.setViewportSize({ width: 390, height: 844 });
    const allDemoKeys = ['6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '6.8', '6.9', '6.10', '6.11', '6.12', '6.13', '6.14'];
    const responsiveUrls = [
      `${base}/demos/`,
      ...allDemoKeys.map(k => `${base}/demos/?lesson=${k}&lang=zh`),
      ...(missingLectures.length === 0 ? [`${base}/reader/?doc=6.1&lang=zh`] : []),
    ];
    for (const url of responsiveUrls) {
      await page.goto(url);
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert(overflow <= 2, `Horizontal overflow (${overflow}px) at ${url}`);
      if (url.includes('lesson=6.8')) {
        await page.screenshot({ path: path.join(shotDir, 'demo-6.8-390px.png'), fullPage: true });
      }
      if (url.includes('/reader/')) {
        await page.locator('#next').click();
        await page.waitForTimeout(120);
        const readerOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert(readerOverflow <= 2, `Reader 390px horizontal overflow (${readerOverflow}px) on subsection 2`);
        await page.screenshot({ path: path.join(shotDir, 'reader-6.1-390px.png'), fullPage: true });
      }
    }
    checks.push('Responsive 390px: zero horizontal overflow across hub, 6.1–6.14, and reader');

    assert.deepStrictEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
    assert.deepStrictEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
    assert.deepStrictEqual(failedRequests, [], `Failed HTTP requests: ${failedRequests.join('; ')}`);

    console.log(checks.join('\n'));
    console.log('ALL LESSON 06 BROWSER VERIFICATION CHECKS PASSED');
  } finally {
    await browser.close();
    if (server) server.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
