/* Local lecture files remain the source of truth; the view splits each chapter into focused blocks. */
const storagePrefix = 'lesson06-md';
const config = window.READER_CONTENT.config;
const docKeys = Object.keys(config);
const $ = id => document.getElementById(id);
const root = new URL('../', document.currentScript.src);

const UI = {
  zh: {
    unitTitle: '第六课 · 物理建模与分子动力学',
    docTitleSuffix: '第六课 · 聚焦阅读器',
    toggle: '☰ 目录',
    tocEyebrow: '课程目录',
    sidebarHint: '按小节聚焦阅读，每页完整呈现一个小节。方向键 ← / → 切换小节。',
    source: '原讲义 ↗',
    prev: '← 上一小节',
    next: '下一小节 →',
    full: '全屏',
    exitFull: '退出全屏',
    langToggle: 'EN',
    loading: '正在读取讲义…',
    fallbackNotice: '当前使用离线讲义副本。修改 Markdown 后，请运行 python3 reader/build_content.py 并刷新。',
    fullscreenDenied: '浏览器未允许全屏，可使用 F11。',
    imageMissing: '图片未找到：',
    allWorkbenches: '打开全部可视化工作台',
  },
  en: {
    unitTitle: 'Lesson 06 · Physical Modeling & Molecular Dynamics',
    docTitleSuffix: 'Lesson 06 · Focus Reader',
    toggle: '☰ Contents',
    tocEyebrow: 'CHAPTERS',
    sidebarHint: 'One complete subsection per view. Use ← / → keys to switch sections.',
    source: 'Source MD ↗',
    prev: '← Prev Section',
    next: 'Next Section →',
    full: 'Fullscreen',
    exitFull: 'Exit Fullscreen',
    langToggle: '中文',
    loading: 'Loading lectures…',
    fallbackNotice: 'Using bundled offline copies. After editing Markdown, run python3 reader/build_content.py and reload.',
    fullscreenDenied: 'Fullscreen was blocked by the browser. Press F11 instead.',
    imageMissing: 'Image not found: ',
    allWorkbenches: 'Open All Workbenches',
  },
};

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

let lang = 'zh';
let chapters = [];
let sections = [];
let current = -1;
let font = 21;
const loadedCache = { zh: null, en: null };

function normalizeMathDelimiters(markdown) {
  // Preserve code fences and inline code while normalizing \[...\] and \(...\) for Lute + KaTeX,
  // and fixing CommonMark CJK right-flanking bold like **矢量（Vector）**是.
  const parts = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
  return parts.map((part, idx) => {
    if (idx % 2 === 1) return part;
    return part
      .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => '\n$$\n' + expr.trim() + '\n$$\n')
      .replace(/\\\((.+?)\\\)/g, (_, expr) => '$' + expr + '$')
      .replace(/\*\*([^*\n]+?[）)」】！？。，、])\*\*(?=[^\s*])/g, '<strong>$1</strong>');
  }).join('');
}

function clean(fragment) {
  fragment.querySelectorAll('script,iframe,object,embed,style,link,base,meta').forEach(n => n.remove());
  fragment.querySelectorAll('*').forEach(n => {
    for (const a of [...n.attributes]) {
      if (
        a.name.startsWith('on') ||
        a.name === 'style' ||
        (['href', 'src'].includes(a.name) && /^\s*(javascript|data|vbscript):/i.test(a.value))
      ) {
        n.removeAttribute(a.name);
      }
    }
  });
  return fragment;
}

function cleanHeadingLabel(node) {
  const clone = node.cloneNode(true);
  clone.querySelectorAll('.language-math').forEach(n => n.replaceWith(''));
  return clone.textContent.replace(/\s+/g, ' ').trim();
}

// Each ## / ### subsection forms one complete page; H1 + top nav merge into the first subsection.
function parseChapter(key, file, fallbackTitle, markdown) {
  const template = document.createElement('template');
  template.innerHTML = Lute.New().Md2HTML(normalizeMathDelimiters(markdown));
  const box = template.content;
  clean(box);
  box.querySelectorAll('img[src]').forEach(img => {
    img.setAttribute('src', new URL(img.getAttribute('src'), new URL(file, root)).href);
  });
  box.querySelectorAll('h1,h2,h3,h4').forEach(h => {
    if (!h.id) h.id = h.textContent.trim().toLowerCase().replace(/\s+/g, '-');
  });
  const title = box.querySelector('h1')?.textContent?.trim() || fallbackTitle || file;
  const chapter = { key, file, title, sections: [] };
  const children = [...box.children];

  let preamble = [];
  let currentNodes = null;
  let currentLabel = '';

  function pushSection(label, nodes) {
    if (!nodes.length) return;
    const cleanLabel = label.length > 34 ? label.slice(0, 34) + '…' : label;
    const section = {
      key,
      file,
      chapter: title,
      title: cleanLabel || title,
      nodes,
      id: key + '::' + chapter.sections.length,
    };
    chapter.sections.push(section);
    sections.push(section);
  }

  for (const node of children) {
    if (node.nodeName === 'H2' || node.nodeName === 'H3') {
      if (currentNodes) {
        pushSection(currentLabel, currentNodes);
      }
      currentLabel = cleanHeadingLabel(node) || title;
      currentNodes = [...preamble, node];
      preamble = [];
    } else if (currentNodes) {
      currentNodes.push(node);
    } else {
      preamble.push(node);
    }
  }

  if (currentNodes) {
    pushSection(currentLabel, currentNodes);
  } else if (preamble.length) {
    pushSection(title, preamble);
  }

  chapters.push(chapter);
}

