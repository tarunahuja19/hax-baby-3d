// Cute effects for the error page: a drifting paper-confetti background, a cat-head cursor with a
// sparkle trail, and little bursts when you click. All drawn on two canvases that never take clicks.
// Calm by design: nothing moves for visitors who asked for reduced motion (the background is then a still
// scatter and there is no trail), phones get taps and no trail, and everything pauses when the tab is hidden.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const INK = '#592a35', APRICOT = '#f8c9ba', WAX = '#b87579', BUTTER = '#f3d68a', SAGE = '#a8c09a', CRUST = '#d9965b', WHITE = '#fffaf0';

function mk(id, z) {
  const c = document.createElement('canvas');
  c.id = id; c.setAttribute('aria-hidden', 'true');
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: String(z) });
  document.body.appendChild(c);
  return c;
}
const bg = mk('fx-bg', -1);
const fg = mk('fx-fg', 900);
const bctx = bg.getContext('2d'), fctx = fg.getContext('2d');
let W = 0, H = 0, dpr = 1;
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  for (const c of [bg, fg]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  bctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
size();
// (some panes report a 0-size window at first, so the size is re-read whenever it changes)
function resized() { size(); for (const b of bits) { b.x = rnd(0, W); b.y = rnd(0, H); } if (reduced) paintBg(0); }
addEventListener('resize', resized);

// ---- shapes (each is drawn around 0,0 in a box about 2*r wide) ------------------------------------------
function heart(c, r) {
  c.beginPath(); c.moveTo(0, r * .9);
  c.bezierCurveTo(-r * 1.5, -r * .1, -r * .7, -r * 1.2, 0, -r * .35);
  c.bezierCurveTo(r * .7, -r * 1.2, r * 1.5, -r * .1, 0, r * .9); c.closePath();
}
function star(c, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * .38 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath();
}
function paw(c, r) {
  c.beginPath(); c.ellipse(0, r * .35, r * .62, r * .5, 0, 0, 7); c.fill();
  for (const [x, y] of [[-.78, -.25], [-.3, -.78], [.3, -.78], [.78, -.25]]) { c.beginPath(); c.ellipse(x * r, y * r, r * .27, r * .34, x * .5, 0, 7); c.fill(); }
}
function fish(c, r) {
  c.beginPath(); c.ellipse(0, 0, r, r * .55, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(r * .8, 0); c.lineTo(r * 1.5, -r * .5); c.lineTo(r * 1.5, r * .5); c.closePath(); c.fill();
}
function note(c, r) {
  c.beginPath(); c.ellipse(-r * .3, r * .6, r * .5, r * .36, -.4, 0, 7); c.fill();
  c.fillRect(r * .1, -r * .9, r * .2, r * 1.5); c.fillRect(r * .1, -r * .9, r * .75, r * .28);
}
function draw(c, kind, r, fill, stroke) {
  c.fillStyle = fill; c.strokeStyle = stroke || INK; c.lineWidth = Math.max(1.2, r * .16); c.lineJoin = 'round';
  if (kind === 'heart') { heart(c, r); c.fill(); if (stroke !== false) c.stroke(); }
  else if (kind === 'star') { star(c, r); c.fill(); if (stroke !== false) c.stroke(); }
  else if (kind === 'paw') paw(c, r);
  else if (kind === 'fish') fish(c, r);
  else if (kind === 'note') note(c, r);
  else { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); } // dot
}

// ---- the background: paper confetti drifting up, or fireflies at night --------------------------------
const rnd = (a, b) => a + Math.random() * (b - a);
const isNight = () => root.classList.contains('night');
const DAY = [['heart', APRICOT], ['paw', WAX], ['star', BUTTER], ['fish', SAGE], ['dot', APRICOT], ['heart', BUTTER]];
const small = Math.min(W, H) < 520;
const COUNT = small ? 18 : 40;
const bits = Array.from({ length: COUNT }, () => spawn(true));
function spawn(anywhere) {
  const k = DAY[Math.floor(Math.random() * DAY.length)];
  return {
    kind: k[0], color: k[1], r: rnd(7, 15), x: rnd(0, W), y: anywhere ? rnd(0, H) : H + 30,
    vy: -rnd(8, 20), sway: rnd(.4, 1.2), ph: rnd(0, 7), rot: rnd(-.5, .5), spin: rnd(-.4, .4),
    fly: Math.random() < .5, // night: half of them glow
  };
}
function paintBg(t) {
  bctx.clearRect(0, 0, W, H);
  const night = isNight();
  for (const b of bits) {
    const x = b.x + Math.sin(t * b.sway + b.ph) * 22, y = b.y;
    bctx.save(); bctx.translate(x, y);
    if (night) {
      // fireflies: a soft warm glow that pulses
      const pulse = .55 + .45 * Math.sin(t * 1.6 + b.ph), g = bctx.createRadialGradient(0, 0, 0, 0, 0, b.r * 2.6);
      g.addColorStop(0, `rgba(255,214,102,${.85 * pulse})`); g.addColorStop(1, 'rgba(255,214,102,0)');
      bctx.fillStyle = g; bctx.beginPath(); bctx.arc(0, 0, b.r * 2.6, 0, 7); bctx.fill();
      bctx.fillStyle = `rgba(255,244,200,${.9 * pulse})`; bctx.beginPath(); bctx.arc(0, 0, b.r * .28, 0, 7); bctx.fill();
    } else {
      bctx.rotate(b.rot + t * b.spin); bctx.globalAlpha = .8;
      draw(bctx, b.kind, b.r, b.color, WAX);
    }
    bctx.restore();
  }
}
let last = 0;
function loop(ms) {
  const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t;
  if (!document.hidden) {
    if (innerWidth !== W || innerHeight !== H) resized();
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]; b.y += b.vy * dt * (isNight() ? .5 : 1);
      if (b.y < -30) bits[i] = spawn(false);
    }
    paintBg(t); paintFg(dt);
  }
  requestAnimationFrame(loop);
}

