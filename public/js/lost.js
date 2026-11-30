// The error page: a letter for a cat who moved out (adopted!), and Postmaster Mochi asleep on it.
// Everything it says is available in English, हिन्दी and 日本語 (see i18n.js).
import { SECTIONS, guess, search } from './routes.js';
import { catFromPath } from './catgen.js';
import { play, setSound, soundOn, tone } from './audio.js';
import { treatGame, yarnToy } from './play.js';
import { corkboard } from './board.js';
import { T, describe, getLang, homeLine, homeName, initLang, placeTitle, setLang } from './i18n.js';

const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const live = $('#live');
const say = msg => { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); };
// Mochi's speech bubble (the visible twin of the announcement) and a little burst at the spot that was touched
let bubbleTimer = 0;
function bubble(msg, ms = 2400) {
  const b = $('#bubble'); if (!b) return;
  b.textContent = msg; b.classList.add('show');
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.remove('show'), ms);
}
const burstXY = (x, y, kind, n) => window.kkFx?.burst(x, y, kind, n);
function burstAt(el, kind, n) {
  const r = el.getBoundingClientRect();
  window.kkFx?.burst(r.left + r.width / 2, r.top + r.height / 2, kind, n);
}

initLang();
const params = new URLSearchParams(location.search);
const path = location.pathname;
const cat = catFromPath(path);
const P = cat.pronoun;
const hour = new Date().getHours();
// Visit 1 is daytime; from the third lost visit the café is open late (night), as is any evening.
const visits = store.get('kk-lost-visits', 0) + 1; store.set('kk-lost-visits', visits);
const vParam = Number(params.get('visit'));
let night = params.get('time') ? params.get('time') === 'night' : (vParam >= 1 && vParam <= 3 ? vParam === 3 : (visits >= 3 || hour >= 20 || hour < 7));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const best = guess(path);
document.documentElement.classList.toggle('night', night);

let awake = false; // Mochi has been woken
let board = null; // the corkboard (made once the page text exists)

// --- Text: every word on the page, in the chosen language ------------------------------------------
const KEYS = { '/': 'home', '/menu': 'menu', '/cats': 'cats', '/visit': 'visit' };
function renderRoutes() {
  const stamps = $('#pc-stamps'); stamps.innerHTML = '';
  const guessed = best && !SECTIONS.some(s => s.path === best.u)
    ? [{ path: best.u, label: placeTitle(best), stamp: SECTIONS.find(s => best.u.startsWith(s.path) && s.path !== '/')?.stamp || SECTIONS[0].stamp, blurb: T('route.guess') }] : [];
  const real = SECTIONS.map(s => ({ ...s, label: T('nav.' + KEYS[s.path]), blurb: T('route.' + KEYS[s.path]) }));
  for (const r of [...guessed, ...real]) {
    const a = document.createElement('a'); a.className = 'route-stamp'; a.href = r.path;
    a.innerHTML = `<img src="${esc(r.stamp)}" alt=""><span>${esc(r.label)}</span><small>${esc(r.blurb)}</small>`;
    stamps.appendChild(a);
  }
}
function paintSound() {
  const snd = $('#sound');
  snd.setAttribute('aria-pressed', soundOn());
  snd.querySelector('img').src = soundOn() ? '/assets/ui/sound-on.svg' : '/assets/ui/sound-off.svg';
  snd.querySelector('span').textContent = T(soundOn() ? 'sound.on' : 'sound.off');
}
// The title is split into letters that hop out of the way of the pointer (screen readers get it whole).
function paintTitle(text) {
  const h = $('#cat-title'); h.textContent = ''; h.removeAttribute('aria-label');
  if (getLang() === 'ja') { h.textContent = text; return; } // Japanese has its own line-breaking rules: leave it whole
  h.setAttribute('aria-label', text);
  const seg = window.Intl?.Segmenter ? t => [...new Intl.Segmenter(getLang(), { granularity: 'grapheme' }).segment(t)].map(x => x.segment) : t => [...t];
  const words = text.split(' ');
  words.forEach((w, i) => {
    const word = document.createElement('span'); word.className = 'word'; word.setAttribute('aria-hidden', 'true');
    for (const c of seg(w)) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; word.appendChild(s); }
    if (i) h.append(' '); h.append(word);
  });
}
// Where were you headed? Suggestions at once (from the broken address), and as you type.
function paintFinder() {
  const q = $('#finder-q').value.trim(), list = $('#finder-list');
  const found = q ? search(q, 5) : search(decodeURI(path).replace(/[/._-]+/g, ' '), 3);
  const show = found.length || q ? found : SECTIONS.map(x => ({ u: x.path, t: T('nav.' + KEYS[x.path]), hi: T('nav.' + KEYS[x.path]), ja: T('nav.' + KEYS[x.path]) }));
  list.textContent = '';
  for (const p of show) { const li = document.createElement('li'), a = document.createElement('a'); a.href = p.u; a.textContent = placeTitle(p); li.appendChild(a); list.appendChild(li); }
  $('#finder-status').textContent = q ? (found.length ? '' : T('search.none')) : '';
}
function renderText() {
  const lang = getLang();
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = T(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', T(el.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = T(el.dataset.i18nPh); });
  document.querySelectorAll('.lang').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));

  paintTitle(T('title', { name: cat.name }));
  $('#lost-body').innerHTML = T('body', { She: T(P.sub === 'she' ? 'sub.she' : 'sub.he'), path: `<code>${esc(decodeURI(path))}</code>` });
  document.title = T('doc.title', { name: cat.name });
  if (best && best.u !== '/') { const g = $('#guess'); g.hidden = false; g.querySelector('a').href = best.u; g.querySelector('a').textContent = placeTitle(best); }
  $('#hot-mochi').setAttribute('aria-label', T(awake ? 'hot.mochiAgain' : 'hot.mochi'));
  for (const k of EXTRA) hot[k]?.setAttribute('aria-label', T('hot.' + k));
  paintFinds();
  board?.render();
  paintFinder();
  dispatchEvent(new Event('kk:lang'));

  // the postcard
  $('#pc-title').textContent = T('pc.title', { name: cat.name });
  const desc = describe(cat.traits);
  const msgs = [homeLine(cat.home), T('pc.home2', { home: homeName(cat.home) })];
  $('#pc-body').textContent = msgs[cat.seed % 2];
  $('#pc-love').textContent = T('pc.love', { name: cat.name, desc });
  $('#pc-alt').textContent = T('pc.alt', { name: cat.name, desc, home: homeName(cat.home) });
  $('#pc-try').textContent = best && best.u !== '/' ? T('pc.try1', { t: placeTitle(best) }) : T('pc.try0');
  $('#flip').textContent = $('#postcard-card').classList.contains('show-front') ? T('pc.flip') : T('pc.front');
  renderRoutes();
  paintSound();
  $('#search').dispatchEvent(new Event('input')); // refresh results and their status line
}

