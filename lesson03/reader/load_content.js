/* Prefer live Markdown; use a bundled copy when a preview service denies it. */
async function loadLecture(file, root, bundle, request = fetch) {
  let failure = 'file:// 不支持读取原讲义';
  if (root.protocol !== 'file:') {
    try {
      const response = await request(new URL(file, root), {
        cache: 'no-store', signal: AbortSignal.timeout(5000)
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const text = await response.text();
      // Some preview services return a login/HTML page with HTTP 200.
      if (!/^#\s+/m.test(text) || /^\s*<!doctype html|^\s*<html/i.test(text)) {
        throw new Error('服务返回的不是 Markdown 讲义');
      }
      return {text, fallback: false};
    } catch (error) { failure = error.message; }
  }
  const text = bundle?.documents?.[file];
  if (typeof text === 'string') return {text, fallback: true, reason: failure};
  throw new Error('无法读取 ' + file + '（' + failure + '），且本地副本缺失。请运行 reader/build_content.py。');
}
if (typeof module !== 'undefined') module.exports = {loadLecture};
