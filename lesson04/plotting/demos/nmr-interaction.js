/* 教学模拟与 plot_nmr.py 使用相同的一阶裂分参数；映射来自随包 MOL。 */
let nmrLoadVersion=0;
const svgNS='http://www.w3.org/2000/svg';
function svgNode(tag,attrs={}){const n=document.createElementNS(svgNS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);return n;}
function highlightNmr(label){
 for(const el of document.querySelectorAll('[data-nmr-label]')){
  const active=el.dataset.nmrLabel===label;el.classList.toggle('selected-group',active);
  if(el.tagName.toLowerCase()==='ellipse')el.setAttribute('stroke-width',active?'6':'2');
  if(el.classList.contains('peak-path')){el.setAttribute('stroke-width',active?'3':'1');el.setAttribute('opacity',active?'1':'.25');}
 }
 document.getElementById('spectrum').dataset.selected=label;
 document.getElementById('structure').dataset.selected=label;
}
function selectNmrLabel(label){document.querySelector(`#mapping tr[data-label="${label}"]`)?.click();}
async function loadInteractiveNmr(c){
 const version=++nmrLoadVersion,host=document.getElementById('structure'),plot=document.getElementById('spectrum');host.replaceChildren();plot.replaceChildren();delete host.dataset.selected;delete plot.dataset.selected;
 try{
  const responses=await Promise.all([fetch(`../assets/${c.id}_structure.svg`),fetch('../data/structure_atom_indices.json')]);
  if(responses.some(r=>!r.ok))throw Error('结构资源读取失败');
  const [xml,indices]=await Promise.all([responses[0].text(),responses[1].json()]);if(version!==nmrLoadVersion)return;
  const svg=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
  svg.setAttribute('width','100%');svg.setAttribute('height','auto');host.append(document.importNode(svg,true));
  for(const g of c.groups){for(const map of g.atom_maps){
   const index=indices[c.id][map],source=host.querySelector(`ellipse.atom-${index}`);if(!source)throw Error('结构标注缺失');
   const ring=source.cloneNode();ring.removeAttribute('style');ring.setAttribute('fill','transparent');ring.setAttribute('stroke','#b85b00');ring.setAttribute('stroke-width','2');ring.dataset.nmrLabel=g.label;ring.setAttribute('tabindex','0');ring.setAttribute('role','button');ring.setAttribute('aria-label',`${g.label}，原子编号 ${map}`);ring.onclick=()=>selectNmrLabel(g.label);ring.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNmrLabel(g.label)}};host.querySelector('svg').append(ring);
  }}
  const x=Array.from({length:5001},(_,i)=>i/1000),gamma=c.linewidth_ppm/2;
  const values=c.groups.map(g=>{const weights={s:[1],d:[1,1],t:[1,2,1],q:[1,3,3,1]}[g.multiplicity],sum=weights.reduce((a,b)=>a+b,0);return x.map(v=>weights.reduce((y,w,i)=>{const center=g.ppm+(i-(weights.length-1)/2)*g.J_Hz/c.frequency_MHz;return y+g.nH*w/sum*gamma/(Math.PI*((v-center)**2+gamma**2));},0));});
  const max=Math.max(...x.map((_,i)=>values.reduce((a,v)=>a+v[i],0))),X=v=>55+(5-v)/5*570,Y=v=>230-v/max*170;
  plot.append(svgNode('path',{d:'M55 35V230H625',fill:'none',stroke:'#173438'}));
  for(let tick=0;tick<=5;tick++){const t=svgNode('text',{x:X(tick),y:252,'text-anchor':'middle'});t.textContent=tick;plot.append(t)}
  const title=svgNode('text',{x:340,y:277,'text-anchor':'middle'});title.textContent='Chemical shift (ppm) · 模拟谱';plot.append(title);
  c.groups.forEach((g,j)=>{
   const path=svgNode('path',{d:x.map((v,i)=>(i?'L':'M')+X(v).toFixed(2)+','+Y(values[j][i]).toFixed(2)).join(''),fill:'none',stroke:['#009E73','#0072B2','#56B4E9'][j],'stroke-width':1});path.dataset.nmrLabel=g.label;path.classList.add('peak-path');path.onclick=()=>selectNmrLabel(g.label);plot.append(path);
   const t=svgNode('text',{x:X(g.ppm),y:35,'text-anchor':'middle',tabindex:0,role:'button','aria-label':`${g.label}，${g.ppm} ppm`});t.textContent=g.label;t.dataset.nmrLabel=g.label;t.onclick=()=>selectNmrLabel(g.label);t.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectNmrLabel(g.label)}};plot.append(t);
  });
  selectNmrLabel(c.groups[0].label);
 }catch(e){if(version===nmrLoadVersion)host.textContent=e.message+'；仍可对照下方完整组合图。'}
}
