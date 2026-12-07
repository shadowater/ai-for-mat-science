/* Install maintenance dependencies in lesson04/scripts; start the lesson HTTP service. */
const { chromium } = require(process.env.LESSON04_PLAYWRIGHT || '../../scripts/node_modules/playwright');
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.LESSON04_BROWSER ? { executablePath: process.env.LESSON04_BROWSER } : {}),
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const failed = [];
  page.on('response', r => { if (r.status() >= 400 && r.status() !== 403) failed.push(r.url()); });

  const shots = path.join(root, 'verification/screenshots');
  fs.mkdirSync(shots, { recursive: true });
  const checks = [];

  // 0. Default entry: 4-lesson navigation landing, no synthetic exercise panel
  await page.goto('http://localhost:8004/demos/');
  await page.waitForSelector('#lesson-home');
  assert(await page.locator('#lesson-home').isVisible());
  assert(!(await page.locator('#lesson-workspace').isVisible()));
  assert.equal(await page.locator('.lesson-card').count(), 4);
  assert.equal(await page.locator('#exercise-panel').count(), 0);
  checks.push('Default /demos/ entry shows 4-lesson navigation cards without exercise panel');

  // 1. Lesson 4.1: Bitmap, zoom/grid, brightness readout + manual pixel painting
  await page.goto('http://localhost:8004/demos/?lesson=4.1');
  await page.waitForFunction(() => document.querySelector('#pixel-readout').textContent.includes('灰度'));
  assert.equal(await page.locator('#case').inputValue(), 'sem09');
  const caseIds = await page.locator('#case option').evaluateAll(opts => opts.map(o => o.value));
  assert.deepEqual(caseIds, ['sem09', 'sem10', 'tsem11']);
  assert(!(await page.locator('#mode').isVisible()));
  assert(await page.locator('#tool-paint').isVisible(), '4.1 should expose pixel painting tools');
  assert(!(await page.locator('.detect-pane').isVisible()));
  assert(!(await page.locator('.table-pane').isVisible()));
  assert(!(await page.locator('.filter-pane').isVisible()));
  assert(!(await page.locator('.instance-pane').isVisible()));

  const imageBox = await page.locator('#image').boundingBox();
  await page.mouse.click(
    imageBox.x + imageBox.width * 500.5 / 1024,
    imageBox.y + imageBox.height * 350.5 / 712
  );
  const readout41 = await page.locator('#pixel-readout').innerText();
  assert(!readout41.includes('实例编号'), '4.1 should not expose instance IDs');
  const point = readout41.match(/x=(\d+), y=(\d+)/).slice(1).map(Number);
  assert(Math.abs(point[0] - 500) <= 1 && Math.abs(point[1] - 350) <= 1);

  await page.mouse.move(imageBox.x + imageBox.width * 0.5, imageBox.y + imageBox.height * 0.5);
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, -120);
  assert(parseFloat(await page.locator('#zoom-level').innerText()) >= 10);
  await page.locator('#image').focus();
  await page.keyboard.press('ArrowRight');
  const movedPoint = (await page.locator('#pixel-readout').innerText()).match(/x=(\d+), y=(\d+)/).slice(1).map(Number);
  assert.equal(movedPoint[0], point[0] + 1);

  // Paint in 4.1, verify manual mark readout + erase/undo/clear
  await page.locator('#tool-paint').click();
  await page.locator('.swatch[data-label="1"]').click();
  const box41 = await page.locator('#image').boundingBox();
  await page.mouse.move(box41.x + box41.width * 0.4, box41.y + box41.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box41.x + box41.width * 0.55, box41.y + box41.height * 0.4, { steps: 5 });
  await page.mouse.up();
  const paintReadout41 = await page.locator('#pixel-readout').innerText();
  assert(paintReadout41.includes('手动标记：标签 1') && !paintReadout41.includes('实例编号'));
  await page.screenshot({ path: path.join(shots, '00-lesson41.png'), fullPage: true });
  await page.locator('#clear-paint').click();
  assert(await page.locator('#clear-paint').isDisabled());
  checks.push('4.1: real SEM09 bitmap, wheel zoom >= 10x, pixel grid, keyboard move, brightness readout + manual pixel painting');

  // 2. Lesson 4.2: Detection vs Segmentation side-by-side + manual painting
  await page.goto('http://localhost:8004/demos/?lesson=4.2');
  await page.waitForFunction(() => document.querySelector('#compare-readout').textContent.includes('矩形框'));
  assert.equal(await page.locator('#mode').inputValue(), 'labels');
  assert(await page.locator('#detect-image').isVisible());
  assert(await page.locator('#image').isVisible());
  assert(await page.locator('#tool-paint').isVisible());
  assert(await page.locator('.label-guide-pane').isVisible());
  assert(!(await page.locator('.table-pane').isVisible()));
  assert(!(await page.locator('.filter-pane').isVisible()));
  assert(!(await page.locator('.hist-pane').isVisible()));

  const compareText = await page.locator('#compare-readout').innerText();
  assert(compareText.includes('由已保存的分割标签外接框生成示意，未运行独立目标检测模型'));
  assert(compareText.includes('含框内背景'));

  // Click a particle on the detection box side and verify synchronized instance selection
  const sem09Data = JSON.parse(fs.readFileSync(path.join(root, 'data/sem09/case.json'), 'utf8'));
  const p5 = sem09Data.particles.find(p => p.label === 5);
  const dBox = await page.locator('#detect-image').boundingBox();
  await page.mouse.click(
    dBox.x + dBox.width * (p5.centroid_x_px / 1024),
    dBox.y + dBox.height * (p5.centroid_y_px / 712)
  );
  assert((await page.locator('#compare-readout').innerText()).includes('编号 5'));

  for (let i = 0; i < 6; i++) await page.locator('#zoom-in').click();
  await page.locator('#tool-paint').click();
  await page.locator('.swatch[data-label="2"]').click();
  const zBox = await page.locator('#image').boundingBox();
  await page.mouse.move(zBox.x + zBox.width * 0.35, zBox.y + zBox.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(zBox.x + zBox.width * 0.55, zBox.y + zBox.height * 0.4, { steps: 6 });
  await page.mouse.up();
  assert((await page.locator('#pixel-readout').innerText()).includes('手动标记：标签 2'));

  await page.locator('#tool-inspect').click();
  await page.mouse.move(zBox.x + zBox.width * 0.5, zBox.y + zBox.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(zBox.x + zBox.width * 0.65, zBox.y + zBox.height * 0.55, { steps: 4 });
  await page.mouse.up();

  let event = page.waitForEvent('download');
  await page.locator('#export-manual-json').click();
  let download = await event;
  let manualJson = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  assert(manualJson.manual_pixel_labels.pixels.length >= 2);
  assert(manualJson.manual_pixel_labels.pixels.every(p => p.label === 2 && Number.isInteger(p.x) && Number.isInteger(p.y)));
  await page.screenshot({ path: path.join(shots, '01-lesson42.png'), fullPage: true });

  await page.locator('#tool-erase').click();
  await page.mouse.click(zBox.x + zBox.width * 0.6, zBox.y + zBox.height * 0.45);
  await page.locator('#undo-paint').click();
  assert(!(await page.locator('#clear-paint').isDisabled()));
  await page.locator('#clear-paint').click();
  assert(await page.locator('#clear-paint').isDisabled());
  await page.locator('#undo-paint').click();
  assert(!(await page.locator('#clear-paint').isDisabled()));

  // Case isolation across real cases: sem09 -> sem10 -> sem09
  await page.locator('#case').selectOption('sem10');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 69'));
  assert(await page.locator('#clear-paint').isDisabled(), 'SEM10 should be isolated from sem09 manual marks');
  await page.locator('#case').selectOption('sem09');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 214'));
  assert(!(await page.locator('#clear-paint').isDisabled()), 'SEM09 should retain its manual marks');
  checks.push('4.2: side-by-side Detection vs Segmentation with provenance note, sync selection, manual painting & case isolation');

  // 3. Lesson 4.3: Cellpose outputs immediately visible (colored mask + original reference)
  await page.goto('http://localhost:8004/demos/?lesson=4.3');
  await page.waitForFunction(() => document.querySelector('#provenance').textContent.includes('Cellpose'));
  assert.equal(await page.locator('#mode').inputValue(), 'labels', '4.3 must default to labels mode so masks are immediately visible');
  assert(await page.locator('#detect-image').isVisible(), '4.3 should show original input reference side-by-side');
  assert(await page.locator('#image').isVisible());
  assert(await page.locator('.instance-pane').isVisible());
  assert(!(await page.locator('#tool-paint').isVisible()));
  assert(!(await page.locator('.filter-pane').isVisible()));
  assert(!(await page.locator('.table-pane').isVisible()));
  assert(!(await page.locator('.review-fields').isVisible()));

  // Verify actual canvas mask colors on #image against mask label IDs (not raw grayscale)
  const p1 = sem09Data.particles[0];
  const maskPixelCheck = await page.evaluate(([cx, cy, id]) => {
    const cv = document.querySelector('#image');
    const ctx = cv.getContext('2d');
    const fg = Array.from(ctx.getImageData(cx, cy, 1, 1).data);
    const bg = Array.from(ctx.getImageData(2, 2, 1, 1).data);
    const expectedFg = [50 + (id * 71) % 180, 50 + (id * 113) % 180, 50 + (id * 173) % 180, 255];
    return { fg, bg, expectedFg };
  }, [Math.round(p1.centroid_x_px), Math.round(p1.centroid_y_px), p1.label]);
  assert.deepEqual(maskPixelCheck.fg, maskPixelCheck.expectedFg, '4.3 labels canvas must render exact instance mask color');
  assert.deepEqual(maskPixelCheck.bg, [20, 32, 34, 255], '4.3 labels canvas background (0) must match label background');
  await page.screenshot({ path: path.join(shots, '02-lesson43.png'), fullPage: true });

  // Switch to binary mask mode and verify selected instance is white [255,255,255]
  await page.locator('#mode').selectOption('mask');
  const binaryCheck = await page.evaluate(([cx, cy]) => {
    const ctx = document.querySelector('#image').getContext('2d');
    return {
      fg: Array.from(ctx.getImageData(cx, cy, 1, 1).data),
      bg: Array.from(ctx.getImageData(2, 2, 1, 1).data),
    };
  }, [Math.round(p1.centroid_x_px), Math.round(p1.centroid_y_px)]);
  assert.deepEqual(binaryCheck.fg, [255, 255, 255, 255]);
  assert.deepEqual(binaryCheck.bg, [0, 0, 0, 255]);

  await page.locator('#mode').selectOption('overlay');
  await page.locator('#mode').selectOption('labels');
  await page.locator('#case').selectOption('sem10');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 69'));
  await page.locator('#case').selectOption('tsem11');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 88'));
  await page.locator('#case').selectOption('sem09');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 214'));
  checks.push('4.3: immediate Cellpose instance mask + original reference, pixel-verified mask/binary colors, SEM09/SEM10/TSEM11');

  await page.reload();
  assert.equal(await page.evaluate(() => document.body.dataset.lesson), '4.3');
  await page.locator('.lesson-nav a[data-lesson-link="4.2"]').click();
  assert.equal(await page.evaluate(() => document.body.dataset.lesson), '4.2');
  await page.goBack();
  assert.equal(await page.evaluate(() => document.body.dataset.lesson), '4.3');
  checks.push('Route navigation: ?lesson=4.1..4.4 supports reload and browser back/forward');

  // 4. Lesson 4.4: Counting, measurement, filtering, review & export on real images
  await page.goto('http://localhost:8004/demos/?lesson=4.4');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 214'));
  assert(await page.locator('.table-pane').isVisible());
  assert(await page.locator('.filter-pane').isVisible());
  assert(await page.locator('.hist-pane').isVisible());
  assert(!(await page.locator('#tool-paint').isVisible()));

  for (const [id, total, kept] of [['sem09', 214, 211], ['sem10', 69, 67], ['tsem11', 88, 86]]) {
    await page.locator('#case').selectOption(id);
    await page.waitForFunction(n => document.querySelector('#counts').textContent.includes('全部 ' + n), total);
    assert((await page.locator('#counts').innerText()).includes('保留 ' + kept));
    assert.equal(await page.locator('#rows tr').count(), total);
    const caseData = JSON.parse(fs.readFileSync(path.join(root, 'data', id, 'case.json'), 'utf8'));
    const edge = caseData.particles.find(p => p.touches_edge);
    await page.locator('#selected').selectOption(String(edge.label));
    assert((await page.locator('#metrics').innerText()).includes('edge'));
    await page.locator('#edge').uncheck();
    assert((await page.locator('#counts').innerText()).includes('保留 ' + total));
    await page.locator('#edge').check();
    await page.locator('#mode').selectOption('overlay');
    if (id === 'sem09') await page.screenshot({ path: path.join(shots, '03-lesson44-sem09.png'), fullPage: true });
    checks.push(id + ': actual counts, table linkage, edge selection and filtering');
  }

  await page.locator('#case').selectOption('sem09');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 214'));
  await page.locator('#min-area').fill('50');
  await page.locator('#scale').fill('0.5');
  await page.locator('#scale-source').fill('测试标定');
  await page.locator('#flag').selectOption('ok');
  await page.locator('#note').fill('边界清晰');
  await page.locator('#case-note').fill('抽查记录');

  event = page.waitForEvent('download');
  await page.locator('#export-json').click();
  download = await event;
  const record = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  assert.equal(record.settings.scale_um_per_px, 0.5);
  assert.equal(record.case_note, '抽查记录');

  event = page.waitForEvent('download');
  await page.locator('#export-csv').click();
  download = await event;
  assert(fs.readFileSync(await download.path(), 'utf8').includes('area_um2'));

  await page.locator('#scale').fill('0');
  assert((await page.locator('#status').innerText()).includes('正数'));
  await page.locator('#scale').fill('0.5');
  await page.locator('#min-area').fill('1000000');
  assert((await page.locator('#counts').innerText()).includes('保留 0'));

  await page.locator('#case').selectOption('sem10');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 69'));
  await page.locator('#case').selectOption('sem09');
  await page.waitForFunction(() => document.querySelector('#counts').textContent.includes('全部 214'));
  assert.equal(await page.locator('#note').inputValue(), '边界清晰');
  await page.locator('#reset').click();
  assert.equal(await page.locator('#note').inputValue(), '');
  assert.equal(await page.locator('#scale').inputValue(), '');
  checks.push('4.4: scale, validation, min-area, empty selection, CSV/JSON export, session retention and reset');

  // 5. Reader verification + per-chapter demo links
  await require('./verify_reader.cjs')(page, root, 'http://localhost:8004');
  for (const [docKey, expectedLesson] of [['lecture', '4.1'], ['4.2', '4.2'], ['4.3', '4.3'], ['4.4', '4.4']]) {
    await page.goto(`http://localhost:8004/reader/?doc=${docKey}`);
    await page.waitForSelector('#demos a');
    const href = await page.locator('#demos a').first().getAttribute('href');
    assert(href.includes(`lesson=${expectedLesson}`), `Expected ${docKey} demo link to include lesson=${expectedLesson}, got ${href}`);
  }
  checks.push('Reader: 4 lesson documents, per-chapter demo links (?lesson=4.1..4.4), offline bundle & navigation');

  // 6. Narrow 390px responsive check
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of ['http://localhost:8004/demos/', 'http://localhost:8004/demos/?lesson=4.2', 'http://localhost:8004/demos/?lesson=4.3', 'http://localhost:8004/demos/?lesson=4.4']) {
    await page.goto(url);
    await page.waitForTimeout(250);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), `Horizontal overflow at ${url}`);
  }
  await page.screenshot({ path: path.join(shots, '05-mobile.png'), fullPage: true });
  checks.push('390px responsive layout without horizontal page overflow');

  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
  fs.writeFileSync(
    path.join(root, 'verification/browser.json'),
    JSON.stringify({ status: 'passed', checks, console_errors: errors, failed_requests: failed }, null, 2)
  );
  console.log(checks.join('\n'));
  await browser.close();
})().catch(e => {
  console.error(e);
  process.exit(1);
});
