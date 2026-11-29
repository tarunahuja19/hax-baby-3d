// The error page: a letter for a cat who moved out (adopted!), and Postmaster Mochi asleep on it.
// Everything it says is available in English, हिन्दी and 日本語 (see i18n.js).
import { SECTIONS, guess, search } from './routes.js';
import { catFromPath } from './catgen.js';
import { play, setSound, soundOn } from './audio.js';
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
function bubble(msg) {
  const b = $('#bubble'); if (!b) return;
  b.textContent = msg; b.classList.add('show');
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.remove('show'), 2400);
}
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
const night = params.get('time') ? params.get('time') === 'night' : (visits >= 3 || hour >= 20 || hour < 7);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const best = guess(path);
document.documentElement.classList.toggle('night', night);

let awake = false; // Mochi has been woken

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
function renderPunch() {
  const punch = $('#punch-slots');
  punch.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const li = document.createElement('li'); li.className = 'slot' + (i < Math.min(visits, 5) ? ' stamped' : '');
    li.innerHTML = i < visits ? '<img src="/assets/mail/paw-stamp.svg" alt="">' : '';
    punch.appendChild(li);
  }
  punch.setAttribute('aria-label', T('punch.aria', { n: Math.min(visits, 5) }));
  $('#punch-msg').textContent = visits === 1 ? T('punch.m1') : visits === 2 ? T('punch.m2') : visits < 5 ? T('punch.m3') : T('punch.m5');
}
function paintSound() {
  const snd = $('#sound');
  snd.setAttribute('aria-pressed', soundOn());
  snd.querySelector('img').src = soundOn() ? '/assets/ui/sound-on.svg' : '/assets/ui/sound-off.svg';
  snd.querySelector('span').textContent = T(soundOn() ? 'sound.on' : 'sound.off');
}
function renderText() {
  const lang = getLang();
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = T(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', T(el.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = T(el.dataset.i18nPh); });
  document.querySelectorAll('.lang').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));

  $('#cat-title').textContent = T('title', { name: cat.name });
  $('#lost-body').innerHTML = T('body', { She: T(P.sub === 'she' ? 'sub.she' : 'sub.he'), path: `<code>${esc(decodeURI(path))}</code>` });
  document.title = T('doc.title', { name: cat.name });
  if (best && best.u !== '/') { const g = $('#guess'); g.hidden = false; g.querySelector('a').href = best.u; g.querySelector('a').textContent = placeTitle(best); }
  $('#hot-mochi').setAttribute('aria-label', T(awake ? 'hot.mochiAgain' : 'hot.mochi'));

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
  renderPunch();
  paintSound();
  $('#search').dispatchEvent(new Event('input')); // refresh results and their status line
}

// --- First frame: plain words + a way home, no interaction needed ------------------------------------
if (night) $('#night-line').hidden = false;
if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) {
  const b = $('#back'); b.hidden = false; b.addEventListener('click', () => history.back());
}

// Remember every cat met on this device (for the parade).
const met = store.get('kk-cats', []);
if (!met.some(c => c.key === cat.key)) { met.push({ key: cat.key, name: cat.name }); store.set('kk-cats', met.slice(-12)); }
if (visits >= 3) $('#punch').classList.add('regular');