// --- First frame: plain words + a way home, no interaction needed ------------------------------------
$('#night-line').hidden = !night;
if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) {
  const b = $('#back'); b.hidden = false; b.addEventListener('click', () => history.back());
}

// Remember every cat met on this device (for the parade).
const met = store.get('kk-cats', []);
if (!met.some(c => c.key === cat.key)) { met.push({ key: cat.key, name: cat.name }); store.set('kk-cats', met.slice(-12)); }

// --- Postcard: flip, and the address line is a search box ----------------------------------------------
function syncPostcardInert() {
  const pc = $('#postcard'), flip = $('#flip'), cardEl = $('#postcard-card');
  const front = cardEl?.querySelector('.pc-front'), back = cardEl?.querySelector('.pc-back');
  if (!front || !back) return;
  const flipping = !pc.hidden && flip && getComputedStyle(flip).display !== 'none';
  const showFront = cardEl.classList.contains('show-front');
  front.inert = flipping && !showFront;
  back.inert = flipping && showFront;
}
addEventListener('resize', syncPostcardInert, { passive: true });
$('#flip').addEventListener('click', () => {
  const pc = $('#postcard-card'); pc.classList.toggle('show-front');
  $('#flip').textContent = pc.classList.contains('show-front') ? T('pc.flip') : T('pc.front');
  syncPostcardInert();
  play('rustle', .4);
});
const results = $('#search-results');
$('#search').addEventListener('input', () => {
  const q = $('#search').value;
  const found = search(q, 5);
  results.innerHTML = '';
  for (const p of found) { const li = document.createElement('li'); li.innerHTML = `<a href="${esc(p.u)}">${esc(placeTitle(p))}</a>`; results.appendChild(li); }
  $('#search-status').textContent = q.trim() ? (found.length ? (found.length === 1 ? T('search.one') : T('search.many', { n: found.length })) : T('search.none')) : '';
});
$('#search-form').addEventListener('submit', e => { e.preventDefault(); const a = results.querySelector('a'); if (a) location.href = a.href; });

