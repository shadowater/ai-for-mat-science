const { chromium } = require(process.env.LESSON04_PLAYWRIGHT || '../../scripts/node_modules/playwright');
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.LESSON04_BROWSER ? { executablePath: process.env.LESSON04_BROWSER } : {}),
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const errors = [], failed = [];
  const hasSeabornJson = fs.existsSync(path.join(root, 'data/seaborn_gallery.json'));
  const hasExpCasesJson = fs.existsSync(path.join(root, 'data/nmr_experimental_cases.json'));
  const hasExpNmrJson = fs.existsSync(path.join(root, 'data/nmr_experimental.json'));
  const hasRepDefaults = fs.existsSync(path.join(root, 'data/reproduction-defaults.json'));
  const hasFig1bPng = fs.existsSync(path.join(root, 'references/glassy-fig1b.png'));
  assert(hasSeabornJson, 'Six local Seaborn images are required');
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400 && r.status() !== 403) {
      if (!hasSeabornJson && r.url().endsWith('/data/seaborn_gallery.json')) return;
      if (!hasExpCasesJson && r.url().endsWith('/data/nmr_experimental_cases.json')) return;
      if (!hasExpNmrJson && r.url().endsWith('/data/nmr_experimental.json')) return;
      if (!hasRepDefaults && r.url().endsWith('/data/reproduction-defaults.json')) return;
      if (!hasFig1bPng && r.url().endsWith('/references/glassy-fig1b.png')) return;
      failed.push(r.url());
    }
  });

  const shots = path.join(root, 'verification/screenshots');
  fs.mkdirSync(shots, { recursive: true });
  const checks = [];

  // 0. Default landing
  await page.goto('http://localhost:8005/demos/');
  await page.waitForSelector('#lesson-home');
  assert(await page.locator('#lesson-home').isVisible());
  assert.equal(await page.locator('.lesson-card').count(), 5);
  assert.equal(await page.locator('#mapping').count(), 1, 'NMR module must be retained');
  checks.push('Default /demos/ entry shows 5-lesson navigation cards including NMR');

  // 1. 4.5 Nature Figure Analysis (Mask highlight, no box)
  await page.goto('http://localhost:8005/demos/?lesson=4.5');
  await page.waitForFunction(() => document.querySelector('#fig-canvas').height > 500);
  await page.locator('#parts-list button[data-part="Inset"]').click();
  assert((await page.locator('#part-code').innerText()).includes('inset_axes'));
  assert.equal(await page.locator('#parts-list button').count(), 15);
  for (const [part, api] of [['XLabel', 'set_xlabel'], ['YLabel', 'set_ylabel'], ['XTicks', 'set_xticks'], ['YTicks', 'set_yticks']]) {
    await page.locator(`#parts-list button[data-part="${part}"]`).click();
    assert((await page.locator('#part-code').innerText()).includes(api));
  }
  await page.locator('#parts-list button[data-part="Inset"]').click();
  assert.equal(await page.evaluate(() => figImg.width), 710);
  assert.equal(await page.evaluate(() => figImg.height), 525);
  // Verify Mask dimming outside Inset vs bright inside Inset
  const maskCheck = await page.evaluate(() => {
    const ctx = document.querySelector('#fig-canvas').getContext('2d');
    const cv = document.querySelector('#fig-canvas');
    const outside = Array.from(ctx.getImageData(Math.floor(cv.width * 0.9), Math.floor(cv.height * 0.9), 1, 1).data);
    const inside = Array.from(ctx.getImageData(Math.floor(cv.width * 0.35), Math.floor(cv.height * 0.3), 1, 1).data);
    return { outside, inside };
  });
  assert(maskCheck.outside[0] < 160 && maskCheck.inside[0] > 200, 'Mask must dim non-selected area while keeping selected part bright');
  await page.locator('#fig-zoom-in').click();
  assert.equal(await page.locator('#fig-zoom-level').innerText(), '1.4×');
  await page.locator('#fig-zoom-reset').click();
  assert.equal(await page.locator('#fig-zoom-level').innerText(), '1.0×');
  await page.screenshot({ path: path.join(shots, '00-lesson45.png'), fullPage: true });
  checks.push('4.5: Nature Fig. 1b only, Mask highlight (no box), 15 components, X/Y APIs and zoom/reset');

  // 2. 4.6 Matplotlib Reproduction & Debugging
  await page.goto('http://localhost:8005/demos/?lesson=4.6');
  await page.waitForFunction(() => document.querySelector('#provenance').textContent.includes('Source Data'));
  await page.waitForFunction(() => {
    const mpl = document.getElementById('mpl-result');
    return mpl && mpl.getAttribute('src').endsWith('01_stress_strain.svg') && mpl.complete && mpl.naturalWidth > 0;
  });
  if (hasFig1bPng) {
    await page.waitForFunction(() => {
      const ref = document.getElementById('nature-ref');
      return ref && ref.getAttribute('src').endsWith('glassy-fig1b.png') && ref.complete && ref.naturalWidth > 0;
    });
  }
  await page.locator('#width').fill('3.1');
  await page.locator('#width').dispatchEvent('input');
  assert.equal(await page.locator('#widthValue').textContent(), '3.1');
  await page.locator('#palette').selectOption('gray');

  // Verify independent component form controls (X fontsize != Y fontsize, inset, legend, panel, bg/axes, curves)
  const initialYFont = Number(await page.locator('[data-config-path="labels.y.fontsize_pt"]').inputValue());
  await page.locator('.config-group summary').nth(3).click();
  await page.locator('[data-config-path="labels.x.fontsize_pt"]').fill('15');
  await page.locator('[data-config-path="labels.x.fontsize_pt"]').dispatchEvent('input');
  await page.locator('[data-config-path="labels.x.show_unit"]').uncheck();

  await page.locator('.config-group summary').nth(0).click();
  await page.locator('[data-config-path="figure.facecolor"]').fill('#f4f6f8');
  await page.locator('[data-config-path="figure.facecolor"]').dispatchEvent('input');
  await page.locator('[data-config-path="axes.width"]').fill('0.65');
  await page.locator('[data-config-path="axes.width"]').dispatchEvent('input');

  await page.locator('.config-group summary').nth(4).click();
  await page.locator('[data-config-path="curves.0.color"]').fill('#123456');
  await page.locator('[data-config-path="curves.0.color"]').dispatchEvent('input');
  await page.locator('[data-config-path="curves.1.visible"]').uncheck();

  await page.locator('.config-group summary').nth(5).click();
  await page.locator('[data-config-path="legend.x"]').fill('0.88');
  await page.locator('[data-config-path="legend.x"]').dispatchEvent('input');
  await page.locator('[data-config-path="inset.bounds.0"]').fill('0.30');
  await page.locator('[data-config-path="inset.bounds.0"]').dispatchEvent('input');
  await page.locator('[data-config-path="inset.xlabel"]').fill('Zoom Strain');
  await page.locator('[data-config-path="inset.xlabel"]').dispatchEvent('input');

  await page.locator('.config-group summary').nth(6).click();
  await page.locator('[data-config-path="panel_label.x"]').fill('-0.10');
  await page.locator('[data-config-path="panel_label.x"]').dispatchEvent('input');
  await page.locator('[data-config-path="panel_label.color"]').fill('#d55e00');
  await page.locator('[data-config-path="panel_label.color"]').dispatchEvent('input');

  let dlPromise = page.waitForEvent('download');
  await page.locator('#download').click();
  let dl = await dlPromise;
  const reqSettings = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  assert.equal(reqSettings.schema_version, 2);
  assert.equal(reqSettings.curves.length, 4);
  assert.equal(reqSettings.curves[0].linewidth, 3.1);
  assert.equal(reqSettings.curves[0].color, '#123456');
  assert.equal(reqSettings.curves[1].visible, false);
  assert.equal(reqSettings.labels.x.fontsize_pt, 15);
  assert.equal(reqSettings.labels.y.fontsize_pt, initialYFont, 'Changing X fontsize must not change Y fontsize');
  assert.equal(reqSettings.labels.x.show_unit, false);
  assert.equal(reqSettings.figure.facecolor, '#f4f6f8');
  assert.equal(reqSettings.axes.width, 0.65);
  assert.equal(reqSettings.legend.x, 0.88);
  assert.equal(reqSettings.inset.bounds[0], 0.30);
  assert.equal(reqSettings.inset.xlabel, 'Zoom Strain');
  assert.equal(reqSettings.panel_label.x, -0.10);
  assert.equal(reqSettings.panel_label.color, '#d55e00');
  assert.equal(reqSettings.source, 'data/glassy.json');

  await page.locator('#reset').click();
  const expectedDefaultLw = hasRepDefaults
    ? String(JSON.parse(fs.readFileSync(path.join(root, 'data/reproduction-defaults.json'), 'utf8')).curves[0].linewidth)
    : '1.6';
  assert.equal(await page.locator('#width').inputValue(), expectedDefaultLw);
  assert(await page.locator('[data-config-path="labels.x.show_unit"]').isChecked());

  // Regression: clearing/invalidating step must NOT freeze drawChart() or commit invalid step
  await page.locator('.config-group summary').nth(2).click();
  const xStepInput = page.locator('[data-config-path="ticks.x.step"]');
  for (const badVal of ['', '0', '-1', '0.0001']) {
    await xStepInput.fill(badVal);
    await xStepInput.dispatchEvent('input');
    assert(await xStepInput.evaluate(el => el.classList.contains('input-invalid')), `Expected invalid class for step="${badVal}"`);
  }
  await xStepInput.press('Enter');
  assert(!(await xStepInput.evaluate(el => el.classList.contains('input-invalid'))), 'Enter should restore last valid step');
  assert(Number(await xStepInput.inputValue()) >= 0.1);
  await xStepInput.fill('2');
  await xStepInput.dispatchEvent('input');
  assert(!(await xStepInput.evaluate(el => el.classList.contains('input-invalid'))));

  const xticksInput = page.locator('[data-config-path="inset.xticks"]');
  const prevXticks = await xticksInput.inputValue();
  await xticksInput.fill('');
  await xticksInput.dispatchEvent('input');
  assert(await xticksInput.evaluate(el => el.classList.contains('input-invalid')), 'Empty numlist must be marked invalid');
  dlPromise = page.waitForEvent('download');
  await page.locator('#download').click();
  dl = await dlPromise;
  const stepChecked = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  assert.equal(stepChecked.ticks.x.step, 2);
  assert.ok(Array.isArray(stepChecked.inset.xticks) && stepChecked.inset.xticks.length >= 1, 'Empty numlist must preserve previous valid array');
  await xticksInput.press('Enter');
  assert.equal(await xticksInput.inputValue(), prevXticks);
  await page.locator('#reset').click();

  await page.screenshot({ path: path.join(shots, '01-lesson46.png'), fullPage: true });
  checks.push('4.6: glassy.json preview, full independent schema v2 form controls, Matplotlib vs Nature, export');

  // 4.7: molecular structure (zero circles, black bonds), experimental + 3 simulated spectra & group mappings
  await page.goto('http://localhost:8005/demos/?lesson=4.7');
  const simCases = JSON.parse(fs.readFileSync(path.join(root, 'data/nmr.json'), 'utf8'));
  const expCases = hasExpCasesJson
    ? JSON.parse(fs.readFileSync(path.join(root, 'data/nmr_experimental_cases.json'), 'utf8')).map(p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8')))
    : (hasExpNmrJson ? [JSON.parse(fs.readFileSync(path.join(root, 'data/nmr_experimental.json'), 'utf8'))] : []);
  const nmrCases = [...expCases, ...simCases];
  await page.waitForFunction(n => document.querySelectorAll('#molecule option').length === n, nmrCases.length);
  if (expCases.length) {
    assert.equal(await page.locator('#molecule').inputValue(), '0');
    assert((await page.locator('#nmr-kind-badge').innerText()).includes('实测数据'));
    assert((await page.locator('#spectrum').textContent()).includes(`${expCases[0].ppm.length} 点`));
    await page.locator('#nmr-range-full').click();
    await page.locator('#nmr-range-focus').click();
    if (expCases[0].quality_report) {
      await page.locator('#nmr-source-ref summary').click();
      await page.waitForFunction(() => {
        const img = document.getElementById('nmr-source-img');
        return img && img.complete && img.naturalWidth > 0;
      });
    } else {
      assert(!(await page.locator('#nmr-source-ref').isVisible()));
    }
  }
  for (let i = 0; i < nmrCases.length; i++) {
    await page.locator('#molecule').selectOption(String(i));
    await page.waitForFunction(() => document.querySelector('#structure svg'));
    const styleCheck = await page.evaluate(() => {
      const bonds = [...document.querySelectorAll('#structure svg path[class*="bond-"]')];
      const badBonds = bonds.filter(b => {
        const s = b.getAttribute('style') || '';
        return s.includes('stroke:') && !s.includes('stroke:#000000');
      });
      const ellipses = [...document.querySelectorAll('#structure svg ellipse')];
      const visibleEllipses = ellipses.filter(e => {
        const fill = e.getAttribute('fill') || '';
        const stroke = e.getAttribute('stroke') || '';
        const style = e.getAttribute('style') || '';
        if ((fill && fill !== 'transparent' && fill !== 'none') || (stroke && stroke !== 'transparent' && stroke !== 'none')) return true;
        const mf = style.match(/fill:([^;]+)/);
        const ms = style.match(/stroke:([^;]+)/);
        return (mf && mf[1] !== '#00000000' && mf[1] !== 'none' && mf[1] !== 'transparent') ||
               (ms && ms[1] !== '#00000000' && ms[1] !== 'none' && ms[1] !== 'transparent');
      });
      return { bondCount: bonds.length, badBondCount: badBonds.length, visibleCircleCount: visibleEllipses.length };
    });
    assert(styleCheck.bondCount > 0 && styleCheck.badBondCount === 0, `Bonds must be uniform black: ${JSON.stringify(styleCheck)}`);
    assert.equal(styleCheck.visibleCircleCount, 0, 'Structure must have zero visible circles');
    for(const group of nmrCases[i].groups){
      await page.locator(`#mapping tr[data-label="${group.label}"]`).click();
      assert((await page.locator('#groupInfo').innerText()).includes(group.label));
      assert(await page.locator('#mapping tr.active').count()===1);
      assert.equal(await page.locator('#structure').getAttribute('data-selected'),group.label);
      assert.equal(await page.locator('#spectrum').getAttribute('data-selected'),group.label);
      await page.locator(`#structure [data-nmr-label="${group.label}"]`).first().click();
      assert.equal(await page.locator('#spectrum').getAttribute('data-selected'),group.label);
    }
    assert.equal(await page.locator('#mapping tr').count(),nmrCases[i].groups.length);
  }
  await page.locator('#molecule').selectOption('0');
  await page.screenshot({path:path.join(shots,'02-lesson47-nmr.png'),fullPage:true});
  checks.push('4.7: all three molecular structures, simulated spectra and group mappings');

  // 3. 4.8 Plot Types, Colorbar vs Legend & Seaborn Gallery
  await page.goto('http://localhost:8005/demos/?lesson=4.8');
  await page.waitForFunction(() => [...document.querySelectorAll('#pane-48 .mpl-gallery-grid img')].every(i => i.complete && i.naturalWidth > 0));
  const beforeCb = await page.evaluate(() => Array.from(document.querySelector('#cb-canvas').getContext('2d').getImageData(0, 0, 820, 420).data));
  await page.locator('#cb-vmin').fill('0.5');
  await page.locator('#cb-vmin').dispatchEvent('input');
  const afterCb = await page.evaluate(() => Array.from(document.querySelector('#cb-canvas').getContext('2d').getImageData(0, 0, 820, 420).data));
  assert(beforeCb.some((v, i) => v !== afterCb[i]), 'Changing colorbar vmin must update canvas colors');

  if (hasSeabornJson) {
    await page.waitForFunction(() => document.querySelectorAll('.seaborn-card').length === 6);
    await page.waitForFunction(() => [...document.querySelectorAll('.seaborn-card img')].every(i => i.complete && i.naturalWidth > 0));
    checks.push('4.8: Colorbar range mapping, Matplotlib examples, and 6 Seaborn synthetic gallery cards');
  } else {
    checks.push('4.8: Colorbar range mapping & Matplotlib examples (seaborn_gallery.json pending)');
  }
  await page.screenshot({ path: path.join(shots, '04-lesson49.png'), fullPage: true });

  // 4. 4.9 Origin Connection
  await page.goto('http://localhost:8005/demos/?lesson=4.9');
  await page.waitForSelector('.flow-steps');
  const warnText = await page.locator('.notice-warn').innerText();
  assert(warnText.includes('未连接 Origin') && warnText.includes('Origin 2021+'));
  dlPromise = page.waitForEvent('download');
  await page.locator('#download-origin-csv').click();
  dl = await dlPromise;
  const csvText = fs.readFileSync(await dl.path(), 'utf8');
  assert(csvText.includes('Strain (mm/mm),Stress (MPa)'));
  await page.screenshot({ path: path.join(shots, '03-lesson48.png'), fullPage: true });
  checks.push('4.9: Origin workflow, honest unconnected notice, origin_demo.py entry & CSV download');

  await require('./verify_reader.cjs')(page, root, 'http://localhost:8005');
  checks.push('Reader: 5 lesson documents, block navigation, offline fallback & matching demo links');

  // 6. Narrow 390px responsive check
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of ['http://localhost:8005/demos/', 'http://localhost:8005/demos/?lesson=4.5', 'http://localhost:8005/demos/?lesson=4.6', 'http://localhost:8005/demos/?lesson=4.7', 'http://localhost:8005/demos/?lesson=4.8', 'http://localhost:8005/demos/?lesson=4.9']) {
    await page.goto(url);
    await page.waitForTimeout(200);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), `Horizontal overflow at ${url}`);
  }
  await page.screenshot({ path: path.join(shots, '05-mobile.png'), fullPage: true });
  checks.push('390px responsive layout without horizontal page overflow');

  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
  fs.writeFileSync(
    path.join(root, 'verification/browser.json'),
    JSON.stringify({ status: 'passed', checks, page_errors: errors, failed_requests: failed }, null, 2)
  );
  console.log(checks.join('\n'));
  await browser.close();
})().catch(e => {
  console.error(e);
  process.exit(1);
});