// --- Postcard: flip, and the address line is a search box ----------------------------------------------
$('#flip').addEventListener('click', () => {
  const pc = $('#postcard-card'); pc.classList.toggle('show-front');
  $('#flip').textContent = pc.classList.contains('show-front') ? T('pc.flip') : T('pc.front');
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

// --- Sound toggle (silent until you turn it on) --------------------------------------------------------
$('#sound').addEventListener('click', () => { setSound(!soundOn()); paintSound(); play('ding', .4); });

// --- Language switcher ---------------------------------------------------------------------------------
const langBox = $('.langs'); langBox.hidden = false; // hidden until the script runs, so it never shows without working
for (const b of langBox.querySelectorAll('.lang')) {
  b.addEventListener('click', () => { setLang(b.dataset.lang); renderText(); });
}

// --- The 3D counter ------------------------------------------------------------------------------------
let scene = null, opened = false, rings = 0;
const hot = { mochi: $('#hot-mochi'), bell: $('#hot-bell'), envelope: $('#hot-letter') };
function place({ mochi, bell, envelope }) {
  for (const [k, r] of Object.entries({ mochi, bell, envelope })) {
    const el = hot[k]; const s = Math.max(44, r.r * 2);
    el.style.transform = `translate(${r.x - s / 2}px, ${r.y - s / 2}px)`; el.style.width = el.style.height = s + 'px';
  }
}

async function pet() {
  if (!scene) return fallbackPet();
  const was = scene.state;
  const r = await scene.pet();
  hot.mochi.classList.add('used'); burstAt(hot.mochi, 'hearts', 10);
  if (r === 'woke' && was === 'asleep') { play('purr', .5); say(T('say.woke')); bubble(T('bub.woke')); awake = true; $('#hot-mochi').setAttribute('aria-label', T('hot.mochiAgain')); hot.envelope.hidden = false; }
  else if (r === 'purr') { play('purr', .5); const k = 'say.purr' + (1 + Math.floor(Math.random() * 3)); say(T(k)); bubble(T(k)); }
}
async function openLetter() {
  if (opened) { $('#postcard').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); return; }
  opened = true; burstAt(hot.envelope.hidden ? hot.mochi : hot.envelope, 'sparkle', 12); bubble(T('bub.letter'));
  if (scene) await scene.openLetter(); else fallbackPet();
  play('rustle', .5);
  showPostcard(true);
}
function showPostcard(focus) {
  const pc = $('#postcard'); pc.hidden = false;
  const img = $('#pc-img'); if (!img.getAttribute('src')) img.src = window.__snap ? window.__snap() : '/assets/finale/postcard-front.svg';
  say(T('say.postcard', { name: cat.name, pos: T(P.sub === 'she' ? 'pos.she' : 'pos.he') }));
  if (focus) { pc.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); $('#pc-title').focus({ preventScroll: true }); }
}
function ring() {
  scene?.ringBell(); play('ding', .5); rings++;
  say(rings < 4 ? T('say.ding') : T('say.dingMany')); bubble(rings < 4 ? T('say.ding') : T('say.dingMany')); burstAt(hot.bell, 'notes', 8);
  if (rings === 4) { rings = 0; parade(); } // four rings open the Night Shift
}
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
}
let typed = '';
addEventListener('keydown', e => {
  if (e.target?.closest?.('input, textarea')) return;
  typed = (typed + e.key.toLowerCase()).slice(-4);
  if (typed === 'meow' || typed.endsWith('404')) parade(); // type 404 (or meow) for the Night Shift
});

hot.mochi.addEventListener('click', pet); $('#pet-btn').addEventListener('click', pet);
hot.envelope.addEventListener('click', openLetter); $('#open-btn').addEventListener('click', openLetter);
hot.bell.addEventListener('click', ring); $('#bell-btn').addEventListener('click', ring);

// Without WebGL the hand-drawn Mochi stands in.
const fb = $('#scene-fallback');
function fallbackPet() { fb.src = '/assets/characters/mochi/mochi-sitting.svg'; awake = true; hot.envelope.hidden = false; say(T('say.wakeFallback')); bubble(T('bub.woke')); burstAt(hot.mochi, 'hearts', 10); hot.mochi.classList.add('used'); }

function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

renderText();

(async () => {
  if (!webglOK()) { $('#stage').classList.add('no3d'); if (reduced) { fallbackPet(); opened = true; showPostcard(false); } return; }
  try {
    await document.fonts.ready;
    const mod = await import('./scene3d.js');
    scene = await mod.createScene($('#scene'), { night, reduced, name: cat.name, onFrame: place });
    window.__snap = () => mod.snapshotCat(cat.traits, cat.home);
    $('#stage').classList.add('ready');
    if (reduced) { await scene.pet(); awake = true; hot.envelope.hidden = false; await scene.openLetter(); opened = true; showPostcard(false); }
    scene.ready.then(() => $('#stage').classList.add('loaded'));
  } catch (err) {
    $('#stage').classList.add('no3d');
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
