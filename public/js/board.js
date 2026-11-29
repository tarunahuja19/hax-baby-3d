// Mochi's corkboard: pin a note from a short list of kind phrases (no typing, so nothing unkind can be written),
// then drag it anywhere. Notes live only in this browser. Keyboard: Tab to a note, arrow keys move it, Delete removes it.
const COLORS = ['#ffd95e', '#ff9ec0', '#8fe3b0', '#7fd0ff', '#c8b0ff', '#ffb86b'];
const PHRASES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
const MAX = 14;
// Always on the board, from the neighbours (cannot be removed)
const SEED = [
  { id: 's1', p: 's1', c: 1, x: 6, y: 14, r: -4, seed: true },
  { id: 's2', p: 's2', c: 2, x: 50, y: 50, r: 3, seed: true },
];

export function corkboard(ctx) {
  const { T, store, find, say, play, burstXY } = ctx;
  const cork = document.getElementById('board-cork'), add = document.getElementById('board-add');
  let mine = store.get('kk-board', []).filter(n => n && PHRASES.includes(n.p)).slice(-MAX);

  function noteEl(n) {
    const d = document.createElement('div');
    d.className = 'sticky'; d.dataset.id = n.id; d.tabIndex = 0; d.setAttribute('role', 'group');
    d.style.setProperty('--bg', COLORS[n.c % COLORS.length]); d.style.setProperty('--tilt', n.r + 'deg');
    d.style.left = n.x + '%'; d.style.top = n.y + '%';
    const pin = document.createElement('i'); pin.className = 'pin'; pin.setAttribute('aria-hidden', 'true');
    const p = document.createElement('p'); p.className = 'hand'; p.textContent = T('board.' + n.p);
    d.append(pin, p); d.setAttribute('aria-label', T('board.' + n.p));
    if (!n.seed) {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'sticky-x'; x.setAttribute('aria-label', T('board.remove')); x.textContent = '×';
      x.addEventListener('click', e => { e.stopPropagation(); remove(n.id); });
      d.append(x);
    }
    wire(d, n);
    return d;
  }
  function render() {
    cork.textContent = '';
    for (const n of [...SEED, ...mine]) cork.appendChild(noteEl(n));
    add.textContent = '';
    for (const p of PHRASES) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = '📌 ' + T('board.' + p);
      b.addEventListener('click', () => pin(p, b));
      add.appendChild(b);
    }
  }
  function save() { store.set('kk-board', mine); }
  function pin(p, from) {
    const n = { id: 'n' + Date.now().toString(36) + Math.floor(Math.random() * 99), p, c: Math.floor(Math.random() * COLORS.length), x: 4 + Math.random() * 48, y: 4 + Math.random() * 46, r: Math.round((Math.random() * 10 - 5) * 10) / 10 };
    mine.push(n); if (mine.length > MAX) mine.shift();
    save(); render();
    const el = cork.querySelector(`[data-id="${n.id}"]`);
    el?.classList.add('drop');
    const r = el?.getBoundingClientRect() || from.getBoundingClientRect();
    burstXY(r.left + r.width / 2, r.top + r.height / 2, 'sparkle', 8);
    play('thunk', .35); say(T('board.pinned')); find('board');
  }
  function remove(id) { mine = mine.filter(n => n.id !== id); save(); render(); play('rustle', .3); }

  // dragging (mouse, finger or pen) and arrow keys
  function wire(d, n) {
    let sx = 0, sy = 0, ox = 0, oy = 0, moved = false;
    d.addEventListener('pointerdown', e => {
      if (e.target.closest('.sticky-x')) return;
      d.setPointerCapture(e.pointerId); const r = cork.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; ox = n.x; oy = n.y; moved = false; d.classList.add('lift');
      d._box = r;
    });
    d.addEventListener('pointermove', e => {
      if (!d.classList.contains('lift')) return;
      const r = d._box, dx = (e.clientX - sx) / r.width * 100, dy = (e.clientY - sy) / r.height * 100;
      if (Math.abs(dx) + Math.abs(dy) > .4) moved = true;
      n.x = clamp(ox + dx, 0, 100 - (d.offsetWidth / r.width) * 100); n.y = clamp(oy + dy, 0, 100 - (d.offsetHeight / r.height) * 100);
      d.style.left = n.x + '%'; d.style.top = n.y + '%';
    });
    const up = () => { if (!d.classList.contains('lift')) return; d.classList.remove('lift'); if (moved && !n.seed) save(); if (moved) play('rustle', .15); };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
    d.addEventListener('keydown', e => {
      const step = e.shiftKey ? 6 : 2; let hit = true;
      if (e.key === 'ArrowLeft') n.x = clamp(n.x - step, 0, 90); else if (e.key === 'ArrowRight') n.x = clamp(n.x + step, 0, 90);
      else if (e.key === 'ArrowUp') n.y = clamp(n.y - step, 0, 85); else if (e.key === 'ArrowDown') n.y = clamp(n.y + step, 0, 85);
      else if ((e.key === 'Delete' || e.key === 'Backspace') && !n.seed) { e.preventDefault(); remove(n.id); return; }
      else hit = false;
      if (hit) { e.preventDefault(); d.style.left = n.x + '%'; d.style.top = n.y + '%'; if (!n.seed) save(); }
    });
  }
  const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  render();
  return { render }; // call render() again when the language changes
}