function renderMath(container) {
  if (typeof katex === 'undefined') return;
  container.querySelectorAll('.language-math').forEach(node => {
    const expr = node.textContent;
    const displayMode = node.tagName !== 'SPAN';
    try {
      katex.render(expr, node, { displayMode, throwOnError: false });
    } catch {}
  });
  if (typeof renderMathInElement === 'function') {
    try {
      renderMathInElement(container, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
        ],
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
        throwOnError: false,
      });
    } catch {}
  }
}

function applyUiStrings() {
  const t = UI[lang];
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  $('unit-title').textContent = t.unitTitle;
  $('toggle').textContent = t.toggle;
  $('toc-eyebrow').textContent = t.tocEyebrow;
  $('sidebar-hint').textContent = t.sidebarHint;
  $('source').textContent = t.source;
  $('prev').textContent = t.prev;
  $('next').textContent = t.next;
  $('lang-toggle').textContent = t.langToggle;
  $('full').textContent = document.fullscreenElement ? t.exitFull : t.full;
}

function buildNavigation() {
  const nav = $('toc');
  nav.replaceChildren();
  chapters.forEach(c => {
    const group = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = c.title;
    group.append(summary);
    c.group = group;
    c.sections.forEach(s => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = s.title;
      btn.onclick = () => go(sections.indexOf(s));
      s.button = btn;
      group.append(btn);
    });
    nav.append(group);
  });
}

function go(index, updateHistory = true) {
  if (index < 0 || index >= sections.length) return;
  current = index;
  const s = sections[index];
  const t = UI[lang];

  if (updateHistory) {
    const url = new URL(location.href);
    url.searchParams.set('doc', s.key);
    url.searchParams.set('lang', lang);
    url.hash = encodeURIComponent(s.id);
    history.pushState(null, '', url);
  }

  document.title = s.chapter + ' · ' + t.docTitleSuffix;
  store.set(storagePrefix + '-section', s.id);
  store.set(storagePrefix + '-lang', lang);

  $('content').replaceChildren(...s.nodes.map(n => n.cloneNode(true)));
  renderMath($('content'));

  $('chapter').textContent = s.chapter;
  $('source').href = new URL(s.file, root).href;
  $('position').textContent = `${index + 1} / ${sections.length}`;
  $('prev').disabled = index === 0;
  $('next').disabled = index === sections.length - 1;
  $('status').textContent = '';

  chapters.forEach(c => { c.group.open = c.key === s.key; });
  sections.forEach(x => {
    if (x === s) x.button.setAttribute('aria-current', 'page');
    else x.button.removeAttribute('aria-current');
  });

  $('content').querySelectorAll('img').forEach(img => {
    img.src = new URL(img.getAttribute('src'), new URL(s.file, root)).href;
    img.onerror = () => { img.alt = t.imageMissing + img.alt; };
  });

  const allTargets = [];
  for (const k of docKeys) {
    allTargets.push({ key: k, lang: 'zh', file: config[k].zh[1] });
    allTargets.push({ key: k, lang: 'en', file: config[k].en[1] });
  }
  $('content').querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    const resolved = new URL(href, new URL(s.file, root));
    a.href = resolved.href;
    const courseBase = 'https://course.invalid/lesson06/';
    const resolvedPath = new URL(href, new URL(s.file, courseBase)).pathname;
    const target = allTargets.find(item => new URL(item.file, courseBase).pathname === resolvedPath);
    if (target) {
      a.onclick = e => {
        e.preventDefault();
        if (target.lang !== lang) {
          loadLanguage(target.lang, false).then(() => {
            const matches = sections.filter(x => x.key === target.key);
            if (matches.length) go(sections.indexOf(matches[0]), true);
          });
          return;
        }
        let anchor = '';
        try { anchor = decodeURIComponent(resolved.hash.slice(1)); } catch {}
        const matches = sections.filter(x => x.key === target.key);
        const found = anchor && matches.find(x =>
          x.nodes.some(n => n.nodeType === 1 && (n.id === anchor || [...n.querySelectorAll('[id]')].some(el => el.id === anchor)))
        );
        go(sections.indexOf(found || matches[0]));
      };
    } else {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
  });

  $('content').querySelectorAll('table').forEach(tbl => {
    const wrap = document.createElement('div');
    wrap.className = 'table-scroll';
    tbl.replaceWith(wrap);
    wrap.append(tbl);
  });

  $('demos').replaceChildren();
  const demoInfo = config[s.key]?.demo;
  if (demoInfo) {
    const link = document.createElement('a');
    link.textContent = demoInfo[lang] + ' ↗';
    link.href = new URL(`demos/?lesson=${encodeURIComponent(demoInfo.lesson)}&lang=${lang}`, root).href;
    link.target = '_blank';
    link.rel = 'noopener';
    $('demos').append(link);
  }
  const hubLink = document.createElement('a');
  hubLink.textContent = t.allWorkbenches + ' ↗';
  hubLink.href = new URL(`demos/?lang=${lang}`, root).href;
  hubLink.target = '_blank';
  hubLink.rel = 'noopener';
  hubLink.style.background = '#33595c';
  $('demos').append(hubLink);

  window.scrollTo(0, 0);
  $('content').focus({ preventScroll: true });
}

