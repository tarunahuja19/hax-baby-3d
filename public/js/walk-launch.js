// The way into the 3D island (our walking game, the app route /walk). Three things on the error page lead there:
// the big picture card, the little door in the counter, and the button on the note. All of them open the game in a
// full-screen frame with a "stepping through the door" picture that hides the loading.
import { T } from './i18n.js';

const $ = s => document.querySelector(s);
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const buttons = [...document.querySelectorAll('[data-walk]')];
const door = $('#cat-door');
const card = null;
let frame = null, veil = null, opener = null, tipTimer = 0, failTimer = 0;

// What the island will look like: the visitor's own choice, or else what this visit brings (1st day, 2nd sunset, then
// night: the same rule the game uses). What the card shows is always what opens.
function natural() {
  const v = Number(new URLSearchParams(location.search).get('visit'));
  let n = v >= 1 && v <= 3 ? v : 1;
  if (n !== v) { try { n = (JSON.parse(localStorage.getItem('kk.memory.v1'))?.visits || 0) + 1; } catch {} }
  return n >= 3 ? 'night' : n === 2 ? 'sunset' : 'day';
}
let time = natural();

// ---- how far you got last time (the game writes this on the same device) ---------------------------------
export function paintProgress() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('kk-island')); } catch {}
  const line = $('#island-progress'); if (!line) return;
  line.hidden = !p;
  const go = $('#island-go');
  line.textContent = '';
  if (p) {
    const got = new Set(p.letters || []);
    const add = (cls, text, aria) => { const x = document.createElement('span'); x.className = cls; x.textContent = text; if (aria) x.setAttribute('aria-label', aria); line.appendChild(x); };
    add('ip-label', T('island.last'));
    const tiles = document.createElement('span'); tiles.className = 'ip-tiles'; tiles.setAttribute('role', 'img'); tiles.setAttribute('aria-label', 'HOME: ' + got.size + '/4');
    for (const l of 'HOME') { const t = document.createElement('i'); t.textContent = l; if (got.has(l)) t.className = 'got'; tiles.appendChild(t); }
    line.appendChild(tiles);
    add('ip-chip', '🐱 ' + (p.kittens || 0) + '/3', T('island.f2') + ' ' + (p.kittens || 0) + '/3');
    add('ip-chip', '🦋 ' + (p.critters || 0) + '/6', T('island.f3') + ' ' + (p.critters || 0) + '/6');
    if (p.parcel) add('ip-chip', T('island.parcel', { s: p.parcel }));
  }
  if (go) { go.dataset.i18n = p ? 'island.again' : 'island.go'; go.textContent = T(go.dataset.i18n); }
}

// ---- the picture card: day, sunset and night, and a little parallax ----------------------
function show(t) {
  time = t; if (!card) return;
  for (const im of card.querySelectorAll('.island-pic')) {
    const on = im.dataset.time === t;
    if (on && !im.getAttribute('src')) im.src = im.dataset.src; // each picture loads only when it is wanted
    im.classList.toggle('on', on);
  }
  for (const b of card.querySelectorAll('.island-time')) b.setAttribute('aria-pressed', String(b.dataset.time === t));
  card.dataset.time = t;
  document.querySelector('#cat-door .cat-door-in')?.style.setProperty('background-image', `url(/img/world/${t}.webp)`);
}
if (card) {
  show(time);
  for (const b of card.querySelectorAll('.island-time')) b.addEventListener('click', () => show(b.dataset.time));
  if (!reduced) {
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
let warmed = '';
function warm() {
  if (warmed === walkUrl() || navigator.connection?.saveData) return; warmed = walkUrl();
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

function setBgInert(on) {
  for (const el of document.querySelectorAll('.skip, .site-header, .awning, #main, .site-footer')) el.inert = on;
}

function open(e, from) {
  if (frame) return;
  opener = from || (e && e.currentTarget) || null;
  const r = opener?.getBoundingClientRect();
  const byMouse = e && e.clientX > 0 && e.detail > 0;
  const x = byMouse ? e.clientX : r ? r.left + r.width / 2 : innerWidth / 2, y = byMouse ? e.clientY : r ? r.top + r.height / 2 : innerHeight / 2;
  setBgInert(true);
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
  setBgInert(false);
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