$('#finder-q').addEventListener('input', paintFinder);
$('#finder').addEventListener('submit', e => { e.preventDefault(); const a = $('#finder-list a'); if (a) location.href = a.href; });
$('#cat-title').addEventListener('pointerover', e => {
  const c = e.target.closest('.ch'); if (!c || reduced) return;
  c.classList.add('hop'); setTimeout(() => c.classList.remove('hop'), 420);
});
// The rubber stamp: thunk a postmark anywhere on the letter
let stamped = 0;
$('#stamper').addEventListener('click', () => {
  const note = $('#note'), im = new Image(88, 88); im.src = '/assets/mail/postmark.svg'; im.alt = ''; im.className = 'inked';
  im.style.left = 4 + Math.random() * 66 + '%'; im.style.top = 16 + Math.random() * 70 + '%'; im.style.rotate = Math.round(Math.random() * 70 - 35) + 'deg';
  const old = note.querySelectorAll('.inked'); if (old.length > 8) old[0].remove();
  note.prepend(im); play('thunk', .5); say(T('say.stamp')); find('stamp');
  if (++stamped % 4 === 0) { const r = note.getBoundingClientRect(); burstXY(r.left + r.width / 2, r.top + 90, 'mix', 14); }
});
addEventListener('kk:say', e => { bubble(e.detail, 5200); say(e.detail); });

// --- Sound toggle (silent until you turn it on) --------------------------------------------------------
$('#sound').addEventListener('click', () => { setSound(!soundOn()); paintSound(); play('ding', .4); });

// --- Language switcher ---------------------------------------------------------------------------------
const langBox = $('.langs'); langBox.hidden = false; // hidden until the script runs, so it never shows without working
for (const b of langBox.querySelectorAll('.lang')) {
  b.addEventListener('click', () => { setLang(b.dataset.lang); renderText(); });
}

// --- The 3D counter ------------------------------------------------------------------------------------
// Everything on the counter is touched directly (no buttons beside it): each spot is a real, focusable
// button laid invisibly over its place in the 3D scene, so mouse, touch, keyboard and screen readers all work.
let scene = null, opened = false, rings = 0;
const stageEl = $('#stage');
const hot = { mochi: $('#hot-mochi'), bell: $('#hot-bell'), envelope: $('#hot-letter') };
const EXTRA = ['window', 'kettle', 'statue', 'cake', 'display', 'cups'];
for (const k of EXTRA) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'hot'; b.id = 'hot-' + k;
  stageEl.appendChild(b); hot[k] = b;
}
const lastPos = {};
function place(rects) {
  for (const k in rects) {
    const el = hot[k]; if (!el) continue;
    const r = rects[k], s = Math.max(44, r.r * 2), key = Math.round(r.x) + ',' + Math.round(r.y) + ',' + Math.round(s);
    if (lastPos[k] === key) continue; // only touch the page when something moved
    lastPos[k] = key;
    el.style.transform = `translate(${r.x - s / 2}px, ${r.y - s / 2}px)`; el.style.width = el.style.height = s + 'px';
  }
}

// Counter finds: a little collection game. Touch everything and Mochi calls the parade.
const FINDS = ['mochi', 'bell', 'letter', 'kettle', 'statue', 'cake', 'display', 'window', 'cups', 'yarn', 'board', 'stamp'];
const FIND_COLORS = ['#ff8fa8', '#ffb86b', '#ffd95e', '#8fe3b0', '#7fd0ff', '#b79cff', '#ff9ee0', '#ff7f6e', '#a0e86f', '#ff9a3c', '#58c4dd', '#e07ab0'];
const found = new Set(store.get('kk-finds', []).filter(k => FINDS.includes(k)));
function paintFinds() {
  const box = $('#finds'); if (!box) return;
  box.textContent = '';
  FINDS.forEach((k, i) => { const d = document.createElement('span'); d.className = 'find-dot' + (found.has(k) ? ' on' : ''); d.style.setProperty('--c', FIND_COLORS[i]); d.setAttribute('aria-hidden', 'true'); box.appendChild(d); });
  const t = document.createElement('span'); t.textContent = T('finds', { n: found.size, total: FINDS.length }); box.appendChild(t);
  for (const k of FINDS) (k === 'letter' ? hot.envelope : hot[k])?.classList.toggle('used', found.has(k));
}
function find(k) {
  if (found.has(k)) return;
  found.add(k); store.set('kk-finds', [...found]); paintFinds();
  if (found.size === FINDS.length) {
    say(T('finds.done')); bubble(T('finds.done')); window.kkFx?.burst(innerWidth / 2, innerHeight / 3, 'mix', 26);
    setTimeout(parade, 1000);
  }
}

