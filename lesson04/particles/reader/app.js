/* Local lecture files remain the source of truth; only the view is split into sections. */
const unitTitle="第四课 A · 颗粒识别与测量", storagePrefix='lesson04-particles';
const docs=window.READER_CONTENT.config, files=Object.values(docs).map(v=>v[1]);
const $=id=>document.getElementById(id), chapters=[],sections=[];
let current=-1,version=0,font=21;
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const root=new URL('../',document.currentScript.src);
function clean(fragment){fragment.querySelectorAll('script,iframe,object,embed,style,link,base,meta').forEach(n=>n.remove());fragment.querySelectorAll('*').forEach(n=>{for(const a of [...n.attributes])if(a.name.startsWith('on')||a.name==='style'||(['href','src'].includes(a.name)&&/^\s*(javascript|data|vbscript):/i.test(a.value)))n.removeAttribute(a.name)});return fragment}
// 按 Markdown 内容块分页；列表、表格、代码和折叠答案保持完整。
function parseChapter(file,markdown){
 const template=document.createElement('template');template.innerHTML=Lute.New().Md2HTML(markdown);
 const box=template.content;clean(box);
 box.querySelectorAll('img[src]').forEach(img=>img.setAttribute('src',new URL(img.getAttribute('src'),new URL(file,root)).href));
 box.querySelectorAll('h1,h2,h3,h4').forEach(h=>{if(!h.id)h.id=h.textContent.trim().toLowerCase().replace(/\s+/g,'-')});
 const title=box.querySelector('h1')?.textContent||file,chapter={file,title,sections:[]};
 let pending=[];
 function append(nodes){
  const heading=nodes.find(n=>/^H[1-4]$/.test(n.nodeName));
  const text=(heading?.textContent||nodes.map(n=>n.textContent).join(' ')).replace(/\s+/g,' ').trim();
  const label=text.length>28?text.slice(0,28)+'…':text;
  const section={file,chapter:title,title:label||'图片',nodes,id:file+'::'+chapter.sections.length};
  chapter.sections.push(section);sections.push(section);
 }
 for(const node of [...box.children]){
  if(/^H[1-4]$/.test(node.nodeName)){pending.push(node);continue;}
  // 文档顶部的导航与标题一起保留到首段，避免单独占一页。
  if(node.nodeName==='P'&&pending.some(n=>n.nodeName==='H1')&&node.querySelector('a[href="../README.md"]')){pending.push(node);continue;}
  append([...pending,node]);pending=[];
 }
 if(pending.length)append(pending);
 chapters.push(chapter);
}
function navigation(){chapters.forEach(c=>{const group=document.createElement('details'),summary=document.createElement('summary');summary.textContent=c.title;group.append(summary);c.group=group;c.sections.forEach(s=>{const b=document.createElement('button');b.textContent=s.title;b.onclick=()=>go(sections.indexOf(s));s.button=b;group.append(b)});$('toc').append(group)})}
async function go(index,updateHash=true){if(index<0||index>=sections.length)return;current=index;const turn=++version,s=sections[index];if(updateHash){const url=new URL(location.href);url.searchParams.set('doc',Object.keys(docs).find(k=>docs[k][1]===s.file));url.hash=encodeURIComponent(s.id);history.pushState(null,'',url);}document.title=s.chapter+' · '+unitTitle;store.set(storagePrefix+'-section',s.id);$('content').replaceChildren(...s.nodes.map(n=>n.cloneNode(true)));$('chapter').textContent=s.chapter;if($('source').dataset.blob)URL.revokeObjectURL($('source').dataset.blob);
 if(s.file.startsWith('../')){const url=URL.createObjectURL(new Blob([window.READER_CONTENT.documents[s.file]],{type:'text/markdown;charset=utf-8'}));$('source').href=url;$('source').dataset.blob=url;$('source').download='README.md';$('source').textContent='下载课程首页副本 ↓';}
 else{$('source').href=new URL(s.file,root).href;$('source').removeAttribute('download');delete $('source').dataset.blob;$('source').textContent='原讲义 ↗';} $('position').textContent=`${index+1} / ${sections.length}`;$('prev').disabled=index===0;$('next').disabled=index===sections.length-1;$('status').textContent='';
 chapters.forEach(c=>{c.group.open=c.file===s.file});sections.forEach(x=>{if(x===s)x.button.setAttribute('aria-current','page');else x.button.removeAttribute('aria-current')});
 $('content').querySelectorAll('img').forEach(img=>{img.src=new URL(img.getAttribute('src'),new URL(s.file,root)).href;img.onerror=()=>{img.alt='图片未找到：'+img.alt}});
 $('content').querySelectorAll('a[href]').forEach(a=>{
  const href=a.getAttribute('href');const url=new URL(s.file.startsWith('../')&&href.startsWith('particles/')?href.slice('particles/'.length):href,s.file.startsWith('../')&&href.startsWith('particles/')?root:new URL(s.file,root));a.href=url.href;
  const courseBase='https://course.invalid/lesson04/particles/';
  const target=files.find(f=>new URL(f,courseBase).pathname===new URL(href,new URL(s.file,courseBase)).pathname);
  if(target){a.onclick=e=>{e.preventDefault();let anchor='';try{anchor=decodeURIComponent(url.hash.slice(1))}catch{};
   const matches=sections.filter(x=>x.file===target);
   const found=anchor&&matches.find(x=>x.nodes.some(n=>n.nodeType===1&&(n.id===anchor||[...n.querySelectorAll('[id]')].some(el=>el.id===anchor))));
   go(sections.indexOf(found||matches[0]));
  }}else{
   // 单独复制的教学包没有其他课程：统一服务走本地，普通服务显式指向在线仓库。
   if(!/^(https?:|mailto:|#)/.test(href)&&root.protocol!=='file:'){
    const repositoryURL=new URL(href,new URL(s.file,'https://course.invalid/lesson04/particles/'));
    const coursePath=repositoryURL.pathname.slice(1);
    if(!coursePath.startsWith('lesson04/particles/')){
     const sibling=coursePath.match(/^lesson04\/(particles|plotting)\/(.*)$/);
     if(sibling&&window.COURSE_ROUTES){
      const tail=sibling[2]==='README.md'?'reader/?doc=home':sibling[2];
      a.href=new URL(tail,window.COURSE_ROUTES.units[sibling[1]]).href+repositoryURL.hash;
     }else if(window.COURSE_ROUTES){
      a.href=new URL(window.COURSE_ROUTES.repository+coursePath,location.origin).href+repositoryURL.hash;
     }else{
      a.href='https://github.com/shadowater/ai-for-mat-science/blob/main/'+coursePath+repositoryURL.hash;
      a.append('（在线仓库）');a.title='跨单元和跨课程资料：使用 scripts/serve.py 可在本地打开';
     }
    }
   }
   a.target='_blank';a.rel='noopener noreferrer'
  }
 });
 $('content').querySelectorAll('table').forEach(t=>{const wrap=document.createElement('div');wrap.className='table-scroll';t.replaceWith(wrap);wrap.append(t)});
 $('demos').replaceChildren();const demoMap={'4.1_particle_recognition.md':['打开 4.1 位图与边界演示','demos/?lesson=4.1'],'4.2_image_segmentation.md':['打开 4.2 逐像素分割演示','demos/?lesson=4.2'],'4.3_cellpose_outputs.md':['打开 4.3 Cellpose 输出演示','demos/?lesson=4.3'],'4.4_particle_measurement.md':['打开 4.4 计数与测量演示','demos/?lesson=4.4']};const [demoText,demoPath]=demoMap[s.file]||['打开工作台','demos/'];for(const [text,path] of [[demoText,demoPath]]){const a=document.createElement('a');a.textContent=text+' ↗';a.href=new URL(path,root);a.target='_blank';a.rel='noopener';$('demos').append(a)}
 window.scrollTo(0,0);$('content').focus({preventScroll:true});
}

function restore(){
 let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{}
 const key=new URLSearchParams(location.search).get('doc');
 if(!id&&!key)id=store.get(storagePrefix+'-section');
 let i=sections.findIndex(s=>s.id===id);
 if(i<0&&id)i=sections.findIndex(s=>s.file===(docs[key]?.[1]||docs.lecture[1])&&s.nodes.some(n=>n.nodeType===1&&(n.id===id||[...n.querySelectorAll('[id]')].some(el=>el.id===id))));
 if(i<0&&key==='exercise')i=sections.findIndex(s=>s.file==='4.4_particle_measurement.md'&&s.nodes.some(n=>n.id==='练习与结果核对'));
 if(i<0)i=sections.findIndex(s=>s.file===(docs[key]?.[1]||docs.lecture[1]));
 go(i<0?0:i,false);
}
$('prev').onclick=()=>go(current-1);$('next').onclick=()=>go(current+1);
$('toggle').onclick=()=>{document.body.classList.toggle('focus');$('toggle').setAttribute('aria-expanded',String(!document.body.classList.contains('focus')))};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('status').textContent='浏览器未允许全屏，可使用 F11。'}};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'退出全屏':'全屏'});
function resize(delta){font=Math.min(30,Math.max(16,font+delta));document.documentElement.style.setProperty('--text-size',font+'px');store.set(storagePrefix+'-font',font)}$('smaller').onclick=()=>resize(-1);$('larger').onclick=()=>resize(1);
window.addEventListener('popstate',restore);document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;if(e.key==='ArrowRight'){e.preventDefault();go(current+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(current-1)}});
(async()=>{try{

 const loaded=await Promise.all(files.map(file=>file.startsWith('../')?Promise.resolve({text:window.READER_CONTENT.documents[file],fallback:false}):loadLecture(file,root,window.READER_CONTENT)));
 loaded.forEach((result,i)=>parseChapter(files[i],result.text));
 if(loaded.some(result=>result.fallback)){
  $('loadNotice').hidden=false;
  $('loadNotice').textContent='当前使用本地讲义副本。修改 Markdown 后，请运行 python3 reader/build_content.py 并刷新。';
 }
 navigation();if(innerWidth<=600){document.body.classList.add('focus');$('toggle').setAttribute('aria-expanded','false')}font=Number(store.get(storagePrefix+'-font'))||21;resize(0);restore();
}catch(e){$('status').textContent=e.message}})();
