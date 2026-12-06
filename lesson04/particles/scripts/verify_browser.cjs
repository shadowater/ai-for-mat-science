/* Run after npm ci in slidev, with the lesson server at localhost:8004. */
const {chromium}=require('../slidev/node_modules/playwright-chromium');
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1080},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const failed=[];page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
 const shots=path.join(root,'verification/screenshots');fs.mkdirSync(shots,{recursive:true});
 const checks=[];
 await page.goto('http://localhost:8004/demos/');
 await page.waitForFunction(()=>document.querySelector('#counts').textContent.includes('全部 4'));
 assert((await page.locator('#metrics').innerText()).includes('12'));
 await page.locator('#min-area').fill('5');await page.locator('#scale').fill('0.5');
 await page.locator('#scale-source').fill('合成矩阵教学设定');
 assert((await page.locator('#counts').innerText()).includes('保留 2'));
 assert((await page.locator('#metrics').innerText()).includes('3.00'));
 await page.locator('#flag').selectOption('ok');await page.locator('#note').fill('已手算 3×4 像素');
 let event=page.waitForEvent('download');await page.locator('#export-json').click();let download=await event;
 let record=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
 assert.equal(record.settings.scale_um_per_px,.5);assert.equal(record.particles.filter(p=>p.kept).length,2);
 assert.equal(record.particles.find(p=>p.label===2).note,'已手算 3×4 像素');
 event=page.waitForEvent('download');await page.locator('#export-csv').click();download=await event;
 assert(fs.readFileSync(await download.path(),'utf8').includes('area_um2'));
 await page.locator('#scale').fill('0');assert((await page.locator('#status').innerText()).includes('正数'));
 await page.locator('#scale').fill('.5');await page.locator('#min-area').fill('1000000');
 assert((await page.locator('#counts').innerText()).includes('保留 0'));await page.locator('#min-area').fill('5');
 await page.screenshot({path:path.join(shots,'01-toy.png'),fullPage:true});
 checks.push('Toy: selection, scale, validation, filtering, empty selection, CSV and JSON export, notes');
 await page.locator('#case').selectOption('errors');await page.waitForFunction(()=>document.querySelector('#provenance').textContent.includes('人为设置'));
 const box=await page.locator('#image').boundingBox();await page.mouse.click(box.x+box.width*80/220,box.y+box.height*112/160);
 assert((await page.locator('#metrics').innerText()).includes('背景'));
 await page.locator('#case-note').fill('下方圆漏检');
 await page.locator('#selected').selectOption('1');await page.locator('#flag').selectOption('merged');
 await page.locator('#mode').selectOption('mask');await page.locator('#mode').selectOption('labels');
 await page.screenshot({path:path.join(shots,'02-errors.png'),fullPage:true});
 checks.push('Error fixture: background/missed-target click, review flags, binary and label modes');
 for(const [id,total,kept]of [['sem09',214,211],['sem10',69,67],['tsem11',88,86]]){
  await page.locator('#case').selectOption(id);await page.waitForFunction(n=>document.querySelector('#counts').textContent.includes('全部 '+n),total);
  assert((await page.locator('#counts').innerText()).includes('保留 '+kept));
  assert.equal(await page.locator('#rows tr').count(),total);
  const data=JSON.parse(fs.readFileSync(path.join(root,'data',id,'case.json'),'utf8'));
  const edge=data.particles.find(p=>p.touches_edge);
  await page.locator('#selected').selectOption(String(edge.label));
  assert((await page.locator('#metrics').innerText()).includes('edge'));
  await page.locator('#edge').uncheck();assert((await page.locator('#counts').innerText()).includes('保留 '+total));
  await page.locator('#edge').check();await page.locator('#mode').selectOption('overlay');
  if(id==='sem09')await page.screenshot({path:path.join(shots,'03-sem09.png'),fullPage:true});
  checks.push(id+': actual counts, table linkage, edge selection and filtering');
 }
 await page.locator('#case').selectOption('toy');await page.waitForFunction(()=>document.querySelector('#counts').textContent.includes('全部 4'));
 assert.equal(await page.locator('#note').inputValue(),'已手算 3×4 像素');
 await page.locator('#reset').click();assert.equal(await page.locator('#note').inputValue(),'');assert.equal(await page.locator('#scale').inputValue(),'');
 checks.push('Session retains notes across cases; reset clears case state');
 for(const doc of ['home','lecture','exercise','prompts','setup','teacher','sources']){
  await page.goto('http://localhost:8004/reader/?doc='+doc);await page.waitForSelector('#content h1');
  assert.equal(await page.locator('#status').innerText(),'');
  if(doc==='lecture'){assert(await page.locator('details').count()>0);await page.locator('summary').first().click();await page.screenshot({path:path.join(shots,'04-reader.png'),fullPage:true});}
 }
 checks.push('All seven reader documents render, local links and folded answers available');
 await page.setViewportSize({width:390,height:844});await page.goto('http://localhost:8004/demos/');await page.waitForSelector('#rows tr');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));
 await page.screenshot({path:path.join(shots,'05-mobile.png'),fullPage:true});
 checks.push('390px responsive layout without horizontal page overflow');
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 fs.writeFileSync(path.join(root,'verification/browser.json'),JSON.stringify({status:'passed',checks,console_errors:errors,failed_requests:failed},null,2));
 console.log(checks.join('\n'));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
