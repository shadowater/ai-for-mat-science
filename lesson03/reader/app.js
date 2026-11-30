/* Local lecture files remain the source of truth; only the view is split into sections. */
const files=['3.1_find_literature.md','3.1_wos_search_export.md','3.2_data_mining.md','3.3_molecular_structure.md','3.4_pdf_parser.md','3.5_extract&label_data.md'];
const $=id=>document.getElementById(id), chapters=[],sections=[];
let current=-1,version=0,font=21;
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const root=new URL('../',document.currentScript.src);
function clean(fragment){fragment.querySelectorAll('script,iframe,object,embed,style,link,base,meta').forEach(n=>n.remove());fragment.querySelectorAll('*').forEach(n=>{for(const a of [...n.attributes])if(a.name.startsWith('on')||a.name==='style'||(['href','src'].includes(a.name)&&/^\s*(javascript|data|vbscript):/i.test(a.value)))n.removeAttribute(a.name)});return fragment}
function parseChapter(file,markdown){const box=document.createElement('div');box.innerHTML=Lute.New().Md2HTML(markdown);clean(box);const title=box.querySelector('h1')?.textContent||file;const chapter={file,title,sections:[]};let section=null;
 for(const node of [...box.childNodes]){if(!section||node.nodeName==='H2'){section={file,chapter:title,title:node.nodeName==='H2'?node.textContent:'导读',nodes:[],id:file+'::'+chapter.sections.length};chapter.sections.push(section);sections.push(section)}section.nodes.push(node)}chapters.push(chapter)}
function navigation(){chapters.forEach(c=>{const group=document.createElement('details'),summary=document.createElement('summary');summary.textContent=c.title;group.append(summary);c.group=group;c.sections.forEach(s=>{const b=document.createElement('button');b.textContent=s.title;b.onclick=()=>go(sections.indexOf(s));s.button=b;group.append(b)});$('toc').append(group)})}
async function go(index,updateHash=true){if(index<0||index>=sections.length)return;current=index;const turn=++version,s=sections[index];if(updateHash)history.pushState(null,'','#'+encodeURIComponent(s.id));store.set('lesson03-section',s.id);$('content').replaceChildren(...s.nodes.map(n=>n.cloneNode(true)));$('chapter').textContent=s.chapter;$('source').href=new URL(s.file,root).href;$('position').textContent=`${index+1} / ${sections.length}`;$('prev').disabled=index===0;$('next').disabled=index===sections.length-1;$('status').textContent='';
 chapters.forEach(c=>{c.group.open=c.file===s.file});sections.forEach(x=>{if(x===s)x.button.setAttribute('aria-current','page');else x.button.removeAttribute('aria-current')});
 $('content').querySelectorAll('img').forEach(img=>{img.src=new URL(img.getAttribute('src'),new URL(s.file,root)).href;img.onerror=()=>{img.alt='图片未找到：'+img.alt}});
 $('content').querySelectorAll('a[href]').forEach(a=>{const href=a.getAttribute('href');const url=new URL(href,new URL(s.file,root));a.href=url.href;const target=files.find(f=>new URL(f,root).pathname===url.pathname);if(target){a.onclick=e=>{e.preventDefault();go(sections.findIndex(x=>x.file===target))}}else{a.target='_blank';a.rel='noopener noreferrer'}});
 $('content').querySelectorAll('table').forEach(t=>{const wrap=document.createElement('div');wrap.className='table-scroll';t.replaceWith(wrap);wrap.append(t)});
 $('content').querySelectorAll('.language-math').forEach(n=>{try{katex.render(n.textContent,n,{displayMode:n.tagName!=='SPAN',throwOnError:false})}catch{}});
 $('demos').replaceChildren();const demo=s.file.startsWith('3.3')?['打开分子 SMILES 演示','demos/02_molecular_smiles/']: /^3\.[45]/.test(s.file)?['打开 PDF 标注演示','demos/03_pdf_parse_verify/']:null;if(demo){const a=document.createElement('a');a.textContent=demo[0]+' ↗';a.href=new URL(demo[1],root);a.target='_blank';a.rel='noopener';$('demos').append(a)}
 window.scrollTo(0,0);$('content').focus({preventScroll:true});
 for(const [i,n] of [...$('content').querySelectorAll('.language-mermaid')].entries()){try{const {svg}=await mermaid.render('diagram-'+turn+'-'+i,n.textContent);if(turn!==version)return;n.innerHTML=svg}catch{if(turn===version)$('status').textContent='部分流程图未能渲染，保留原始文本。'}}
}
function restore(){let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{}id=id||store.get('lesson03-section');const i=sections.findIndex(s=>s.id===id);go(i<0?0:i,false)}
$('prev').onclick=()=>go(current-1);$('next').onclick=()=>go(current+1);
$('toggle').onclick=()=>{document.body.classList.toggle('focus');$('toggle').setAttribute('aria-expanded',String(!document.body.classList.contains('focus')))};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('status').textContent='浏览器未允许全屏，可使用 F11。'}};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'退出全屏':'全屏'});
function resize(delta){font=Math.min(30,Math.max(16,font+delta));document.documentElement.style.setProperty('--text-size',font+'px');store.set('lesson03-font',font)}$('smaller').onclick=()=>resize(-1);$('larger').onclick=()=>resize(1);
window.addEventListener('popstate',restore);document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;if(e.key==='ArrowRight'){e.preventDefault();go(current+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(current-1)}});
(async()=>{try{
 mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'neutral'});
 const loaded=await Promise.all(files.map(file=>loadLecture(file,root,window.READER_CONTENT)));
 loaded.forEach((result,i)=>parseChapter(files[i],result.text));
 if(loaded.some(result=>result.fallback)){
  $('loadNotice').hidden=false;
  $('loadNotice').textContent='当前使用本地讲义副本。修改 Markdown 后，请运行 python3 reader/build_content.py 并刷新。';
 }
 navigation();font=Number(store.get('lesson03-font'))||21;resize(0);restore();
}catch(e){$('status').textContent=e.message}})();
