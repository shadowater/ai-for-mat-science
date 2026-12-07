const assert=require('assert'),fs=require('fs'),path=require('path');
const {pathToFileURL}=require('url');
module.exports=async function verifyReader(page,root,base){
 const docs=JSON.parse(fs.readFileSync(path.join(root,'reader/docs.json'),'utf8'));
 for(const [key,[,file]] of Object.entries(docs)){
  await page.goto(base+'/reader/?doc='+key);await page.waitForSelector('#content h1');
  const heading=fs.readFileSync(path.resolve(root,file),'utf8').match(/^# (.+)$/m)[1];
  assert.equal(await page.locator('#content h1').innerText(),heading,`Wrong document: ${key}`);
  assert.equal(await page.locator('#status').innerText(),'');
  assert.equal(await page.locator('#content h2').count(),0);
 }
 // Traverse every section: rendered images must resolve before checking navigation.
 const buttons=page.locator('#toc button');
 for(let i=0;i<await buttons.count();i++){
  await buttons.nth(i).evaluate(el=>el.click());
  await page.waitForFunction(()=>[...document.querySelectorAll('#content img')].every(img=>img.complete&&img.naturalWidth>0));
  assert(await page.locator('#content h2').count()<=1);
 }
 await page.goto(base+'/reader/?doc=lecture');await page.waitForSelector('#content h1');
 await page.locator('#next').click();assert.equal(await page.locator('#content h2').count(),1);
 const section=await page.locator('#content h2').innerText(),deep=page.url();
 await page.locator('#larger').click();const size=await page.locator('#content').evaluate(el=>getComputedStyle(el).fontSize);
 await page.reload();await page.waitForSelector('#content h2');assert.equal(await page.locator('#content h2').innerText(),section);assert.equal(await page.locator('#content').evaluate(el=>getComputedStyle(el).fontSize),size);
 await page.goto(base+'/reader/');await page.waitForSelector('#content h2');assert.equal(await page.locator('#content h2').innerText(),section);
 await page.keyboard.press('ArrowRight');assert.notEqual(page.url(),deep);await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#content h2').innerText(),section);
 await page.locator('#toggle').click();assert(await page.locator('body').evaluate(el=>el.classList.contains('focus')));await page.locator('#toggle').click();
 // A denied Markdown request must use the exact bundled source, not silently show another doc.
 await page.route('**/*.md',route=>route.fulfill({status:403,body:'denied'}));
 await page.goto(base+'/reader/?doc=lecture');await page.waitForSelector('#content h1');assert(await page.locator('#loadNotice').isVisible());await page.unroute('**/*.md');
 if(docs.references){await page.goto(base+'/reader/?doc=references');await page.waitForSelector('#content h1');assert((await page.locator('#content h1').innerText()).includes('图'));
 assert((await page.locator('header').innerText()).includes('第四课 B'));
 }else{await page.goto(base+'/reader/?doc=home');await page.waitForSelector('#content h1');await page.getByRole('link',{name:'返回第四课首页',exact:true}).click();assert.equal(await page.locator('#content h1').innerText(),fs.readFileSync(path.resolve(root,'../README.md'),'utf8').match(/^# (.+)$/m)[1]);}
 await page.goto(base+'/reader/?doc=lecture#'+encodeURIComponent('练习与结果核对'));
 await page.waitForSelector('#content h2');assert.equal(await page.locator('#content h2').innerText(),'练习与结果核对');
 assert.equal(await page.getByRole('link',{name:/播放课件/}).count(),0);
 assert(!('prompts' in docs)&&!('exercise' in docs));
 await page.goto(pathToFileURL(path.join(root,'reader/index.html')).href+'?doc=lecture');
 await page.waitForSelector('#content h1');assert(await page.locator('#loadNotice').isVisible());
 await page.locator('#next').click();assert.equal(await page.locator('#content h2').count(),1);
};