async function pet() {
  if (!scene) return fallbackPet();
  const was = scene.state;
  const r = await scene.pet();
  find('mochi'); burstAt(hot.mochi, 'hearts', 10);
  if (r === 'woke' && was === 'asleep') { play('purr', .5); say(T('say.woke')); bubble(T('bub.woke')); awake = true; hot.mochi.setAttribute('aria-label', T('hot.mochiAgain')); hot.envelope.hidden = false; }
  else if (r === 'purr') { play('purr', .5); const k = 'say.purr' + (1 + Math.floor(Math.random() * 3)); say(T(k)); bubble(T(k)); }
}
async function openLetter() {
  find('letter');
  if (opened) { showPostcard(); return; }
  opened = true; burstAt(hot.envelope.hidden ? hot.mochi : hot.envelope, 'sparkle', 12); bubble(T('bub.letter')); play('rustle', .5);
  // the postcard pops up while the envelope is still opening (it does not wait for the whole animation)
  if (scene) await Promise.race([scene.openLetter(), new Promise(r => setTimeout(r, 700))]); else fallbackPet();
  showPostcard();
}
// The postcard is a small dialog over the page: it is pre-drawn while the browser is idle, so opening is instant.
function ensurePostcardImage() {
  const img = $('#pc-img'); if (img.getAttribute('src')) return;
  try { img.src = window.__snap ? window.__snap() : '/assets/finale/postcard-front.svg'; } catch { img.src = '/assets/finale/postcard-front.svg'; }
}
let lastFocus = null;
function showPostcard() {
  const pc = $('#postcard'); if (!pc.hidden) return;
  lastFocus = document.activeElement; ensurePostcardImage();
  pc.hidden = false; document.body.style.overflow = 'hidden';
  syncPostcardInert();
  say(T('say.postcard', { name: cat.name, pos: T(P.sub === 'she' ? 'pos.she' : 'pos.he') }));
  $('#pc-title').focus({ preventScroll: true });
}
function closePostcard() {
  const pc = $('#postcard'); if (pc.hidden) return;
  pc.hidden = true; document.body.style.overflow = '';
  syncPostcardInert();
  const back = lastFocus && lastFocus !== document.body && document.contains(lastFocus) && !lastFocus.hidden ? lastFocus : (hot.envelope.hidden ? hot.mochi : hot.envelope);
  back.focus?.({ preventScroll: true });
}
$('#pc-close').addEventListener('click', closePostcard);
$('#postcard').addEventListener('click', e => { if (e.target === $('#postcard')) closePostcard(); }); // click outside the card
addEventListener('keydown', e => {
  const pc = $('#postcard'); if (pc.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); closePostcard(); return; }
  if (e.key !== 'Tab') return;
  const f = [...pc.querySelectorAll('a[href], button, input')].filter(el => el.offsetParent !== null && !el.closest('[inert]')); // keep Tab inside the visible face
  if (!f.length) return;
  const first = f[0], end = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === $('#pc-title'))) { e.preventDefault(); end.focus(); }
  else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
});

function ring() {
  scene?.ringBell(); play('ding', .5); rings++; find('bell');
  const msg = rings < 4 ? T('say.ding') : T('say.dingMany');
  say(msg); bubble(msg); burstAt(hot.bell, 'notes', 8);
  if (rings === 4) { rings = 0; parade(); } // four rings open the Night Shift
}
// More to touch: the kettle, the statue, the cake, the pastry case and the window
const TOUCH = {
  kettle: { line: () => T('bub.kettle'), fx: ['steam', 7], snd: ['ding', .3] },
  statue: { line: () => T(Math.random() < .5 ? 'bub.statue1' : 'bub.statue2'), fx: ['sparkle', 8], snd: ['thunk', .4] },
  cake: { line: () => T(Math.random() < .5 ? 'bub.cake' : 'bub.cake2'), fx: ['hearts', 8], snd: ['purr', .3] },
};
for (const k of Object.keys(TOUCH)) {
  hot[k].addEventListener('click', () => {
    const t = TOUCH[k], msg = t.line();
    find(k); bubble(msg); say(msg); burstAt(hot[k], t.fx[0], t.fx[1]); play(t.snd[0], t.snd[1]); scene?.react();
  });
}
// The pastry case starts a little game: catch the treats Mochi loves
let game = null;
hot.display.addEventListener('click', () => {
  game ||= treatGame({ stage: stageEl, T, say, bubble, find, burstXY, getScene: () => scene, store, play, reduced });
  if (game.active) return;
  burstAt(hot.display, 'mix', 9); play('rustle', .4); game.start();
});
// The teacups play a little music-box song, one note per tap
const SONG = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 880, 783.99];
let cupNote = 0;
hot.cups.addEventListener('click', () => {
  tone(SONG[cupNote++ % SONG.length]); find('cups'); burstAt(hot.cups, 'notes', 5); scene?.react();
  if (cupNote === 1 || cupNote % 8 === 0) { const m = T(soundOn() ? 'bub.cups' : 'bub.cupsMute'); bubble(m); say(m); }
});
function toggleNight() { // the window: day <-> night, live
  night = !night; document.documentElement.classList.toggle('night', night);
  $('#night-line').hidden = !night; scene?.setNight(night); find('window');
  const msg = T(night ? 'bub.win.night' : 'bub.win.day');
  bubble(msg); say(msg); burstAt(hot.window, 'sparkle', 12); play('chord', .35); if (night) window.kkFx?.shoot();
}
hot.window.addEventListener('click', toggleNight);

