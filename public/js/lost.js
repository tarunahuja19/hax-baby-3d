// The 404 page: a letter for a cat who moved out (adopted!), and Postmaster Mochi asleep on it.
import { SECTIONS, guess, search } from './routes.js';
import { catFromPath, describe } from './catgen.js';
import { play, setSound, soundOn } from './audio.js';

const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const live = $('#live');
const say = msg => { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); };

const params = new URLSearchParams(location.search);
const path = location.pathname;
const cat = catFromPath(path);
const P = cat.pronoun;
const hour = new Date().getHours();
const night = params.get('time') ? params.get('time') === 'night' : (hour >= 20 || hour < 7);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const best = guess(path);
document.documentElement.classList.toggle('night', night);

// --- First frame: plain words + a way home, no interaction needed ------------------------------
$('#cat-name').textContent = cat.name;
$('#lost-path').textContent = decodeURI(path);
$('#pronoun').textContent = P.sub[0].toUpperCase() + P.sub.slice(1);
document.title = `${cat.name} moved out · Kettle & Kitten`;
if (night) $('#night-line').hidden = false;
if (best && best.u !== '/') { const g = $('#guess'); g.hidden = false; g.querySelector('a').href = best.u; g.querySelector('a').textContent = best.t; }
if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) {
  const b = $('#back'); b.hidden = false; b.addEventListener('click', () => history.back());
}

// --- Lost & Found punch card: one paw per lost visit -----------------------------------------
const visits = store.get('kk-lost-visits', 0) + 1; store.set('kk-lost-visits', visits);
const punch = $('#punch-slots');
for (let i = 0; i < 5; i++) {
  const li = document.createElement('li'); li.className = 'slot' + (i < Math.min(visits, 5) ? ' stamped' : '');
  li.innerHTML = i < visits ? '<img src="/assets/mail/paw-stamp.svg" alt="">' : '';
  punch.appendChild(li);
}
punch.setAttribute('aria-label', `${Math.min(visits, 5)} of 5 paws stamped`);
$('#punch-msg').textContent = visits === 1 ? 'First time lost? Mochi stamped your card.'
  : visits === 2 ? 'Back again! Two paws. Mochi opened one eye.'
  : visits < 5 ? 'You again? You\'re a regular now. ★ Lost Regular' : 'Five paws! Honorary postal cat. Mochi saves you the sunny stool.';
if (visits >= 3) $('#punch').classList.add('regular');

// Remember every cat met on this device (for the parade).
const met = store.get('kk-cats', []);
if (!met.some(c => c.key === cat.key)) { met.push({ key: cat.key, name: cat.name }); store.set('kk-cats', met.slice(-12)); }

// --- Postcard ---------------------------------------------------------------------------------
const msgs = [cat.home.line, `I have a ${cat.home.id} now and a human who says my name in a silly voice.`];
$('#pc-name').textContent = cat.name;
$('#pc-body').textContent = msgs[cat.seed % 2];
$('#pc-who').textContent = `${cat.name}, ${describe(cat.traits)}`;
$('#pc-alt').textContent = `${cat.name}, ${describe(cat.traits)}, sitting on a cushion in a ${cat.home.id}.`;
$('#pc-try').textContent = best && best.u !== '/' ? `Looking for the ${best.t}? It's right here →` : 'Looking for something? Try one of these →';
const stamps = $('#pc-stamps');
const routes = [...(best && !SECTIONS.some(s => s.path === best.u) ? [{ path: best.u, label: best.t, stamp: SECTIONS.find(s => best.u.startsWith(s.path) && s.path !== '/')?.stamp || SECTIONS[0].stamp, blurb: 'best guess' }] : []), ...SECTIONS];
for (const r of routes) {
  const a = document.createElement('a'); a.className = 'route-stamp'; a.href = r.path;
  a.innerHTML = `<img src="${r.stamp}" alt=""><span>${r.label}</span><small>${r.blurb}</small>`;
  stamps.appendChild(a);
}
$('#flip').addEventListener('click', () => {
  const pc = $('#postcard-card'); const front = pc.classList.toggle('show-front');
  $('#flip').textContent = front ? 'Turn it over' : 'See the front';
  play('rustle', .4);
});

