const assert = require('node:assert/strict');
const {loadLecture} = require('./load_content.js');
const root = new URL('http://localhost:8000/');
const bundle = {documents: {'lesson.md': '# Bundled lesson'}};
(async () => {
  const good = await loadLecture('lesson.md', root, bundle, async () => ({ok:true,text:async ()=>'# Updated lesson'}));
  assert.equal(good.text, '# Updated lesson');
  assert.equal(good.fallback, false);
  for (const status of [403,404,500]) {
    const result = await loadLecture('lesson.md', root, bundle, async () => ({ok:false,status}));
    assert.equal(result.text, '# Bundled lesson');
    assert.equal(result.fallback, true);
  }
  for (const request of [async()=>{throw Error('offline')}, async()=>({ok:true,text:async()=>'<html>Login</html>'})]) {
    assert.equal((await loadLecture('lesson.md',root,bundle,request)).fallback,true);
  }
  assert.equal((await loadLecture('lesson.md',new URL('file:///course/'),bundle,async()=>{throw Error('must not fetch')})).fallback,true);
  await assert.rejects(loadLecture('missing.md',root,bundle,async()=>({ok:false,status:403})),/本地副本缺失/);
  global.window={};require('./content.js');
  const fs=require('node:fs'),path=require('node:path');
  for(const [file,text] of Object.entries(window.READER_CONTENT.documents)) {
    assert.equal(text,fs.readFileSync(path.join(__dirname,'..',file),'utf8'));
  }
  console.log('PASS: live Markdown, 403/404/500, offline, HTML response, file://, missing bundle, six source copies');
})();