// ---- the foreground: sparkle trail and click bursts ------------------------------------------------------
const sparks = [];
const KINDS = ['heart', 'star', 'paw', 'note'];
function burst(x, y, kind, n = 9) {
  if (reduced) return;
  const pool = kind === 'hearts' ? ['heart'] : kind === 'notes' ? ['note', 'star'] : kind === 'sparkle' ? ['star', 'dot'] : KINDS;
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI, 0) + (Math.random() < .3 ? Math.PI : 0) * 0, sp = rnd(50, 150);
    sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, g: 220, life: rnd(.7, 1.2), age: 0,
      kind: pool[Math.floor(Math.random() * pool.length)], r: rnd(5, 9), color: [APRICOT, BUTTER, WHITE, WAX][i % 4], rot: rnd(-.6, .6) });
  }
  while (sparks.length > 140) sparks.shift();
}
function trail(x, y) {
  sparks.push({ x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: rnd(-12, 12), vy: rnd(-26, -8), g: -6, life: .7, age: 0,
    kind: Math.random() < .35 ? 'paw' : 'star', r: rnd(3.5, 6), color: Math.random() < .5 ? APRICOT : BUTTER, rot: rnd(-.6, .6), faint: true });
  while (sparks.length > 140) sparks.shift();
}
function paintFg(dt) {
  fctx.clearRect(0, 0, W, H);
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]; s.age += dt;
    if (s.age >= s.life) { sparks.splice(i, 1); continue; }
    s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const k = 1 - s.age / s.life;
    fctx.save(); fctx.translate(s.x, s.y); fctx.rotate(s.rot + s.age); fctx.globalAlpha = Math.min(1, k * (s.faint ? .8 : 1.3));
    const sc = s.faint ? .6 + .4 * k : 1; fctx.scale(sc, sc);
    draw(fctx, s.kind, s.r, s.color, s.faint ? false : INK);
    fctx.restore();
  }
}

if (!reduced) {
  let lx = -99, ly = -99;
  if (fine) addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const d = Math.hypot(e.clientX - lx, e.clientY - ly);
    if (d > 22) { lx = e.clientX; ly = e.clientY; trail(lx, ly); }
  }, { passive: true });
  addEventListener('pointerdown', e => { if (e.isPrimary) burst(e.clientX, e.clientY, 'mix', 8); }, { passive: true });
  requestAnimationFrame(loop);
} else {
  paintBg(0); // a still scatter, nothing moves
  addEventListener('load', resized);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => location.reload());
}
// the page (lost.js) uses this to celebrate petting, the bell and the letter
window.kkFx = { burst };
