// The way into the 3D island (our walking game, the app route /walk). Three things on the error page lead there:
// the big picture card, the little door in the counter, and the button on the note. All of them open the game in a
// full-screen frame with a "stepping through the door" picture that hides the loading.
import { T } from './i18n.js';

const $ = s => document.querySelector(s);
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const buttons = [...document.querySelectorAll('[data-walk]')];
const card = $('#island'), door = $('#cat-door');
let frame = null, veil = null, opener = null, tipTimer = 0, failTimer = 0;

const TIMES = ['day', 'sunset', 'night'];
const isNight = () => root.classList.contains('night');
let time = isNight() ? 'night' : 'day', picked = false;

// ---- how far you got last time (the game writes this on the same device) ---------------------------------
export function paintProgress() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('kk-island')); } catch {}
  const line = $('#island-progress'); if (!line) return;
  line.hidden = !p;
  const go = $('#island-go');
  if (p) {
    const got = new Set(p.letters || []);
    line.textContent = T('island.best', {
      home: ['H', 'O', 'M', 'E'].map(l => (got.has(l) ? l : '·')).join(' '),
      k: p.kittens || 0, c: p.critters || 0,
    }) + (p.parcel ? ' · ' + T('island.parcel', { s: p.parcel }) : '');
  }
  if (go) { go.dataset.i18n = p ? 'island.again' : 'island.go'; go.textContent = T(go.dataset.i18n); }
}

// ---- the picture card: day, sunset and night, a little parallax, and a slow slideshow ----------------------
function show(t) {
  time = t; if (!card) return;
  for (const im of card.querySelectorAll('.island-pic')) {
    const on = im.dataset.time === t;
    if (on && !im.getAttribute('src')) im.src = im.dataset.src; // each picture loads only when it is wanted
    im.classList.toggle('on', on);
  }
  for (const b of card.querySelectorAll('.island-time')) b.setAttribute('aria-pressed', String(b.dataset.time === t));
}
if (card) {
  show(time);
  for (const b of card.querySelectorAll('.island-time')) b.addEventListener('click', () => { picked = true; show(b.dataset.time); });
  if (!reduced) {
    let seen = false;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 }).observe(card);
    setInterval(() => { if (seen && !picked && !frame && !document.hidden) show(TIMES[(TIMES.indexOf(time) + 1) % 3]); }, 5200);
    if (matchMedia('(pointer: fine)').matches) {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
        card.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
      }, { passive: true });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--px', 0); card.style.setProperty('--py', 0); });
    }
  }
  // the whole picture is a button too (the real button inside it is what keyboards and screen readers use)
  card.addEventListener('click', e => { if (!e.target.closest('button, a')) open(e, $('#island-go')); });
}

// ---- stepping through ---------------------------------------------------------------------------------------
const walkUrl = () => {
  const q = new URLSearchParams(location.search);
  return '/walk?p=' + encodeURIComponent(location.pathname) + (q.has('visit') ? '&visit=' + encodeURIComponent(q.get('visit')) : '') + '&lang=' + encodeURIComponent(root.lang || 'en');
};
// as soon as someone reaches for a door, start fetching the island, so it is (nearly) there when they click
let warmed = false;
function warm() {
  if (warmed || navigator.connection?.saveData) return; warmed = true;
  const l = document.createElement('link'); l.rel = 'prefetch'; l.href = walkUrl(); document.head.appendChild(l);
}

function makeVeil(x, y) {
  const v = document.createElement('div'); v.className = 'veil'; v.setAttribute('role', 'status');
  const pic = document.createElement('img'); pic.className = 'veil-pic'; pic.alt = ''; pic.src = `/img/world/${time}.webp`;
  const box = document.createElement('div'); box.className = 'veil-box';
  const h = document.createElement('p'); h.className = 'veil-title'; h.textContent = T('veil.title');
  const paws = document.createElement('p'); paws.className = 'veil-paws'; paws.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 6; i++) { const s = document.createElement('span'); s.textContent = '🐾'; s.style.animationDelay = i * .22 + 's'; paws.appendChild(s); }
  const tip = document.createElement('p'); tip.className = 'veil-tip hand';
  let n = Math.floor(Math.random() * 5);
  const next = () => { tip.textContent = T('veil.tip' + (1 + n++ % 5)); }; next();
  tipTimer = setInterval(next, 2600);
  const stay = document.createElement('button'); stay.type = 'button'; stay.className = 'btn ghost'; stay.textContent = T('veil.cancel'); stay.addEventListener('click', close);
  box.append(h, paws, tip, stay); v.append(pic, box);
  v.style.setProperty('--x', x + 'px'); v.style.setProperty('--y', y + 'px');
  return v;
}

function open(e, from) {
  if (frame) return;
  opener = from || (e && e.currentTarget) || null;
  const r = opener?.getBoundingClientRect();
  const byMouse = e && e.clientX > 0 && e.detail > 0;
  const x = byMouse ? e.clientX : r ? r.left + r.width / 2 : innerWidth / 2, y = byMouse ? e.clientY : r ? r.top + r.height / 2 : innerHeight / 2;
  veil = makeVeil(x, y); document.body.appendChild(veil);
  root.classList.add('kk-walking'); // the page behind rests while the walk is open
  document.body.style.overflow = 'hidden';
  // the frame starts once the picture has opened over the page (so the opening itself stays smooth)
  setTimeout(() => {
    if (!veil) return;
    frame = document.createElement('iframe');
    frame.id = 'kk-walk'; frame.title = T('island.frame'); frame.allow = 'microphone; autoplay; fullscreen'; frame.src = walkUrl();
    Object.assign(frame.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', border: '0', zIndex: '1000', background: '#fff1cb' });
    document.body.appendChild(frame);
    failTimer = setTimeout(arrived, 16000); // never keep anyone waiting at the door
  }, reduced ? 0 : 620);
  veil.querySelector('button').focus({ preventScroll: true });
}
function arrived() {
  clearTimeout(failTimer); clearInterval(tipTimer);
  if (!veil) return;
  const v = veil; veil = null;
  v.classList.add('gone'); setTimeout(() => v.remove(), reduced ? 0 : 600);
  frame?.contentWindow?.focus();
}
function close() {
  clearTimeout(failTimer); clearInterval(tipTimer);
  veil?.remove(); veil = null; frame?.remove(); frame = null;
  root.classList.remove('kk-walking'); document.body.style.overflow = '';
  paintProgress(); opener?.focus?.({ preventScroll: true });
}
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data) return;
  if (e.data.kk === 'close') close();
  if (e.data.kk === 'ready') arrived();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && veil) close(); });

for (const b of buttons) {
  b.hidden = false;
  b.addEventListener('click', e => { e.stopPropagation(); open(e, b); });
  b.addEventListener('pointerenter', warm); b.addEventListener('focus', warm);
}
card?.addEventListener('pointerenter', warm);
if (card) card.hidden = false;
paintProgress();
addEventListener('kk:lang', paintProgress);

// ---- a nudge: if nobody has touched anything for a while, Mochi gives the secret away -------------------------
let touched = false;
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { touched = true; }, { once: true, passive: true });
setTimeout(() => {
  if (frame || veil || !door) return;
  door.classList.add('nudge');
  if (!touched) dispatchEvent(new CustomEvent('kk:say', { detail: T('island.nudge') }));
}, 7000);