let parading = false;
async function parade() {
  if (parading) return; parading = true; setTimeout(() => parading = false, 6000);
  const mine = store.get('kk-cats', []);
  const list = mine.map(c => catFromPath(c.key).traits);
  if (scene) scene.parade(list.length ? list : [cat.traits]);
  play('chord', .5);
  const n = list.length || 1;
  say(n === 1 ? T('say.parade1') : T('say.paradeN', { n }));
  const note = $('#parade-note'); note.hidden = false; note.textContent = T('parade.note', { names: (mine.length ? mine : [{ name: cat.name }]).map(c => c.name).join(', ') });
  window.kkFx?.burst(innerWidth / 2, innerHeight / 2, 'mix', 20);
}
let typed = '';
addEventListener('keydown', e => {
  if (e.target?.closest?.('input, textarea')) return;
  typed = (typed + e.key.toLowerCase()).slice(-4);
  if (typed === 'meow' || typed.endsWith('404')) parade(); // type 404 (or meow) for the Night Shift
});

hot.mochi.addEventListener('click', pet);
hot.envelope.addEventListener('click', openLetter);
hot.bell.addEventListener('click', ring);

// Without WebGL the hand-drawn Mochi stands in, and one plain button opens the letter.
const fb = $('#scene-fallback');
function fallbackPet() { fb.src = '/assets/characters/mochi/mochi-sitting.svg'; awake = true; say(T('say.wakeFallback')); bubble(T('bub.woke')); }
function noThreeD() {
  stageEl.classList.add('no3d');
  for (const el of document.querySelectorAll('.playbar')) el.hidden = true;
  const b = $('#open-fallback'); b.hidden = false; b.addEventListener('click', openLetter);
}

function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

renderText();
board = corkboard({ T, store, find, say, play, burstXY, catName: cat.name, path });

(async () => {
  if (!webglOK()) { noThreeD(); return; }
  try {
    await document.fonts.ready;
    // the words and the way home are painted first; the 3D counter starts when the browser has a moment
    await new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 900 }) : setTimeout(r, 60)));
    const mod = await import('./scene3d.js');
    scene = await mod.createScene($('#scene'), { night, reduced, name: cat.name, onFrame: place });
    window.__snap = () => mod.snapshotCat(cat.traits, cat.home);
    stageEl.classList.add('ready');
    yarnToy({ stage: stageEl, T, getScene: () => scene, find, bubble, play, reduced });
    if (reduced) { await scene.pet(); awake = true; hot.envelope.hidden = false; await scene.openLetter(); opened = true; }
    scene.ready.then(() => {
      stageEl.classList.add('loaded');
      (window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => { try { ensurePostcardImage(); } catch {} }, { timeout: 4000 });
    });
  } catch (err) {
    noThreeD();
  }
})();

// --- A note for anyone who opens DevTools --------------------------------------------------------------
console.info(
  '%c📮 Postmaster Mochi, Kettle & Kitten\n%cDear curious person,\nThe address %s has moved out (it was adopted; %s is very happy). Nothing is broken on your side.\nPsst: ring the counter bell four times, or type 404, and every cat you have met will pad across the counter.\nThe real post goes to / , /menu , /cats and /visit.\n— M. (mrrp)',
  'font:700 15px/1.4 Georgia,serif;color:#592a35;background:#fff1cb;padding:4px 8px;border-radius:6px',
  'font:13px/1.5 system-ui,sans-serif;color:#592a35',
  path, cat.name,
);

// --- Works offline: a tiny service worker keeps this page, its art and the café's pages ----------------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); }, { once: true });
}
