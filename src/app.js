'use strict';

const $ = (selector) => document.querySelector(selector);
const root = $('#app'),
  page = $('#page'),
  notes = $('#notes'),
  gallery = $('#gallery');
const catalog = $('#catalog');
const strip = $('#strip');
const appName = document.title;
const stacked = matchMedia('(max-width: 830px)');
const pad = (n) => String(n).padStart(2, '0');
const han = (ch) => /\p{Script=Han}/u.test(ch);
const storage = 'yuanyu.reading.preferences';
const sizes = [20, 23, 26, 29, 32, 36];
const state = { work: 0, line: 0, size: 2, pinyin: true, meaning: true, focus: false, focusMeaning: false };
const showsMeaning = () => (state.focus ? state.focusMeaning : state.meaning);
const positions = new Map();
const currentWork = () => works[state.work];
const boundary = () => currentWork().lines.length;
const entriesByWork = works.map((w) => w.lines.concat(w.appendix ?? []));
const allLines = () => entriesByWork[state.work];
const sections = () =>
  currentWork().appendix
    ? [...currentWork().cues, [boundary(), currentWork().appendixTitle]]
    : currentWork().cues;
const inDesktop = navigator.userAgent.includes('Electron/') && navigator.platform.startsWith('Mac');
if (inDesktop) document.body.classList.add('desktop');

try {
  const saved = JSON.parse(localStorage.getItem(storage));
  if (typeof saved?.pinyin === 'boolean') state.pinyin = saved.pinyin;
  if (typeof saved?.meaning === 'boolean') state.meaning = saved.meaning;
  if (Number.isInteger(saved?.size) && sizes[saved.size]) state.size = saved.size;
} catch {
  /* 在禁止本地存储的窗口中使用默认排版。 */
}

function layout() {
  root.classList.toggle('focused', state.focus);
  root.classList.toggle('plain', !state.pinyin);
  root.classList.toggle('with-meaning', showsMeaning());
  root.style.setProperty('--type', sizes[state.size] / 16 + 'rem');
}

function action(name, text, glyph = '', val = '', attrs = '', label = text) {
  return `<button type="button" data-action="${name}" data-value="${val}" aria-label="${text}" title="${text}" ${attrs}>${glyph ? icon(glyph, 18) : label}</button>`;
}

function workCard(w, i) {
  // 首篇正文使用宽幅横卷，卡片采用二十景图集中的第一格。
  const art = w.cover[0] === 'pavilion' ? ['vistas', 0, 5, 4, w.cover[4]] : w.cover;
  return `<button class="work-card" tabindex="-1" data-action="work" data-value="${i}"
      aria-label="第 ${i + 1} 篇 ${w.title} ${w.author}">
    <span class="thumb${w.title.length > 5 ? ' inset' : ''}" style="--crop:${w.coverHorizon ?? 50}%" aria-hidden="true">${painting(art)}</span>
    <span class="work-info"><strong>${w.title}</strong><small>${w.era} · ${w.author}</small></span>
  </button>`;
}

function setupCards() {
  const cards = works.map(workCard).join('');
  strip.innerHTML = cards;
  $('#toc').innerHTML = cards;
  $('#work-count').textContent = works.length + ' 篇';
  for (const btn of document.querySelectorAll('.move')) {
    btn.innerHTML = icon(btn.dataset.value === '1' ? 'next' : 'prev', 17);
  }
  strip.addEventListener('scroll', updateMoves, { passive: true });
  new ResizeObserver(revealWork).observe(strip);
}

function updateMoves() {
  $('.move[data-value="-1"]').disabled = strip.scrollLeft < 1;
  $('.move[data-value="1"]').disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
}

function revealWork() {
  if (!strip.clientWidth) return;
  const active = strip.querySelector('[aria-current]');
  if (active) active.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  updateMoves();
}

function markWork() {
  for (const container of [strip, $('#toc')]) {
    const previous = container.querySelector('[aria-current]');
    previous?.removeAttribute('aria-current');
    if (previous) previous.tabIndex = -1;
    const active = container.children[state.work];
    active.setAttribute('aria-current', 'page');
    active.tabIndex = 0;
  }
  revealWork();
}

