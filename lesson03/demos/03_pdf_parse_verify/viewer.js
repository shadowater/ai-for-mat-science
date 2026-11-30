// A normalized PDF bbox is mapped to the actual page dimensions, not scrollHeight.
// 使用页面实际宽高定位；缩放、翻页和图片回退共用同一坐标系。
let pdfZoom = 1.5;
function focusPdfRegion(bbox, fitSelection = false) {
  if (!bbox) return;
  const wrap = document.getElementById('pdfStageWrap');
  const paper = wrap.querySelector('.pdf-page-container');
  const [x0,y0,x1,y1] = bbox;
  if (fitSelection && (x1-x0)*paper.clientWidth > wrap.clientWidth-40) {
    pdfZoom = Math.max(1, Math.min(pdfZoom, (1-40/wrap.clientWidth)/(x1-x0)));
    paper.style.width = `${pdfZoom*100}%`;
    document.getElementById('pdfZoomLabel').textContent = Math.round(pdfZoom*100)+'%';
  }
  const width = paper.clientWidth, height = paper.clientHeight;
  const regionHeight = (y1-y0)*height;
  wrap.scrollLeft = Math.max(0, (x0+x1)*width/2-wrap.clientWidth/2);
  wrap.scrollTop = Math.max(0, y0*height - (regionHeight < wrap.clientHeight*.75 ? (wrap.clientHeight-regionHeight)/2 : 28));
}
function currentFocusBox() {
  return highlightBboxList.find(x=>x.page===currentPdfPage)?.bbox ||
    (selectedBboxItem?.page===currentPdfPage ? selectedBboxItem.bbox : null);
}
function setPdfZoom(value) {
  pdfZoom = Math.max(1, Math.min(3, value));
  document.querySelector('.pdf-page-container').style.width = `${pdfZoom*100}%`;
  document.getElementById('pdfZoomLabel').textContent = Math.round(pdfZoom*100)+'%';
  focusPdfRegion(currentFocusBox());
}
function showInspector() {
  const column = document.querySelector('.inspector-column');
  const box = document.getElementById('bboxInspectorBox');
  column.scrollTop += box.getBoundingClientRect().top-column.getBoundingClientRect().top-12;
}
window.addEventListener('resize',()=>focusPdfRegion(currentFocusBox()));

let modalSourceVersion = 0;
async function loadModalSource(sample) {
  const version = ++modalSourceVersion;
  const canvas = document.getElementById('modalSourceCanvas');
  const status = document.getElementById('modalSourceStatus');
  const link = document.getElementById('modalSourceLink');
  canvas.hidden = true;
  link.hidden = true;
  status.textContent = '正在加载论文原图…';
  const ev = sample.source_evidence?.find(e=>e.role?.includes('diamine')) || sample.source_evidence?.[0];
  document.getElementById('modalSourceTitle').textContent = `${sample.diamine_abbr} · 论文原图`;
  if (!ev || !Array.isArray(ev.bbox)) { status.textContent = '此样品没有原图定位信息。'; return; }
  const image = new Image();
  image.src = `../../data/pdf_pages/page_${String(ev.page).padStart(2,'0')}.png`;
  try {
    await image.decode();
    if (version !== modalSourceVersion) return;
    const [x0,y0,x1,y1] = ev.bbox;
    // Crop from the original page; do not generate an image from the edited SMILES.
    // 直接按溯源框裁取论文页面，原图不随 SMILES 编辑而变化。
    const x = Math.max(0, Math.floor(x0*image.naturalWidth)-2);
    const y = Math.max(0, Math.floor(y0*image.naturalHeight)-2);
    const w = Math.min(image.naturalWidth-x, Math.ceil(x1*image.naturalWidth)+2-x);
    const h = Math.min(image.naturalHeight-y, Math.ceil(y1*image.naturalHeight)+2-y);
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
    canvas.hidden = false;
    canvas.dataset.sample = sample.sample_id;
    status.textContent = `第 ${ev.page} 页 · Scheme 2 · ${sample.sample_id}`;
    link.href = image.src; link.hidden = false;
  } catch (_) {
    if (version === modalSourceVersion) status.textContent = '原图加载失败，请检查本地页面图片是否存在。';
  }
}