// The envelope's address line is a search box.
const results = $('#search-results');
$('#search').addEventListener('input', e => {
  const found = search(e.target.value, 5);
  results.innerHTML = '';
  for (const p of found) { const li = document.createElement('li'); li.innerHTML = `<a href="${p.u}">${p.t}</a>`; results.appendChild(li); }
  $('#search-status').textContent = e.target.value.trim() ? (found.length ? `${found.length} address${found.length > 1 ? 'es' : ''} found` : 'No such address. Try "menu", "cats" or "hours".') : '';
});
$('#search-form').addEventListener('submit', e => { e.preventDefault(); const a = results.querySelector('a'); if (a) location.href = a.href; });

// --- Sound toggle -----------------------------------------------------------------------------
const snd = $('#sound');
const paintSound = () => { snd.setAttribute('aria-pressed', soundOn()); snd.querySelector('img').src = soundOn() ? '/assets/ui/sound-on.svg' : '/assets/ui/sound-off.svg'; snd.querySelector('span').textContent = soundOn() ? 'Sound on' : 'Sound off'; };
snd.addEventListener('click', () => { setSound(!soundOn()); paintSound(); play('ding', .4); });
paintSound();

// --- The 3D counter ---------------------------------------------------------------------------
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
  if (r === 'woke' && was === 'asleep') { play('purr', .5); say('Mochi stretches, yawns, and steps off the letter. You can open it now.'); $('#hot-mochi').setAttribute('aria-label', 'Pet Mochi again'); hot.envelope.hidden = false; }
  else if (r === 'purr') { play('purr', .5); say(['Mochi purrs.', 'Mochi leans into your hand.', 'Purr purr. Mochi approves.'][Math.floor(Math.random() * 3)]); }
}
async function openLetter() {
  if (opened) { $('#postcard').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); return; }
  opened = true;
  if (scene) await scene.openLetter(); else fallbackPet();
  play('rustle', .5);
  showPostcard(true);
}
function showPostcard(focus) {
  const pc = $('#postcard'); pc.hidden = false;
  const img = $('#pc-img'); if (!img.getAttribute('src')) img.src = window.__snap ? window.__snap() : '/assets/finale/postcard-front.svg';
  say(`The letter is a postcard from ${cat.name}, who was adopted and loves ${P.pos} new home.`);
  if (focus) { pc.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); $('#pc-title').focus({ preventScroll: true }); }
}
function ring() {
  scene?.ringBell(); play('ding', .5); rings++;
  say(rings < 5 ? 'Ding!' : 'Ding! Ding! Something is padding across the counter…');
  if (rings === 5) { rings = 0; parade(); }
}
let parading = false;
async function parade() {
  if (parading) return; parading = true; setTimeout(() => parading = false, 6000);
  const list = store.get('kk-cats', []).map(c => catFromPath(c.key).traits);
  if (scene) scene.parade(list.length ? list : [cat.traits]);
  play('chord', .5);
  say(`${list.length} cat${list.length === 1 ? '' : 's'} you have met on this device pad across the counter to say hi.`);
  const n = $('#parade-note'); n.hidden = false; n.textContent = `Secret parade! ${list.map(c => c.name || '').length} cat${list.length === 1 ? '' : 's'} you've met: ${store.get('kk-cats', []).map(c => c.name).join(', ')}.`;
}
let typed = '';
addEventListener('keydown', e => {
  if (e.target.closest('input, textarea')) return;
  typed = (typed + e.key.toLowerCase()).slice(-4);
  if (typed === 'meow') parade();
});

hot.mochi.addEventListener('click', pet); $('#pet-btn').addEventListener('click', pet);
hot.envelope.addEventListener('click', openLetter); $('#open-btn').addEventListener('click', openLetter);
hot.bell.addEventListener('click', ring); $('#bell-btn').addEventListener('click', ring);

// Without WebGL the hand-drawn Mochi stands in.
const fb = $('#scene-fallback');
function fallbackPet() { fb.src = '/assets/characters/mochi/mochi-sitting.svg'; hot.envelope.hidden = false; say('Mochi wakes up and steps off the letter.'); }

function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

(async () => {
  if (!webglOK()) { $('#stage').classList.add('no3d'); if (reduced) { fallbackPet(); opened = true; showPostcard(false); } return; }
  try {
    await document.fonts.ready;
    const mod = await import('./scene3d.js');
    scene = await mod.createScene($('#scene'), { night, reduced, name: cat.name, onFrame: place });
    window.__snap = () => mod.snapshotCat(cat.traits, cat.home);
    $('#stage').classList.add('ready');
    if (reduced) { await scene.pet(); hot.envelope.hidden = false; await scene.openLetter(); opened = true; showPostcard(false); }
    scene.ready.then(() => $('#stage').classList.add('loaded'));
  } catch (err) {
    $('#stage').classList.add('no3d');
  }
})();
