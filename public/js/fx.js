// Cute effects for the error page: a colourful drifting-confetti background, a cat-head cursor with a
// rainbow sparkle trail, and little bursts when you touch things. All drawn on two canvases that never take clicks.
// Calm by design: nothing moves for visitors who asked for reduced motion (the background is then a still
// scatter and there is no trail), phones get taps and no trail, and everything pauses when the tab is hidden.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const INK = '#592a35', WHITE = '#fffaf0';
// A sweet, bright palette (decoration only; no text is ever drawn in these colours)
const PALETTE = ['#ff8fa8', '#ffb86b', '#ffd95e', '#8fe3b0', '#7fd0ff', '#b79cff', '#ff9ee0', '#ff7f6e'];
const pick = a => a[Math.floor(Math.random() * a.length)];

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
function flower(c, r) {
  for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * Math.PI * 2 / 5); c.beginPath(); c.ellipse(0, -r * .55, r * .38, r * .55, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = '#ffe58a'; c.beginPath(); c.arc(0, 0, r * .3, 0, 7); c.fill(); c.stroke();
}
function paw(c, r) {
  c.beginPath(); c.ellipse(0, r * .35, r * .62, r * .5, 0, 0, 7); c.fill();
  for (const [x, y] of [[-.78, -.25], [-.3, -.78], [.3, -.78], [.78, -.25]]) { c.beginPath(); c.ellipse(x * r, y * r, r * .27, r * .34, x * .5, 0, 7); c.fill(); }
}
function fish(c, r) {
  c.beginPath(); c.ellipse(0, 0, r, r * .55, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(r * .8, 0); c.lineTo(r * 1.5, -r * .5); c.lineTo(r * 1.5, r * .5); c.closePath(); c.fill(); c.stroke();
}
function note(c, r) {
  c.beginPath(); c.ellipse(-r * .3, r * .6, r * .5, r * .36, -.4, 0, 7); c.fill();
  c.fillRect(r * .1, -r * .9, r * .2, r * 1.5); c.fillRect(r * .1, -r * .9, r * .75, r * .28);
}
function bubble(c, r) { // a soap bubble: a thin ring and a shine
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.globalAlpha *= .35; c.fill(); c.globalAlpha /= .35; c.stroke();
  c.beginPath(); c.arc(-r * .35, -r * .35, r * .22, 0, 7); c.fillStyle = '#fff'; c.fill();
}
function puff(c, r) { // steam
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.arc(r * .7, r * .2, r * .7, 0, 7); c.arc(-r * .7, r * .2, r * .7, 0, 7); c.fill();
}
function draw(c, kind, r, fill, outline) {
  c.fillStyle = fill; c.strokeStyle = INK; c.lineWidth = Math.max(1.1, r * .14); c.lineJoin = 'round';
  const o = outline !== false;
  if (kind === 'heart') { heart(c, r); c.fill(); if (o) c.stroke(); }
  else if (kind === 'star') { star(c, r); c.fill(); if (o) c.stroke(); }
  else if (kind === 'flower') { if (!o) c.lineWidth = .01; flower(c, r); }
  else if (kind === 'paw') paw(c, r);
  else if (kind === 'fish') { if (!o) c.lineWidth = .01; fish(c, r); }
  else if (kind === 'note') note(c, r);
  else if (kind === 'bubble') bubble(c, r);
  else if (kind === 'puff') puff(c, r);
  else { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); if (o) c.stroke(); } // dot
}