function resolveDocKey(rawKey) {
  if (!rawKey) return null;
  if (rawKey === 'lecture') return '6.1';
  if (config[rawKey]) return rawKey;
  return null;
}

function restore(preferKey = null, preferOffset = null) {
  if (preferKey) {
    const matches = sections.filter(s => s.key === preferKey);
    if (matches.length) {
      const idx = Math.min(preferOffset ?? 0, matches.length - 1);
      go(sections.indexOf(matches[idx]), true);
      return;
    }
  }
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch {}
  const params = new URLSearchParams(location.search);
  const key = resolveDocKey(params.get('doc'));
  if (!id && !key) id = store.get(storagePrefix + '-section') || '';

  let idx = sections.findIndex(s => s.id === id);
  if (idx < 0 && id) {
    const targetKey = key || '6.1';
    idx = sections.findIndex(s =>
      s.key === targetKey &&
      s.nodes.some(n => n.nodeType === 1 && (n.id === id || [...n.querySelectorAll('[id]')].some(el => el.id === id)))
    );
  }
  if (idx < 0 && key) idx = sections.findIndex(s => s.key === key);
  go(idx < 0 ? 0 : idx, false);
}

async function loadLanguage(targetLang, preservePosition = false) {
  const prevKey = preservePosition && sections[current] ? sections[current].key : null;
  const prevOffset = preservePosition && sections[current]
    ? sections.filter(s => s.key === prevKey).indexOf(sections[current])
    : null;

  lang = targetLang === 'en' ? 'en' : 'zh';
  applyUiStrings();
  $('status').textContent = UI[lang].loading;

  if (!loadedCache[lang]) {
    loadedCache[lang] = await Promise.all(
      docKeys.map(key => {
        const [title, file] = config[key][lang];
        return loadLecture(file, root, window.READER_CONTENT).then(res => ({ key, title, file, ...res }));
      })
    );
  }

  chapters = [];
  sections = [];
  loadedCache[lang].forEach(item => parseChapter(item.key, item.file, item.title, item.text));

  const anyFallback = loadedCache[lang].some(r => r.fallback);
  if (anyFallback) {
    $('loadNotice').hidden = false;
    $('loadNotice').textContent = UI[lang].fallbackNotice;
  } else {
    $('loadNotice').hidden = true;
    $('loadNotice').textContent = '';
  }

  buildNavigation();
  restore(prevKey, prevOffset);
}

$('prev').onclick = () => go(current - 1);
$('next').onclick = () => go(current + 1);
$('toggle').onclick = () => {
  document.body.classList.toggle('focus');
  $('toggle').setAttribute('aria-expanded', String(!document.body.classList.contains('focus')));
};
$('lang-toggle').onclick = () => loadLanguage(lang === 'zh' ? 'en' : 'zh', true);
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('status').textContent = UI[lang].fullscreenDenied;
  }
};
document.addEventListener('fullscreenchange', () => {
  $('full').textContent = document.fullscreenElement ? UI[lang].exitFull : UI[lang].full;
});

function resize(delta) {
  font = Math.min(30, Math.max(16, font + delta));
  document.documentElement.style.setProperty('--text-size', font + 'px');
  store.set(storagePrefix + '-font', font);
}
$('smaller').onclick = () => resize(-1);
$('larger').onclick = () => resize(1);

window.addEventListener('popstate', () => {
  const urlLang = new URLSearchParams(location.search).get('lang');
  if (urlLang && (urlLang === 'zh' || urlLang === 'en') && urlLang !== lang) {
    loadLanguage(urlLang, false);
  } else {
    restore();
  }
});

document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
});

(async () => {
  try {
    if (innerWidth <= 600) {
      document.body.classList.add('focus');
      $('toggle').setAttribute('aria-expanded', 'false');
    }
    font = Number(store.get(storagePrefix + '-font')) || 21;
    resize(0);
    const params = new URLSearchParams(location.search);
    const initialLang = params.get('lang') || store.get(storagePrefix + '-lang') || 'zh';
    await loadLanguage(initialLang === 'en' ? 'en' : 'zh', false);
  } catch (e) {
    $('status').textContent = e.message;
  }
})();
