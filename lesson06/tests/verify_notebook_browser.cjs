/* Start JupyterLab with the lesson06-md kernel, then run this optional check.
 * Executes the notebook, verifies the live NGLView canvas and moves to frame 100.
 * Uses the same Playwright/browser environment variables as verify_browser.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.LESSON06_PLAYWRIGHT || 'playwright');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.LESSON06_BROWSER || undefined,
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.LESSON06_JUPYTER_URL || 'http://127.0.0.1:8007/lab/tree/6.9_lj_demixing.ipynb');
    await page.waitForSelector('.jp-Notebook', { timeout: 60000 });
    await page.getByRole('menuitem', { name: 'Run', exact: true }).click();
    await page.locator('.lm-Menu-itemLabel').filter({ hasText: /^Run All Cells$/ }).click();
    // Wait for Python execution before scrolling to the virtualized widget cell.
    await page.waitForTimeout(15000);
    await page.getByText('view = nv.show_mdtraj(trajectory)', { exact: false }).first().scrollIntoViewIfNeeded();
    await page.mouse.move(1100, 700);
    await page.mouse.wheel(0, 450);
    const canvas = page.locator('.jp-Notebook canvas');
    await canvas.waitFor({ timeout: 30000 });
    await page.waitForTimeout(6000);
    await canvas.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    assert.equal(await canvas.count(), 1);
    await page.mouse.wheel(0, 180);
    const slider = page.getByRole('slider').last();
    await slider.scrollIntoViewIfNeeded();
    assert.equal(Number(await slider.getAttribute('aria-valuemax')), 100);
    const before = await canvas.screenshot();
    await slider.focus();
    await slider.press('End');
    await page.waitForTimeout(1000);
    assert.equal(Number(await slider.getAttribute('aria-valuenow')), 100);
    const after = await canvas.screenshot();
    assert(!before.equals(after), 'Changing frames must change the particle image');
    assert.equal(await page.getByText('Click to show javascript error.', { exact: false }).count(), 0);
    assert.deepEqual(errors, []);
    const output = path.resolve(__dirname, '../verification');
    await canvas.screenshot({ path: path.join(output, 'nglview_frame100.png') });
    fs.writeFileSync(path.join(output, 'notebook_browser.json'), JSON.stringify({
      status: 'passed', runner: 'tests/verify_notebook_browser.cjs',
      live_jupyter_widget: true, canvas_count: 1, frame_control_max: 100,
      selected_frame: 100, particle_image_changed: true, page_errors: errors,
      screenshot: 'nglview_frame100.png',
    }, null, 2) + '\n');
    console.log('Live NGLView: canvas rendered; frame 0 → 100 changed the particle image; no widget/page errors.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
