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

// A soft music-box note made in code (used by the teacups). Silent unless Sound is on.
let ac = null;
export function tone(freq, dur = .45, vol = .22) {
  if (!on) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = freq; o2.frequency.value = freq * 2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); o2.connect(g); g.connect(ac.destination); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
  } catch {}
}
