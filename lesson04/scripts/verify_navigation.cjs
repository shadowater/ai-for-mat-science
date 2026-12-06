/* Start serve.py on 8014/8015. Optional LESSON04_STANDALONE_PORTS=8024,8025 tests ordinary HTTP servers. */
const {chromium}=require(process.env.LESSON04_PLAYWRIGHT||'../particles/slidev/node_modules/playwright-chromium');
const assert=require('assert'),fs=require('fs'),path=require('path');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.LESSON04_BROWSER?{executablePath:process.env.LESSON04_BROWSER}:{})});
 try{
  const page=await browser.newPage();
  for(const [unit,port,otherPort]of [['particles',8014,8015],['plotting',8015,8014]]){
   const base=`http://localhost:${port}`;
   await page.goto(base+'/reader/?doc=outline');await page.waitForSelector('#content h1');
   const sibling=page.getByRole('link',{name:unit==='particles'?'科研绘图':'颗粒识别',exact:true});
   assert.equal(await sibling.getAttribute('href'),`http://localhost:${otherPort}/reader/?doc=home`);
   const popupPromise=page.waitForEvent('popup');await sibling.click();const popup=await popupPromise;
   await popup.waitForSelector('#content h1');assert((await popup.locator('#content h1').innerText()).includes(unit==='particles'?'第四课 B':'第四课 A'));await popup.close();
   const third=page.getByRole('link',{name:'参考第三课组织方式',exact:true});
   const url=await third.getAttribute('href');assert.equal(url,base+'/course/lesson03/README.md');
   const response=await page.request.get(url);assert.equal(response.status(),200);
   assert.equal(await response.text(),fs.readFileSync(path.resolve(__dirname,'../../lesson03/README.md'),'utf8'));
   const allLinks=new Set();
   for(let i=0;i<await page.locator('#toc button').count();i++){
    await page.locator('#toc button').nth(i).evaluate(el=>el.click());
    for(const href of await page.locator('#content a').evaluateAll(as=>as.filter(a=>!a.onclick).map(a=>a.href)))if(href.startsWith('http://localhost:'))allLinks.add(href);
   }
   for(const href of allLinks){const result=await page.request.get(href);assert(result.status()<400,`${result.status()}: ${href}`);}
  }
  for(const port of (process.env.LESSON04_STANDALONE_PORTS||'').split(',').filter(Boolean)){
   await page.goto(`http://localhost:${port}/reader/?doc=outline`);await page.waitForSelector('#content h1');
   const link=page.getByRole('link',{name:'参考第三课组织方式（在线仓库）',exact:true});
   assert((await link.getAttribute('href')).endsWith('/blob/main/lesson03/README.md'));
  }
  console.log('Passed: custom-port sibling navigation, local cross-course files, all local links'+(process.env.LESSON04_STANDALONE_PORTS?', standalone online fallback':''));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
