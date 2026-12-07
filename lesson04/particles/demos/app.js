'use strict';
const $ = id => document.getElementById(id);
const flags = {unchecked:'尚未核对',ok:'已核对',merged:'疑似合并',split:'疑似拆分',false_positive:'疑似误检',uncertain:'需要复核'};
let data, mask, base, selected=0, px=0, py=0, notes={}, caseNote='', valid=true, generation=0;
const sessions = new Map();
const fmt = n => Number(n).toFixed(2);
function settings(){
  const raw=$('scale').value.trim(), scale=raw===''?null:Number(raw), min=Number($('min-area').value);
  if($('scale').validity.badInput || $('min-area').validity.badInput || !Number.isFinite(min)||min<0||(scale!==null&&(!Number.isFinite(scale)||scale<=0))) throw Error('请输入有效的最小面积与正数标定值；不做标定时留空。');
  return {scale_um_per_px:scale,min_area_px2:min,exclude_edge:$('edge').checked,scale_source:$('scale-source').value.trim()};
}
function rows(){const s=settings();return data.particles.map(p=>{const reasons=[];if(s.exclude_edge&&p.touches_edge)reasons.push('edge');if(p.area_px2<s.min_area_px2)reasons.push('small');return {...p,kept:reasons.length===0,excluded_reason:reasons.join(';'),area_um2:s.scale_um_per_px===null?null:p.area_px2*s.scale_um_per_px**2,perimeter_um:s.scale_um_per_px===null?null:p.perimeter_px*s.scale_um_per_px,equivalent_diameter_um:s.scale_um_per_px===null?null:p.equivalent_diameter_px*s.scale_um_per_px,...(notes[p.label]||{flag:'unchecked',note:''})};});}
async function load(){
  const gen=++generation;
  if(data)sessions.set(data.id,{notes,caseNote,scale:$('scale').value,source:$('scale-source').value,min:$('min-area').value,edge:$('edge').checked});
  $('status').textContent='加载中…';
  try{
    const cid=$('case').value, response=await fetch(`../data/${cid}/case.json`);if(!response.ok)throw Error('案例读取失败');
    const next=await response.json(), img=new Image();img.src=`../data/${cid}/${next.image}`;await img.decode();if(gen!==generation)return;
    data=next;mask=new Uint32Array(data.width*data.height);let offset=0;
    for(const [value,count] of data.rle){mask.fill(value,offset,offset+count);offset+=count;}if(offset!==mask.length)throw Error('标签长度校验失败');
    const tmp=document.createElement('canvas');tmp.width=data.width;tmp.height=data.height;const ctx=tmp.getContext('2d');ctx.drawImage(img,0,0);base=ctx.getImageData(0,0,data.width,data.height);
    const saved=sessions.get(data.id);notes=saved?.notes||{};caseNote=saved?.caseNote||'';
    $('scale').value=saved?.scale||'';$('scale-source').value=saved?.source||'';$('min-area').value=saved?.min||'0';$('edge').checked=saved?.edge??true;$('case-note').value=caseNote;
    $('provenance').textContent=data.provenance;$('roi').textContent=`分析区 ${data.width} × ${data.height} px；坐标从左上角 (0,0) 起`;
    $('scale-note').textContent=data.scale_note||'本例无真实物理标定，默认像素单位。';$('original-link').href=`../data/${cid}/${data.source?'original.tif':data.image}`;
    $('selected').replaceChildren(...data.particles.map(p=>new Option(String(p.label),p.label)));selected=data.particles[0]?.label||0;centerSelected();update();
  }catch(e){$('status').textContent=e.message;valid=false;}
}
function centerSelected(){const p=data.particles.find(p=>p.label===selected);if(p){px=Math.round(p.centroid_x_px);py=Math.round(p.centroid_y_px);}}
function choose(id,x,y){selected=id;if(x===undefined)centerSelected();else{px=x;py=y;}$('selected').value=String(selected);update();}
function update(){
  if(!data)return;
  let rr;try{rr=rows();valid=true;$('status').textContent='';}catch(e){valid=false;$('status').textContent=e.message;return;}
  $('counts').textContent=`全部 ${rr.length} · 保留 ${rr.filter(p=>p.kept).length} · 排除 ${rr.filter(p=>!p.kept).length}`;
  draw(rr);drawHist(rr);detail(rr);drawPixels();table(rr);
}
function draw(rr){
  const canvas=$('image');canvas.width=data.width;canvas.height=data.height;const ctx=canvas.getContext('2d');
  const pixels=new Uint8ClampedArray(base.data), mode=$('mode').value, opacity=Number($('opacity').value), kept=new Set(rr.filter(p=>p.kept).map(p=>p.label));
  for(let i=0;i<mask.length;i++){
    const id=mask[i], x=i%data.width,y=Math.floor(i/data.width);let color=null,a=opacity;
    if(mode==='mask'){color=id===selected&&id>0?[255,255,255]:[0,0,0];a=1;}
    else if(mode==='labels'){color=id?[50+(id*71)%180,50+(id*113)%180,50+(id*173)%180]:[20,32,34];a=1;}
    else if(mode==='overlay'&&id){const edge=x===0||y===0||x===data.width-1||y===data.height-1||mask[i-1]!==id||mask[i+1]!==id||mask[i-data.width]!==id||mask[i+data.width]!==id;if(edge)color=kept.has(id)?[0,230,180]:[255,100,75];}
    if(id&&id===selected&&mode!=='original'&&mode!=='mask'){if(x===0||y===0||x===data.width-1||y===data.height-1||mask[i-1]!==id||mask[i+1]!==id||mask[i-data.width]!==id||mask[i+data.width]!==id){color=[255,255,255];a=1;}}
    if(color)for(let c=0;c<3;c++)pixels[i*4+c]=pixels[i*4+c]*(1-a)+color[c]*a;
  }
  ctx.putImageData(new ImageData(pixels,data.width,data.height),0,0);
  const p=rr.find(p=>p.label===selected);if(p&&mode!=='original'&&data.width>50){ctx.strokeStyle='#ffffff';ctx.lineWidth=1;ctx.strokeRect(p.bbox[0]-.5,p.bbox[1]-.5,p.bbox[2]-p.bbox[0]+1,p.bbox[3]-p.bbox[1]+1);}
}
// 直接读取原图像素，不做平滑插值；标签与亮度使用同一坐标。
let pixelWindow;
function drawPixels(){
  if(!data||!base)return;
  const canvas=$('pixel-zoom'),ctx=canvas.getContext('2d'),cell=Number($('pixel-size').value);
  const fits=Math.floor(canvas.width/cell), count=fits%2?fits:fits-1, radius=Math.floor(count/2);
  const side=count*cell, offset=(canvas.width-side)/2;
  pixelWindow={cell,count,offset,x0:px-radius,y0:py-radius};
  ctx.imageSmoothingEnabled=false;ctx.fillStyle='#edf2ef';ctx.fillRect(0,0,canvas.width,canvas.height);
  const labels=$('pixel-layer').value==='labels';
  for(let row=0;row<count;row++)for(let col=0;col<count;col++){
    const x=px-radius+col,y=py-radius+row;
    if(x<0||y<0||x>=data.width||y>=data.height)continue;
    const index=y*data.width+x,id=mask[index];
    const rgb=labels?(id?[50+(id*71)%180,50+(id*113)%180,50+(id*173)%180]:[20,32,34]):Array.from(base.data.slice(index*4,index*4+3));
    ctx.fillStyle=`rgb(${rgb.join(',')})`;ctx.fillRect(offset+col*cell,offset+row*cell,cell,cell);
    if(labels&&cell>=20){ctx.fillStyle=(rgb[0]+rgb[1]+rgb[2])/3>145?'#102a2d':'white';ctx.font='10px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(id),offset+(col+.5)*cell,offset+(row+.5)*cell,cell-2);}
  }
  if($('pixel-grid').checked){ctx.strokeStyle='rgba(120,150,150,.65)';ctx.lineWidth=1;ctx.beginPath();for(let n=0;n<=count;n++){const p=offset+n*cell+.5;ctx.moveTo(p,offset);ctx.lineTo(p,offset+side);ctx.moveTo(offset,p);ctx.lineTo(offset+side,p);}ctx.stroke();}
  ctx.strokeStyle='#ff4d63';ctx.lineWidth=2;ctx.strokeRect(offset+radius*cell+1,offset+radius*cell+1,cell-2,cell-2);
  const index=py*data.width+px,rgb=Array.from(base.data.slice(index*4,index*4+3));
  const intensity=rgb.every(v=>v===rgb[0])?`灰度 ${rgb[0]}（0 黑，255 白）`:`RGB ${rgb.join(', ')}`;
  $('pixel-size-value').value=`${cell} px`;
  $('pixel-readout').textContent=`${count} × ${count} 个源像素 · x=${px}, y=${py} · ${intensity} · 实例编号 ${mask[index]}`;
}
function detail(rr){
  const p=rr.find(p=>p.label===selected), s=settings();$('selected').value=p?String(selected):'';
  $('position').textContent=`当前位置 x=${px}, y=${py}；标签=${mask[py*data.width+px]??'图外'}`;
  $('metrics').innerHTML=p?`<p>编号 <b>${p.label}</b> · ${p.kept?'保留':'排除：'+p.excluded_reason}</p><p>面积 <b>${p.area_px2}</b> px²<br>周长 <b>${fmt(p.perimeter_px)}</b> px<br>等效圆直径 <b>${fmt(p.equivalent_diameter_px)}</b> px</p>`:'<p>当前位置为背景（编号 0）。漏检可写入整图备注。</p>';
  if(p&&s.scale_um_per_px!==null)$('metrics').innerHTML+=`<p>面积 <b>${fmt(p.area_um2)}</b> μm²<br>周长 ${fmt(p.perimeter_um)} μm<br>等效圆直径 ${fmt(p.equivalent_diameter_um)} μm</p>`;
  const cells=[];for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=px+dx,y=py+dy,id=x<0||y<0||x>=data.width||y>=data.height?null:mask[y*data.width+x];const c=document.createElement('span');c.textContent=id===null?'·':id;c.className=(id===selected&&id>0?'on ':'')+(dx===0&&dy===0?'center':'');cells.push(c);}$('matrix').replaceChildren(...cells);
  $('flag').disabled=!p;$('note').disabled=!p;$('flag').value=notes[selected]?.flag||'unchecked';$('note').value=notes[selected]?.note||'';
}
function table(rr){$('rows').innerHTML=rr.map(p=>`<tr data-id="${p.label}" class="${p.label===selected?'active':''}"><td>${p.label}</td><td>${p.area_px2}</td><td>${fmt(p.perimeter_px)}</td><td>${fmt(p.equivalent_diameter_px)}</td><td>${p.touches_edge?'是':'否'}</td><td>${p.kept?'是':'否'}</td><td>${flags[p.flag]}</td></tr>`).join('');}
function drawHist(rr){const cv=$('hist'),ctx=cv.getContext('2d'),s=settings(),values=rr.filter(r=>r.kept).map(r=>r.equivalent_diameter_px*(s.scale_um_per_px??1));ctx.clearRect(0,0,700,170);ctx.font='13px Microsoft YaHei';ctx.fillStyle='#526a65';if(!values.length){ctx.fillText('筛选后没有实例',20,60);return;}const max=Math.max(...values),bins=Array(10).fill(0);values.forEach(v=>bins[Math.min(9,Math.floor(v/max*10))]++);const peak=Math.max(...bins);bins.forEach((v,i)=>{ctx.fillStyle='#087e83';ctx.fillRect(40+i*61,130-v/peak*96,53,v/peak*96);ctx.fillStyle='#526a65';ctx.fillText(String(v),43+i*61,125-v/peak*96);});ctx.fillText('0',40,153);ctx.fillText(`${fmt(max)} ${s.scale_um_per_px===null?'px':'μm'}`,595,153);ctx.fillText('实例数（10 个等宽区间）',40,17);}
function download(name,text,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function checkExport(){update();if(!valid)return false;if(settings().scale_um_per_px!==null&&!settings().scale_source){$('status').textContent='导出物理量前，请填写标定依据。';return false;}return true;}
function csvCell(value){let str=String(value??'');if(/^[=+@\-\t\r]/.test(str))str="'"+str;return '"'+str.replaceAll('"','""')+'"';}
$('export-csv').onclick=()=>{if(!checkExport())return;const s=settings(),fields=['case','label','area_px2','perimeter_px','equivalent_diameter_px','touches_edge','kept','excluded_reason','scale_um_per_px','scale_source','area_um2','perimeter_um','equivalent_diameter_um','flag','note'];const records=rows().map(p=>({case:data.id,...p,...s}));download(`${data.id}_particles.csv`,'\uFEFF'+[fields,...records.map(r=>fields.map(f=>r[f]))].map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');};
$('export-json').onclick=()=>{if(!checkExport())return;download(`${data.id}_review.json`,JSON.stringify({case:data.id,provenance:data.provenance,mask_sha256:data.mask_sha256,roi:data.roi,perimeter_method:data.perimeter_method,settings:settings(),case_note:caseNote,particles:rows()},null,2),'application/json');};
['pixel-size','pixel-layer','pixel-grid'].forEach(id=>$(id).addEventListener('input',drawPixels));
$('pixel-zoom').onclick=e=>{
  if(!pixelWindow)return;
  const box=e.currentTarget.getBoundingClientRect(),{cell,count,offset,x0,y0}=pixelWindow;
  const col=Math.floor(((e.clientX-box.left)/box.width*420-offset)/cell),row=Math.floor(((e.clientY-box.top)/box.height*420-offset)/cell);
  const x=x0+col,y=y0+row;
  if(col>=0&&col<count&&row>=0&&row<count&&x>=0&&x<data.width&&y>=0&&y<data.height)choose(mask[y*data.width+x],x,y);
};
$('pixel-zoom').onkeydown=e=>{
  const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!step||!data)return;e.preventDefault();
  const x=Math.max(0,Math.min(data.width-1,px+step[0])),y=Math.max(0,Math.min(data.height-1,py+step[1]));choose(mask[y*data.width+x],x,y);
};
$('case').onchange=load;$('selected').onchange=()=>choose(Number($('selected').value));$('rows').onclick=e=>{const tr=e.target.closest('tr');if(tr)choose(Number(tr.dataset.id));};
$('image').onclick=e=>{const box=e.currentTarget.getBoundingClientRect(),x=Math.min(data.width-1,Math.floor((e.clientX-box.left)/box.width*data.width)),y=Math.min(data.height-1,Math.floor((e.clientY-box.top)/box.height*data.height));choose(mask[y*data.width+x],x,y);};
['edge','min-area','scale','mode','opacity'].forEach(id=>$(id).addEventListener('input',update));
$('flag').onchange=()=>{notes[selected]={flag:$('flag').value,note:$('note').value};table(rows());};$('note').oninput=()=>{notes[selected]={flag:$('flag').value,note:$('note').value};};$('case-note').oninput=()=>{caseNote=$('case-note').value;};
$('reset').onclick=()=>{notes={};caseNote='';$('case-note').value='';$('scale').value='';$('scale-source').value='';$('min-area').value='0';$('edge').checked=true;$('mode').value='overlay';$('opacity').value='.8';update();};
fetch('../data/manifest.json').then(r=>{if(!r.ok)throw Error('无法读取案例目录');return r.json();}).then(list=>{$('case').replaceChildren(...list.map(c=>new Option(c.title,c.id)));$('case').value='sem09';return load();}).catch(e=>{$('status').textContent=`${e.message}。请通过本地 HTTP 服务打开页面，勿直接双击 HTML。`;});
