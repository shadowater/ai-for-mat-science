// Keep the original activities; fold longer explanations so actions stay visible.
// 保留原有练习与交互，将较长说明默认折叠。
document.querySelectorAll('.card > p.muted, .hero > p.muted').forEach(p => {
  const details = document.createElement('details');
  details.className = 'teaching-note';
  const summary = document.createElement('summary');
  summary.textContent = '说明与操作提示';
  p.before(details); details.append(summary, p);
});
const hero = document.querySelector('.hero h1 span');
if (hero) hero.textContent = '分子结构与 SMILES';
const titles = ['A · 同一分子的四种表示', 'B · SMILES 分块联动', 'C · 练习、单体库与分子画板'];
document.querySelectorAll('.card > h2 > span:first-child').forEach((s, i) => {
  if (document.getElementById('liveSmilesInput')) s.textContent = titles[i] || s.textContent;
});
// Ketcher exposes its API after WebAssembly and the editor finish loading.
// 在画板真正就绪后显示状态，不把 iframe 的 load 事件当作就绪。
const editor = document.getElementById('ketcherIframe');
if (editor) {
  const status = document.getElementById('ketcherSyncStatus');
  const badge = document.getElementById('ketcherStatusBadge');
  status.textContent = '分子画板加载中…';
  let attempts = 0;
  const timer = setInterval(async () => {
    let k;
    try { k = editor.contentWindow.ketcher; } catch (_) {}
    if (k) {
      clearInterval(timer);

      status.textContent = '修改左侧 SMILES 后载入画板；在画板编辑后可读回 SMILES。';
      try { await k.setMolecule(document.getElementById('liveSmilesInput').value); badge.textContent = '画板已就绪'; }
      catch (e) { status.textContent = '画板已打开，载入失败：' + e.message; }
    } else if (++attempts >= 120) {
      clearInterval(timer); badge.textContent = '加载未完成';
      status.textContent = '请用本地服务地址打开，或点击“新窗口”检查画板。';
    }
  }, 500);
}
