const {chromium}=require('../slidev/node_modules/playwright-chromium');
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],failed=[],checks=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
 for(let i=1;i<=22;i++){
  await page.goto('http://localhost:8004/slidev/dist/#/'+i);
  await page.waitForTimeout(200);
  await page.locator('.slidev-layout:visible').first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const problems=await page.evaluate(()=>{
   const layouts=[...document.querySelectorAll('.slidev-layout')].filter(el=>{const r=el.getBoundingClientRect();return r.width&&r.height&&r.left>=-1&&r.right<=innerWidth+1&&getComputedStyle(el).visibility!=='hidden';});
   const result=[];
   for(const el of layouts){const b=el.getBoundingClientRect();for(const child of el.querySelectorAll('h1,h2,p,li,table,img,pre,.hero,.quote')){const r=child.getBoundingClientRect();if(r.bottom>b.bottom+2||r.right>b.right+2||r.left<b.left-2)result.push({text:child.textContent.slice(0,50),x:r.x,y:r.y,bottom:r.bottom});}for(const img of el.querySelectorAll('img'))if(!img.complete||!img.naturalWidth)result.push({image:img.src});}
   return result;
  });
  checks.push({slide:i,problems});
  await page.screenshot({path:path.join(root,'verification/screenshots',`slide-${String(i).padStart(2,'0')}.png`)});
 }
 await page.reload();await page.locator('.slidev-layout:visible').first().waitFor();
 assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);assert(checks.every(c=>!c.problems.length),JSON.stringify(checks.filter(c=>c.problems.length)));
 fs.writeFileSync(path.join(root,'verification/slides.json'),JSON.stringify({status:'passed',pages:22,checks,console_errors:errors,failed_requests:failed,deep_link_reload:true},null,2));
 const contact=await browser.newPage({viewport:{width:1600,height:1550}});
 await contact.setContent('<style>body{margin:0;background:#ddd;display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0}img{width:100%}figcaption{font:18px Arial}</style>'+Array.from({length:22},(_,i)=>`<figure><figcaption>${i+1}</figcaption><img src="http://localhost:8004/verification/screenshots/slide-${String(i+1).padStart(2,'0')}.png"></figure>`).join(''));
 await contact.waitForFunction(()=>[...document.images].every(i=>i.complete));await contact.screenshot({path:path.join(root,'verification/screenshots/slides-contact.png'),fullPage:true});
 console.log('22 slides: rendered, images loaded, no out-of-slide content, hash deep-link reload passed');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
