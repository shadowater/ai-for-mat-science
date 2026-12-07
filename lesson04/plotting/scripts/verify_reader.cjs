const assert = require('assert'), fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');

module.exports = async function verifyReader(page, root, base) {
  const docs = JSON.parse(fs.readFileSync(path.join(root, 'reader/docs.json'), 'utf8'));
  for (const [key, [, file]] of Object.entries(docs)) {
    await page.goto(base + '/reader/?doc=' + key);
    await page.waitForSelector('#content h1');
    const heading = fs.readFileSync(path.resolve(root, file), 'utf8').match(/^# (.+)$/m)[1];
    assert.equal(await page.locator('#content h1').innerText(), heading, `Wrong document: ${key}`);
    assert.equal(await page.locator('#status').innerText(), '');
    assert.equal(await page.locator('#content h2').count(), 0);
  }

  const buttons = page.locator('#toc button');
  for (let i = 0; i < await buttons.count(); i++) {
    await buttons.nth(i).evaluate(el => el.click());
    await page.waitForFunction(() => [...document.querySelectorAll('#content img')].every(img => img.complete && img.naturalWidth > 0));
    assert(await page.locator('#content h2').count() <= 1);
  }

  await page.goto(base + '/reader/?doc=lecture');
  await page.waitForSelector('#content h1');
  const first = await page.locator('#content').innerText();
  await page.locator('#next').click();
  assert.equal(await page.locator('#content h1').count(), 0);
  const section = await page.locator('#content').innerText(), deep = page.url();
  assert.notEqual(section, first);

  await page.locator('#larger').click();
  const size = await page.locator('#content').evaluate(el => getComputedStyle(el).fontSize);
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#content').children.length > 0);
  assert.equal(await page.locator('#content').innerText(), section);
  assert.equal(await page.locator('#content').evaluate(el => getComputedStyle(el).fontSize), size);

  await page.goto(base + '/reader/');
  await page.waitForFunction(() => document.querySelector('#content').children.length > 0);
  assert.equal(await page.locator('#content').innerText(), section);

  await page.keyboard.press('ArrowRight');
  assert.notEqual(page.url(), deep);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#content').innerText(), section);

  await page.locator('#toggle').click();
  assert(await page.locator('body').evaluate(el => el.classList.contains('focus')));
  await page.locator('#toggle').click();

  await page.route('**/*.md', route => route.fulfill({ status: 403, body: 'denied' }));
  await page.goto(base + '/reader/?doc=lecture');
  await page.waitForSelector('#content h1');
  assert(await page.locator('#loadNotice').isVisible());
  await page.unroute('**/*.md');

  assert.deepEqual(Object.keys(docs), ['lecture', '4.6', '4.7', '4.8', '4.9']);
  assert.equal(await page.locator('#toc > details').count(), 5);
  for (const group of await page.locator('#toc > details').all()) {
    assert(await group.locator('button').count() > 1);
  }

  for (const [docKey, expectedLesson] of [['lecture', '4.5'], ['4.6', '4.6'], ['4.7', '4.7'], ['4.8', '4.8'], ['4.9','4.9']]) {
    await page.goto(`${base}/reader/?doc=${docKey}`);
    await page.waitForSelector('#demos a');
    const href = await page.locator('#demos a').first().getAttribute('href');
    assert(href.includes(`lesson=${expectedLesson}`), `Expected ${docKey} demo link to include lesson=${expectedLesson}, got ${href}`);
  }

  await page.goto(pathToFileURL(path.join(root, 'reader/index.html')).href + '?doc=lecture');
  await page.waitForSelector('#content h1');
  assert(await page.locator('#loadNotice').isVisible());
  await page.locator('#next').click();
  assert.equal(await page.locator('#chapter').innerText(), docs.lecture[0]);
};
