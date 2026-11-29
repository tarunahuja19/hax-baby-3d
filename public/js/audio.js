// Sounds are silent by default; the visible toggle turns them on (choice remembered per device).
const KEY = 'kk-sound';
const files = { purr: 'purr', ding: 'ding', thunk: 'thunk', rustle: 'rustle', chord: 'musicbox_chord' };
const cache = {};
let on = false;
try { on = localStorage.getItem(KEY) === 'on'; } catch {}
export const soundOn = () => on;
export function setSound(v) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch {} }
export function play(name, volume = .6) {
  if (!on || !files[name]) return;
  const a = (cache[name] ||= new Audio(`/assets/sfx/${files[name]}.ogg`));
  a.volume = volume; a.currentTime = 0; a.play().catch(() => {});
}
