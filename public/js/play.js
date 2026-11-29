// Toys on the counter: a yarn ball you can fling (Mochi watches it roll), and a treat-catching game.
// Both are optional, start only when you touch them, never make a sound unless Sound is on, and can be
// played with the keyboard as well as a mouse or a finger.
const INK = '#592a35';
const PALETTE = ['#ff8fa8', '#ffb86b', '#ffd95e', '#8fe3b0', '#7fd0ff', '#b79cff'];
const rnd = (a, b) => a + Math.random() * (b - a);

// ---- The yarn ball -------------------------------------------------------------------------------------
export function yarnToy(ctx) {
  const { stage, T, getScene, find, bubble, play, reduced } = ctx;
  const R = 20;
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'yarn'; el.dataset.i18nAria = 'hot.yarn'; el.setAttribute('aria-label', T('hot.yarn'));
  el.innerHTML = `<svg viewBox="0 0 44 44" width="40" height="40" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="#ff8fa8" stroke="${INK}" stroke-width="2.6"/><path d="M7 17c10 5 20 5 30 0M5 25c11 6 23 6 34 0M12 8c8 8 8 20 0 28M24 4c8 9 8 27 0 36M33 9c-5 8-5 18 0 26" fill="none" stroke="#ffc2d2" stroke-width="2" stroke-linecap="round"/><path d="M36 31c5 3 3 8 0 9" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  stage.appendChild(el);

  let W = 0, H = 0, floor = 0;
  let x = 0, y = 0, vx = 0, vy = 0, rot = 0;
  let placed = false, dragging = false, dragDist = 0, lastPt = null, vel = [0, 0], running = false, restFor = 0, first = true;
  function measure() {
    const r = stage.getBoundingClientRect(); if (!r.width) return; // not laid out yet
    W = r.width; H = r.height; floor = H * .82 - R;
    if (!placed) { x = W * .5; y = floor; placed = true; }
    x = Math.min(Math.max(x, R), W - R); y = Math.min(y, floor);
    paint();
  }
  const paint = () => { el.style.transform = `translate(${x - R}px, ${y - R}px) rotate(${rot}rad)`; };
  new ResizeObserver(measure).observe(stage); measure();

  function watch() { // Mochi's eyes follow the ball
    const s = getScene(); if (!s) return;
    s.lookAt((x / W) * 2 - 1, -((y / H) * 2 - 1));
  }
  function loop(ms) {
    if (!running) return;
    const dt = Math.min(.04, (ms - (loop.t || ms)) / 1000 || .016); loop.t = ms;
    if (!dragging) {
      vy += 1700 * dt; x += vx * dt; y += vy * dt;
      if (x < R) { x = R; vx = -vx * .7; thud(); } else if (x > W - R) { x = W - R; vx = -vx * .7; thud(); }
      if (y < R) { y = R; vy = -vy * .5; }
      if (y > floor) { y = floor; if (Math.abs(vy) > 160) { vy = -vy * .42; thud(); } else vy = 0; vx *= Math.max(0, 1 - 2.4 * dt); }
      rot += vx * dt / R;
    }
    paint(); watch();
    const still = !dragging && Math.abs(vx) < 8 && Math.abs(vy) < 8 && y >= floor - .5;
    restFor = still ? restFor + dt : 0;
    if (restFor > 1.2) { running = false; getScene()?.lookAt(null); loop.t = 0; return; } // rest: Mochi looks elsewhere again
    requestAnimationFrame(loop);
  }
  let lastThud = 0;
  function thud() { const n = performance.now(); if (n - lastThud > 160) { lastThud = n; play('thunk', .15); } }
  function go() { if (!running) { running = true; restFor = 0; loop.t = 0; requestAnimationFrame(loop); } }
  function played(fast) {
    if (first && fast) { first = false; find('yarn'); bubble(T('bub.yarn')); window.kkFx?.burst(stage.getBoundingClientRect().left + x, stage.getBoundingClientRect().top + y, 'sparkle', 8); }
  }

  el.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    el.setPointerCapture(e.pointerId); dragging = true; dragDist = 0; lastPt = [e.clientX, e.clientY, performance.now()]; vel = [0, 0]; vx = vy = 0;
    go();
  });
  el.addEventListener('pointermove', e => {
    if (!dragging) return;
    const r = stage.getBoundingClientRect(), now = performance.now(), dt = Math.max(1, now - lastPt[2]) / 1000;
    const nx = Math.min(Math.max(e.clientX - r.left, R), W - R), ny = Math.min(Math.max(e.clientY - r.top, R), H - R);
    vel = [vel[0] * .6 + ((e.clientX - lastPt[0]) / dt) * .4, vel[1] * .6 + ((e.clientY - lastPt[1]) / dt) * .4];
    dragDist += Math.hypot(e.clientX - lastPt[0], e.clientY - lastPt[1]); lastPt = [e.clientX, e.clientY, now];
    rot += (nx - x) / R; x = nx; y = ny;
  });
  const release = () => {
    if (!dragging) return; dragging = false;
    const cap = 1600; vx = Math.max(-cap, Math.min(cap, vel[0])); vy = Math.max(-cap, Math.min(cap, vel[1]));
    played(Math.hypot(vx, vy) > 220 || dragDist > 40);
    go();
  };
  el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
  el.addEventListener('click', () => { // a tap, Enter or Space: a little hop (so it works without dragging)
    if (dragDist > 6) return;
    vy = -520; vx = (Math.random() < .5 ? -1 : 1) * rnd(120, 260); played(true); go();
  });
  void reduced;
}

// ---- Catch the treats ----------------------------------------------------------------------------------
export function treatGame(ctx) {
  const { stage, T, say, bubble, find, burstXY, getScene, store, play, reduced } = ctx;
  const SECONDS = 25;
  let cv = null, g = null, W = 0, H = 0, running = false, raf = 0;
  let items = [], pops = [], score = 0, left = 0, combo = 0, bx = 0, spawnIn = 0, best = store.get('kk-treat-best', 0), lastT = 0;
  const keys = new Set();

  const speed = () => (reduced ? .6 : 1) * (H / 420);
  function size() {
    const r = stage.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
    bx = Math.min(Math.max(bx || W / 2, 50), W - 50);
  }
  const basketY = () => H - 34;

  function spawn() {
    const roll = Math.random(), kind = roll < .1 ? 'heart' : roll < .45 ? 'fish' : roll < .75 ? 'croissant' : 'cookie';
    items.push({ kind, x: rnd(30, W - 30), y: -20, vy: rnd(110, 190) * speed(), r: kind === 'heart' ? 13 : 15, rot: rnd(-.5, .5), spin: rnd(-1.5, 1.5), col: PALETTE[Math.floor(Math.random() * PALETTE.length)] });
  }
  function drawItem(c, it) {
    c.save(); c.translate(it.x, it.y); c.rotate(it.rot); c.lineWidth = 2.4; c.strokeStyle = INK; c.lineJoin = 'round'; const r = it.r;
    if (it.kind === 'fish') {
      c.fillStyle = it.col; c.beginPath(); c.ellipse(0, 0, r, r * .6, 0, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(r * .8, 0); c.lineTo(r * 1.6, -r * .6); c.lineTo(r * 1.6, r * .6); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(-r * .45, -r * .12, 1.8, 0, 7); c.fill();
    } else if (it.kind === 'croissant') {
      c.fillStyle = '#f0b366';
      for (const [dx, rr, a] of [[-r * .8, .5, .5], [r * .8, .5, -.5], [0, .7, 0]]) { c.beginPath(); c.ellipse(dx, a ? 2 : 0, r * rr, r * (a ? .45 : .6), a, 0, 7); c.fill(); c.stroke(); }
    } else if (it.kind === 'cookie') {
      c.fillStyle = '#d9a066'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#6b3a2a'; for (const [dx, dy] of [[-5, -4], [4, -6], [5, 4], [-3, 5], [0, 0]]) { c.beginPath(); c.arc(dx, dy, 2.2, 0, 7); c.fill(); }
    } else {
      c.fillStyle = '#ff6f91'; c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.5, -r * .1, -r * .7, -r * 1.2, 0, -r * .35); c.bezierCurveTo(r * .7, -r * 1.2, r * 1.5, -r * .1, 0, r * .9); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }
  function drawBasket(c) {
    const y = basketY();
    c.save(); c.translate(bx, y); c.lineWidth = 2.6; c.strokeStyle = INK; c.lineJoin = 'round';
    c.strokeStyle = INK; c.beginPath(); c.moveTo(-34, -22); c.bezierCurveTo(-30, -52, 30, -52, 34, -22); c.stroke(); // handle
    c.fillStyle = '#e0a15f'; c.beginPath(); c.moveTo(-46, -22); c.lineTo(46, -22); c.lineTo(36, 14); c.lineTo(-36, 14); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(89,42,53,.55)';
    for (let i = -30; i <= 30; i += 15) { c.beginPath(); c.moveTo(i, -20); c.lineTo(i * .8, 12); c.stroke(); }
    for (const yy of [-9, 2]) { c.beginPath(); c.moveTo(-42 + (yy + 22) * .3, yy); c.lineTo(42 - (yy + 22) * .3, yy); c.stroke(); }
    c.restore();
  }
  function hud(c) {
    const font = getComputedStyle(document.body).fontFamily;
    c.save(); c.font = `800 16px ${font}`; c.textBaseline = 'top';
    const txt = T('game.score', { n: score }) + (best ? '   ' + T('game.best', { n: Math.max(best, score) }) : '');
    c.lineWidth = 5; c.strokeStyle = '#fffaf0'; c.lineJoin = 'round'; c.strokeText(txt, 14, 12); c.fillStyle = INK; c.fillText(txt, 14, 12);
    if (combo >= 3) { const t2 = T('game.combo', { n: 1 + Math.floor(combo / 5) }); c.strokeText(t2, 14, 34); c.fillStyle = '#c2417a'; c.fillText(t2, 14, 34); }
    // time bar
    const w = Math.max(0, (left / SECONDS) * (W - 28));
    c.fillStyle = 'rgba(255,250,240,.85)'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.roundRect(14, H - 12, W - 28, 7, 4); c.fill(); c.stroke();
    c.fillStyle = left < 6 ? '#ff6f6f' : '#8fe3b0'; c.beginPath(); c.roundRect(14, H - 12, w, 7, 4); c.fill();
    c.restore();
  }
  function caught(it, byClick) {
    items.splice(items.indexOf(it), 1); combo++;
    const pts = (it.kind === 'heart' ? 3 : 1) + (combo % 5 === 0 ? 2 : 0); score += pts;
    pops.push({ x: it.x, y: it.y, t: 0, text: '+' + pts });
    const r = stage.getBoundingClientRect(); burstXY(r.left + it.x, r.top + it.y, it.kind === 'heart' ? 'hearts' : 'sparkle', 5);
    if (score % 4 === 0) getScene()?.react();
    play('ding', .18); void byClick;
  }
  function tick(ms) {
    if (!running) return;
    const dt = Math.min(.05, (ms - lastT) / 1000 || .016); lastT = ms;
    left -= dt; spawnIn -= dt;
    if (spawnIn <= 0) { spawn(); spawnIn = Math.max(.32, .8 - (SECONDS - left) * .018) * rnd(.7, 1.2); }
    if (keys.has('ArrowLeft') || keys.has('a')) bx -= 520 * dt;
    if (keys.has('ArrowRight') || keys.has('d')) bx += 520 * dt;
    bx = Math.min(Math.max(bx, 46), W - 46);
    const by = basketY();
    for (const it of [...items]) {
      it.y += it.vy * dt; it.rot += it.spin * dt;
      if (it.y > by - 26 && it.y < by + 8 && Math.abs(it.x - bx) < 52) caught(it, false);
      else if (it.y > H + 30) { items.splice(items.indexOf(it), 1); combo = 0; }
    }
    g.clearRect(0, 0, W, H);
    for (const it of items) drawItem(g, it);
    drawBasket(g);
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.t += dt; if (p.t > .7) { pops.splice(i, 1); continue; }
      g.save(); g.globalAlpha = 1 - p.t / .7; g.font = `800 18px ${getComputedStyle(document.body).fontFamily}`; g.lineWidth = 4; g.strokeStyle = '#fffaf0'; g.fillStyle = INK;
      g.strokeText(p.text, p.x - 10, p.y - p.t * 50); g.fillText(p.text, p.x - 10, p.y - p.t * 50); g.restore();
    }
    hud(g);
    if (left <= 0) return end();
    raf = requestAnimationFrame(tick);
  }
  function end() {
    running = false; cancelAnimationFrame(raf);
    const nb = score > best; if (nb) { best = score; store.set('kk-treat-best', best); }
    const msg = nb && score > 0 ? T('game.endBest', { n: score }) : T('game.end', { n: score });
    bubble(msg); say(msg); getScene()?.react(); play('chord', .4);
    burstXY(innerWidth / 2, stage.getBoundingClientRect().top + H * .4, 'hearts', 14);
    cleanup();
  }
  function cleanup() {
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKeyUp);
    cv?.remove(); cv = null; g = null; items = []; pops = []; keys.clear();
  }
  function onKey(e) {
    if (!running) return;
    if (e.key === 'Escape') { e.preventDefault(); left = 0; return; }
    if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) { e.preventDefault(); keys.add(e.key); }
  }
  function onKeyUp(e) { keys.delete(e.key); }

  function start() {
    if (running) return;
    cv = document.createElement('canvas'); cv.className = 'game'; cv.setAttribute('aria-hidden', 'true'); stage.appendChild(cv);
    g = cv.getContext('2d'); size(); bx = W / 2;
    score = 0; combo = 0; left = SECONDS; spawnIn = .4; items = []; pops = []; running = true; lastT = performance.now();
    cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); bx = e.clientX - r.left; });
    cv.addEventListener('pointerdown', e => { // tap a treat to catch it, too
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      bx = x;
      let hit = null, d = 40; for (const it of items) { const dd = Math.hypot(it.x - x, it.y - y); if (dd < d) { d = dd; hit = it; } }
      if (hit) caught(hit, true);
      e.stopPropagation();
    });
    addEventListener('keydown', onKey); addEventListener('keyup', onKeyUp);
    find('display'); bubble(T('game.start')); say(T('game.start'));
    raf = requestAnimationFrame(tick);
  }
  return { start, get active() { return running; } };
}