function openCatalog() {
  catalog.showModal();
  const active = $('#toc [aria-current]');
  active.scrollIntoView({ block: 'center' });
  active.focus({ preventScroll: true });
}

function browseCards(direction) {
  const step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
  strip.scrollBy({
    left: direction * step * Math.max(1, Math.round(strip.clientWidth / step)),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}

function toolbar() {
  const a = state.size;
  $('#toolbar').innerHTML = `
    <div class="brand"><span class="chop" aria-hidden="true">${appName[0]}</span>${appName}</div>
    <span class="sep"></span>
    <button data-action="catalog" aria-label="全部篇目" title="全部篇目" aria-haspopup="dialog" aria-controls="catalog">${icon('grid', 16)}<span>全部篇目</span></button>
    <span class="space"></span>
    <button class="pinyin" data-action="pinyin" aria-pressed="${state.pinyin}">拼音${state.pinyin ? icon('check', 14) : ''}</button>
    <button data-action="meaning" aria-label="句下译意" title="显示或隐藏原文下方的译意" aria-pressed="${showsMeaning()}"><span><span class="meaning-prefix">句下</span>译意</span>${showsMeaning() ? icon('check', 14) : ''}</button>
    <div class="sizes">
      ${action('size', '缩小字号', '', -1, a === 0 ? 'disabled' : '', 'A−')}
      ${action('size', '放大字号', '', 1, a === sizes.length - 1 ? 'disabled' : '', 'A+')}
    </div>
    <span class="sep"></span>
    <button data-action="focus" aria-pressed="${state.focus}">${icon('book', 17)}${state.focus ? '退出专注' : '专注阅读'}</button>`;
}

function sectionNav(parts) {
  return `<nav class="section-nav" aria-label="段落导航">
    <label class="outline">
      ${icon('list', 19)}
      <select id="section" aria-label="跳转段落" title="跳转段落">${parts
        .map(
          ([start, title], i) =>
            `<option value="${start}">${start === boundary() ? title : pad(i + 1) + '　' + title}</option>`,
        )
        .join('')}</select>
      ${icon('down', 16)}
    </label>
    <small>共 ${parts.length} 节</small>
    <div class="part-buttons">
      <button data-action="part" data-value="-1" aria-label="上一节" title="上一节">${icon('prev', 16)}<span>上一节</span></button>
      <button data-action="part" data-value="1" aria-label="下一节" title="下一节"><span>下一节</span>${icon('next', 16)}</button>
    </div>
  </nav>`;
}

function syncSection() {
  const menu = $('#section');
  menu.selectedIndex = sections().findLastIndex(([start]) => start <= state.line);
  $('.part-buttons [data-value="-1"]').disabled = menu.selectedIndex === 0;
  $('.part-buttons [data-value="1"]').disabled = menu.selectedIndex === menu.length - 1;
}

const panorama = (file) => ['snow', 'pavilion'].includes(file);
// 目录图的分栏有少量偏移，记录真实像素边界，避免题头露出邻图。
const coverEdges = [0, 335, 632, 930, 1229, 1536];
function coordinates([file, cell, cols, rows]) {
  const col = cell % cols,
    row = Math.floor(cell / cols);
  const left = file === 'vistas' ? coverEdges[col] / coverEdges.at(-1) : col / cols;
  const width = file === 'vistas' ? (coverEdges[col + 1] - coverEdges[col]) / coverEdges.at(-1) : 1 / cols;
  return {
    x: cols === 1 ? 50 : (left * 100) / (1 - width),
    y: rows === 1 ? 50 : (row * 100) / (rows - 1),
    scaleX: 100 / width,
    scaleY: rows * 100,
    ratio: panorama(file) ? 3 : (sheetRatios[file] ?? 1.5) * rows * width,
  };
}
const aspect = (shot) => coordinates(shot).ratio;
// 图集只取当前画格。中心略为放大，免去等分时的相邻画面边缘。
function painting(shot) {
  const [file, , , , caption] = shot;
  const { x, y, scaleX, scaleY, ratio } = coordinates(shot);
  const folder = panorama(file) || file === 'vistas' ? '' : 'scenes/';
  return `<span class="art" role="img" aria-label="${caption}" style="--art:url('assets/${folder}${file}.png');--pos:${x}% ${y}%;--scale:${scaleX}% ${scaleY}%;--ratio:${ratio}"></span>`;
}

function glyphs(line) {
  const py = line.pinyin.trim().split(/\s+/);
  const groups = [];
  let row = [],
    prefix = '',
    k = 0;
  const end = () => {
    if (row.length) groups.push(row);
    row = [];
  };
  for (const ch of line.text) {
    if (han(ch)) {
      row.push({ ch, py: py[k++], prefix, suffix: '' });
      prefix = '';
    } else if ('“‘《（「『'.includes(ch)) {
      end();
      prefix += ch;
    } else {
      const last = row.at(-1) || groups.at(-1)?.at(-1);
      if (last) last.suffix += ch;
      else prefix += ch;
      end();
    }
  }
  end();
  return groups
    .map(
      (group) =>
        `<span class="clause">${group.map((g) => `<span class="syllable">${g.prefix}<ruby>${g.ch}<rt>${g.py}</rt></ruby>${g.suffix}</span>`).join('')}</span>`,
    )
    .join('');
}

function lineButton(line, index) {
  const selected = index === state.line;
  const meaning = `<span class="line-meaning">${line.translation}</span>`;
  return `<button class="line" data-action="line" data-value="${index}" aria-label="${line.text}"
    tabindex="${selected ? 0 : -1}" aria-pressed="${selected}">${glyphs(line)}${meaning}</button>`;
}

function article() {
  const w = currentWork(),
    entries = allLines(),
    parts = sections();
  page.innerHTML = `<header class="mast">
    <div class="mast-art ${panorama(w.cover[0]) ? 'panorama' : ''}" style="--crop:${w.coverHorizon ?? 50}%">${painting(w.cover)}</div>
    <h1>${w.title}<span class="seal">${w.genre}</span></h1>
    <p>${w.era}　·　${w.author}</p>
  </header>
  ${sectionNav(parts)}
  <div class="text">
    ${parts
      .map(([start, title], partIndex) => {
        const end = parts[partIndex + 1]?.[0] ?? entries.length;
        return `<section id="part-${start}" class="paragraph">
        <h2>${start === boundary() ? '附读' : pad(partIndex + 1)}<span></span>${title}</h2>
        ${entries
          .slice(start, end)
          .map((line, index) => lineButton(line, start + index))
          .join('')}
      </section>`;
      })
      .join('')}
    <footer>${action('top', '回到篇首')}
      ${state.work + 1 < works.length ? action('work', '下一篇 · ' + works[state.work + 1].title, '', state.work + 1) : ''}
    </footer>
  </div>`;
  syncSection();
}

function background() {
  const w = currentWork();
  $('#context').innerHTML = `<h2>${icon('feather')}创作背景</h2>
    <dl>${[
      ['person', '作者', w.author + ' · ' + w.era],
      ['calendar', '时间', w.time],
      ['pin', '地点', w.place],
    ]
      .map(([g, k, v]) => `<div><dt>${icon(g, 16)}<span>${k}</span></dt><dd>${v}</dd></div>`)
      .join('')}</dl>
    <p>${w.scene}</p>
    <details><summary>参考资料</summary>${w.sources.map((s) => `<p>${s.title}</p>`).join('')}</details>`;
}

function stepButtons() {
  const i = state.line,
    total = allLines().length;
  return `<div class="steps">
    ${action('step', '上一句', 'prev', -1, i === 0 ? 'disabled' : '')}
    <span>${pad(i + 1)} / ${pad(total)}</span>
    ${action('step', '下一句', 'next', 1, i === total - 1 ? 'disabled' : '')}</div>`;
}

// 仅预读相邻的画册，跨图集切句时也能立即看到画面。
const nearby = new Map();
function warmImages() {
  const shots = allLines().slice(Math.max(0, state.line - 1), state.line + 2);
  const files = new Set(shots.map((l) => l.picture[0]));
  for (const file of nearby.keys()) if (!files.has(file)) nearby.delete(file);
  for (const file of files) {
    if (nearby.has(file)) continue;
    const img = new Image();
    img.src = 'assets/scenes/' + file + '.png';
    nearby.set(file, img);
  }
}

function picture() {
  warmImages();
  const l = allLines()[state.line],
    shot = l.picture;
  $('#picture').style.setProperty('--frame', aspect(shot));
  $('#picture').innerHTML = `
    <button class="scene" data-action="zoom" title="放大画面" aria-label="放大画面 · ${shot[4]}">${painting(shot)}<i>${icon('expand')}</i></button>
    <div class="legend"><h2>${icon('landscape')}${shot[4]}</h2>${stepButtons()}</div>`;
  $('#explanation').innerHTML = `<div class="gloss"><h3>译意</h3><p>${l.translation}</p></div>
    <div class="gloss"><h3>赏析</h3><p>${l.note}</p></div>`;
  if (gallery.open) expanded();
}

function expanded() {
  const l = allLines()[state.line];
  gallery.style.setProperty('--frame', aspect(l.picture));
  $('#expanded').innerHTML = `<div class="wide">${painting(l.picture)}</div>
    <div class="legend"><h2></h2>${stepButtons()}</div>`;
  $('#verse').textContent = l.text;
  setVerse(!$('#verse').hidden);
  gallery.scrollTop = 0;
}

// 题图滚出视口后，段落栏停在卡片顶部。按它下面的可读高度定位句子。
function readingArea() {
  const top = page.getBoundingClientRect().top + page.clientTop;
  return { top: top + $('.section-nav').offsetHeight, bottom: top + page.clientHeight };
}

function reveal(placement = 'nearest') {
  const row = $('.line[aria-pressed=true]');
  if (!row) return;
  const r = row.getBoundingClientRect(),
    box = readingArea();
  if (placement === 'nearest' && r.top >= box.top + 8 && r.bottom <= box.bottom - 8) return;
  // 小窗口中译意可能另占一行，优先留出读完这一句所需的高度。
  const spare = Math.max(0, box.bottom - box.top - r.height);
  const offset = placement === 'start' ? Math.min(10, spare / 2) : spare * 0.38;
  page.scrollTop += r.top - box.top - offset;
}

function select(index, mode) {
  if (index < 0 || index >= allLines().length) return;
  const stepping = document.activeElement.closest('[data-action="step"]')?.dataset.value;
  const reading = document.activeElement.matches('.line');
  const previous = $('.line[aria-pressed=true]');
  previous.tabIndex = -1;
  previous.setAttribute('aria-pressed', 'false');
  state.line = index;
  const row = $('.line[data-value="' + index + '"]');
  row.tabIndex = 0;
  row.setAttribute('aria-pressed', 'true');
  syncSection();
  picture();
  notes.scrollTop = 0;
  if (mode === 'jump' && index === 0) page.scrollTop = 0;
  if (mode !== 'scroll') reveal(mode === 'jump' && index > 0 ? 'start' : 'nearest');
  if (reading) row.focus({ preventScroll: true });
  if (stepping) {
    const area = gallery.open ? gallery : notes;
    const next = area.querySelector(`[data-action="step"][data-value="${stepping}"]:enabled`);
    (next || area.querySelector('[data-action="step"]:enabled')).focus({ preventScroll: true });
  }
  if (mode === 'line' && stacked.matches && !state.focus) openGallery();
}

function openWork(index) {
  positions.set(state.work, state.line);
  state.work = index;
  state.line = positions.get(index) ?? 0;
  if (catalog.open) catalog.close();
  const w = currentWork();
  document.title = w.title + ' · ' + appName;
  layout();
  markWork();
  toolbar();
  article();
  background();
  picture();
  page.scrollTop = 0;
  notes.scrollTop = 0;
  if (state.line) reveal('center');
}

function openGallery() {
  expanded();
  setVerse(true);
  gallery.showModal();
}

function setVerse(visible) {
  $('#expanded h2').textContent = visible ? allLines()[state.line].picture[4] : currentWork().title;
  $('#verse').hidden = !visible;
  $('#toggle-verse').setAttribute('aria-expanded', visible);
  $('#toggle-verse').textContent = visible ? '隐藏原文' : '显示原文';
}

function control(action, value) {
  const n = Number(value);
  switch (action) {
    case 'work':
      return openWork(n);
    case 'line':
      return select(n, 'line');
    case 'step':
      return select(state.line + n, 'step');
    case 'part': {
      const menu = $('#section');
      const next = menu.options[menu.selectedIndex + n];
      if (next) select(Number(next.value), 'jump');
      return;
    }
    case 'top':
      return select(0, 'jump');
    case 'zoom':
      return openGallery();
    case 'toggle-verse':
      return setVerse($('#verse').hidden);
    case 'close':
      return gallery.close();
    case 'catalog':
      return openCatalog();
    case 'dismiss':
      return catalog.close();
    case 'move':
      return browseCards(n);
    case 'pinyin':
      state.pinyin = !state.pinyin;
      break;
    case 'meaning':
      if (state.focus) state.focusMeaning = !state.focusMeaning;
      else state.meaning = !state.meaning;
      break;
    case 'size':
      state.size = Math.max(0, Math.min(state.size + n, sizes.length - 1));
      break;
    case 'focus':
      state.focus = !state.focus;
      state.focusMeaning = false;
      break;
    default:
      return;
  }
  layout();
  toolbar();
  reveal();
  if (action === 'focus') revealWork();
  try {
    const { size, pinyin, meaning } = state;
    localStorage.setItem(storage, JSON.stringify({ size, pinyin, meaning }));
  } catch {}
}

document.addEventListener('click', (e) => {
  if (e.target === gallery || e.target === catalog) {
    const box = e.target.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      e.target.close();
    return;
  }
  const btn = e.target.closest('button[data-action]');
  if (!btn || btn.disabled) return;
  const { action, value } = btn.dataset;
  control(action, value);
  if (action === 'work') {
    page.focus({ preventScroll: true });
    return;
  }
  if (e.detail === 0 && !btn.isConnected && action !== 'step') {
    const area = gallery.open ? gallery : document;
    const next = [...area.querySelectorAll('button')].find(
      (el) =>
        el.dataset.action === action &&
        el.dataset.value === value &&
        !el.disabled &&
        el.getClientRects().length,
    );
    (next || (gallery.open ? $('.close') : page)).focus({ preventScroll: true });
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'section') {
    select(Number(e.target.value), 'jump');
    page.focus({ preventScroll: true });
  }
});
gallery.addEventListener('close', () => {
  if (!stacked.matches) $('.scene').focus({ preventScroll: true });
  else $('.line[aria-pressed=true]').focus({ preventScroll: true });
});
// 窗口缩窄时原句可能重新折行，先让选句完整可见，再处理滚动跟随。
window.addEventListener('resize', () => reveal());
// 正文滚动到当前句以外时，跟随新出现的段落。句子仍在视野内时保持选中。
page.addEventListener('scroll', () => {
  if (gallery.open) return;
  const box = readingArea();
  const at = $('.line[aria-pressed=true]').getBoundingClientRect();
  if (at.bottom > box.top && at.top < box.bottom) return;
  const rows = [...page.querySelectorAll('.line')];
  const next = rows.find((el) => el.getBoundingClientRect().top >= box.top - 4);
  if (next) select(Number(next.dataset.value), 'scroll');
});
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.target.matches('select') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') {
    if (!gallery.open && !catalog.open && state.focus) control('focus');
    return;
  }
  if (e.target.matches('.work-card')) {
    const list = e.target.parentElement;
    const columns = catalog.open ? getComputedStyle(list).gridTemplateColumns.split(' ').length : 1;
    const index = Number(e.target.dataset.value);
    const next = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index - columns,
      ArrowDown: index + columns,
      Home: 0,
      End: works.length - 1,
    }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      list.children[next]?.focus();
    }
    return;
  }
  if (catalog.open) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    select(state.line + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1), 'step');
  }
});
setupCards();
openWork(0);