// ---- the background: soft colour glows + confetti drifting up (fireflies at night) ----------------------
const rnd = (a, b) => a + Math.random() * (b - a);
const isNight = () => root.classList.contains('night');
const KINDS = ['heart', 'star', 'flower', 'paw', 'fish', 'bubble', 'dot', 'heart', 'star', 'flower'];
const small = Math.min(innerWidth, innerHeight) < 520;
const COUNT = small ? 20 : 44;
const bits = Array.from({ length: COUNT }, () => spawn(true));
const GLOWS = Array.from({ length: 4 }, (_, i) => ({ hue: PALETTE[(i * 2) % PALETTE.length], x: rnd(.1, .9), y: rnd(.1, .9), ph: rnd(0, 7), sp: rnd(.05, .12), r: rnd(.28, .45) }));
function spawn(anywhere) {
  return {
    kind: pick(KINDS), color: pick(PALETTE), r: rnd(7, 15), x: rnd(0, W), y: anywhere ? rnd(0, H) : H + 30,
    vy: -rnd(8, 22), sway: rnd(.4, 1.2), ph: rnd(0, 7), rot: rnd(-.5, .5), spin: rnd(-.5, .5),
  };
}
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function paintBg(t) {
  bctx.clearRect(0, 0, W, H);
  const night = isNight();
  // big soft colour glows that drift slowly (a gentle rainbow wash)
  for (const g of GLOWS) {
    const x = (g.x + Math.sin(t * g.sp + g.ph) * .12) * W, y = (g.y + Math.cos(t * g.sp * 1.3 + g.ph) * .1) * H, r = g.r * Math.max(W, H);
    const gr = bctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, hexA(g.hue, night ? .26 : .3)); gr.addColorStop(1, hexA(g.hue, 0));
    bctx.fillStyle = gr; bctx.fillRect(0, 0, W, H);
  }
  for (const b of bits) {
    const x = b.x + Math.sin(t * b.sway + b.ph) * 22;
    bctx.save(); bctx.translate(x, b.y);
    if (night) {
      // fireflies in every colour: a soft glow that pulses
      const pulse = .55 + .45 * Math.sin(t * 1.6 + b.ph), gr = bctx.createRadialGradient(0, 0, 0, 0, 0, b.r * 2.6);
      gr.addColorStop(0, hexA(b.color, .9 * pulse)); gr.addColorStop(1, hexA(b.color, 0));
      bctx.fillStyle = gr; bctx.beginPath(); bctx.arc(0, 0, b.r * 2.6, 0, 7); bctx.fill();
      bctx.fillStyle = `rgba(255,255,255,${.9 * pulse})`; bctx.beginPath(); bctx.arc(0, 0, b.r * .28, 0, 7); bctx.fill();
    } else {
      bctx.rotate(b.rot + t * b.spin); bctx.globalAlpha = .85;
      draw(bctx, b.kind, b.r, b.color);
    }
    bctx.restore();
  }
}
// A shooting star across the sky (at night, and when the window turns to night)
let shooter = null;
function shoot() {
  if (reduced) return;
  shooter = { x: W * rnd(.45, .95), y: -10, vx: -rnd(380, 520), vy: rnd(240, 320), life: 1.4, age: 0 };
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
    if (shooter) {
      shooter.age += dt; shooter.x += shooter.vx * dt; shooter.y += shooter.vy * dt;
      for (let i = 0; i < 2; i++) sparks.push({ x: shooter.x + rnd(-3, 3), y: shooter.y + rnd(-3, 3), vx: rnd(-10, 10), vy: rnd(-10, 10), g: 0, life: .7, age: 0, kind: Math.random() < .5 ? 'star' : 'dot', r: rnd(3, 6), color: pick(PALETTE), rot: rnd(-1, 1), faint: true });
      if (shooter.age > shooter.life || shooter.y > H + 20) shooter = null;
    } else if (isNight() && Math.random() < dt / 22) shoot(); // now and then, at night
    paintBg(t); paintFg(dt);
  }
  requestAnimationFrame(loop);
}

// ---- the foreground: sparkle trail and bursts ------------------------------------------------------------
const sparks = [];
const POOLS = { hearts: ['heart'], notes: ['note', 'star'], sparkle: ['star', 'dot', 'flower'], steam: ['puff'], mix: ['heart', 'star', 'flower', 'note', 'paw'], bubbles: ['bubble', 'bubble', 'dot'] };
function burst(x, y, kind = 'mix', n = 9) {
  if (reduced) return;
  const pool = POOLS[kind] || POOLS.mix, steam = kind === 'steam';
  for (let i = 0; i < n; i++) {
    const a = steam ? -Math.PI / 2 + rnd(-.5, .5) : rnd(-Math.PI, 0), sp = steam ? rnd(25, 60) : rnd(50, 150);
    sparks.push({ x: x + (steam ? rnd(-6, 6) : 0), y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (steam ? 0 : 30), g: steam ? -10 : 220, life: steam ? rnd(1.1, 1.8) : rnd(.7, 1.2), age: 0,
      kind: pick(pool), r: steam ? rnd(7, 13) : rnd(5, 9), color: steam ? '#ffffff' : PALETTE[(i + Math.floor(Math.random() * 3)) % PALETTE.length], rot: rnd(-.6, .6), faint: steam });
  }
  while (sparks.length > 160) sparks.shift();
}
function trail(x, y) {
  sparks.push({ x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: rnd(-12, 12), vy: rnd(-26, -8), g: -6, life: .75, age: 0,
    kind: Math.random() < .3 ? 'paw' : Math.random() < .5 ? 'star' : 'dot', r: rnd(3.5, 6), color: pick(PALETTE), rot: rnd(-.6, .6), faint: true });
  while (sparks.length > 160) sparks.shift();
}
function paintFg(dt) {
  fctx.clearRect(0, 0, W, H);
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]; s.age += dt;
    if (s.age >= s.life) { sparks.splice(i, 1); continue; }
    s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const k = 1 - s.age / s.life;
    fctx.save(); fctx.translate(s.x, s.y); fctx.rotate(s.rot + s.age); fctx.globalAlpha = Math.min(1, k * (s.kind === 'puff' ? .8 : s.faint ? .85 : 1.3));
    const sc = s.kind === 'puff' ? 1 + (1 - k) * .8 : s.faint ? .6 + .4 * k : 1; fctx.scale(sc, sc);
    draw(fctx, s.kind, s.r, s.color, s.faint ? false : undefined);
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
// the page (lost.js) uses this to celebrate things you touch; the night flag is read live
window.kkFx = { burst, shoot };
