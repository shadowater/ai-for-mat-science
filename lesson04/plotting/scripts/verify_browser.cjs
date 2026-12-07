const {chromium}=require(process.env.LESSON04_PLAYWRIGHT||'../../scripts/node_modules/playwright');
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.LESSON04_BROWSER?{executablePath:process.env.LESSON04_BROWSER}:{})});const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400 && r.status()!==403)failed.push(r.url());});
 await page.goto('http://localhost:8005/demos/');await page.waitForFunction(()=>document.querySelectorAll('#mapping tr').length===3);
 await page.locator('#width').fill('4');await page.locator('#width').dispatchEvent('input');assert.equal(await page.locator('#widthValue').textContent(),'4');
 await page.locator('#parts button').filter({hasText:'Figure'}).click();assert((await page.locator('#explain').textContent()).includes('subplots'));
 await page.locator('#palette').selectOption('gray');await page.locator('#legend').uncheck();await page.locator('#units').uncheck();
 const download=page.waitForEvent('download');await page.locator('#download').click();const file=await download;const temp=await file.path();const settings=JSON.parse(fs.readFileSync(temp));assert.equal(settings.linewidth,4);assert.equal(settings.units,false);
 await page.locator('#reset').click();assert.equal(await page.locator('#width').inputValue(),'2');assert(await page.locator('#units').isChecked());
 for(let i=0;i<7;i++){await page.locator('#gallery').selectOption(String(i));await page.waitForFunction(()=>['result','reference'].every(id=>{const a=document.getElementById(id);return a.complete&&a.naturalWidth;}));}
 for(let i=0;i<3;i++){
  await page.locator('#molecule').selectOption(String(i));
  await page.waitForFunction(()=>document.querySelector('#structure').dataset.selected==='a');
  const labels=await page.locator('#mapping tr').evaluateAll(rows=>rows.map(r=>r.dataset.label));
  for(const label of labels){
   await page.locator(`#spectrum text[data-nmr-label="${label}"]`).click();
   assert.equal(await page.locator('#structure').getAttribute('data-selected'),label);
   assert.equal(await page.locator('#mapping tr.active').getAttribute('data-label'),label);
   await page.locator(`#structure ellipse[data-nmr-label="${label}"]`).first().click();
   assert.equal(await page.locator('#spectrum').getAttribute('data-selected'),label);
  }
 }
 await page.locator('#molecule').selectOption('0');await page.locator('#gallery').selectOption('0');await page.screenshot({path:path.join(root,'verification/screenshots/workbench.png'),fullPage:true});
 await require('./verify_reader.cjs')(page,root,'http://localhost:8005');
 await page.setViewportSize({width:390,height:844});await page.goto('http://localhost:8005/demos/');await page.waitForFunction(()=>document.querySelectorAll('#mapping tr').length===3);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(root,'verification/screenshots/mobile.png'),fullPage:true});
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);fs.writeFileSync(path.join(root,'verification/browser.json'),JSON.stringify({status:'passed',gallery_cases:7,nmr_cases:3,reader_documents:9,chapter_focus:true,markdown_fallback:true,nmr_linkage:true,settings_download:true,mobile_width:390,page_errors:errors,failed_requests:failed},null,2));await browser.close();console.log('Browser checks passed');
})().catch(e=>{console.error(e);process.exit(1)});
