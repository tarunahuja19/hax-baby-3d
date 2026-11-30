// Mochi's corkboard ("Guestbook of the lost"): pin a note from a short list of kind phrases
// (no free-form typing, so nothing unkind can be written), then drag it anywhere.
// Notes are fetched from and shared via /api/guestbook (with curated fallback seeds and localStorage backup).
// Keyboard: Tab to a note, arrow keys move it, Delete removes your own note.
const COLORS = ['#ffd95e', '#ff9ec0', '#8fe3b0', '#7fd0ff', '#c8b0ff', '#ffb86b'];
const PHRASES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
const MAX = 14;
// Always on the board, from the neighbours (cannot be removed)
const SEED = [
  { id: 's1', p: 's1', c: 1, x: 6, y: 14, r: -4, seed: true },
  { id: 's2', p: 's2', c: 2, x: 50, y: 50, r: 3, seed: true },
];
const CURATED_FALLBACK = [
  { id: 'g-clover', p: 'p5', c: 3, x: 28, y: 8, r: 2.5, cat: 'Clover', shared: true },
  { id: 'g-pepper', p: 'p3', c: 0, x: 64, y: 12, r: -2.8, cat: 'Pepper', shared: true },
  { id: 'g-marmalade', p: 'p4', c: 4, x: 14, y: 56, r: -1.8, cat: 'Marmalade', shared: true },
  { id: 'g-earlgrey', p: 'p1', c: 5, x: 70, y: 54, r: 3.4, cat: 'Earl Grey', shared: true },
];

export function corkboard(ctx) {
  const { T, store, find, say, play, burstXY, catName, path } = ctx;
  const cork = document.getElementById('board-cork'), add = document.getElementById('board-add');
  let mine = store.get('kk-board', []).filter(n => n && PHRASES.includes(n.p)).slice(-MAX);
  let shared = CURATED_FALLBACK.map(n => ({ ...n }));

  const validShared = list => list
    .filter(n => n && typeof n.id === 'string' && PHRASES.includes(n.p))
    .map(n => ({
      id: n.id,
      p: n.p,
      c: Number.isFinite(n.c) ? n.c : 0,
      x: Number.isFinite(n.x) ? n.x : 24,
      y: Number.isFinite(n.y) ? n.y : 24,
      r: Number.isFinite(n.r) ? n.r : 0,
      cat: typeof n.cat === 'string' ? n.cat.slice(0, 24) : '',
      shared: true,
    }));

  function noteEl(n) {
    const d = document.createElement('div');
    d.className = 'sticky'; d.dataset.id = n.id; d.tabIndex = 0; d.setAttribute('role', 'group');
    d.style.setProperty('--bg', COLORS[n.c % COLORS.length]); d.style.setProperty('--tilt', n.r + 'deg');
    d.style.left = n.x + '%'; d.style.top = n.y + '%';
    const pin = document.createElement('i'); pin.className = 'pin'; pin.setAttribute('aria-hidden', 'true');
    const text = T('board.' + n.p);
    const p = document.createElement('p'); p.className = 'hand'; p.textContent = text;
    d.append(pin, p);
    if (n.cat) {
      const from = document.createElement('span'); from.className = 'sticky-from hand'; from.textContent = '— ' + n.cat;
      d.append(from);
      d.setAttribute('aria-label', `${text} — ${n.cat}`);
    } else {
      d.setAttribute('aria-label', text);
    }
    if (!n.seed && !n.shared) {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'sticky-x'; x.setAttribute('aria-label', T('board.remove')); x.textContent = '×';
      x.addEventListener('click', e => { e.stopPropagation(); remove(n.id); });
      d.append(x);
    }
    wire(d, n);
    return d;
  }
  function render() {
    cork.textContent = '';
    const ownRemote = new Set(mine.map(n => n.remoteId).filter(Boolean));
    const visibleShared = shared.filter(n => !ownRemote.has(n.id));
    for (const n of [...SEED, ...visibleShared, ...mine]) cork.appendChild(noteEl(n));
    add.textContent = '';
    for (const p of PHRASES) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = '📌 ' + T('board.' + p);
      b.addEventListener('click', () => pin(p, b));
      add.appendChild(b);
    }
  }
  function save() { store.set('kk-board', mine); }
  function pin(p, from) {
    const n = {
      id: 'n' + Date.now().toString(36) + Math.floor(Math.random() * 99),
      p,
      c: Math.floor(Math.random() * COLORS.length),
      x: Math.round((4 + Math.random() * 48) * 10) / 10,
      y: Math.round((4 + Math.random() * 46) * 10) / 10,
      r: Math.round((Math.random() * 10 - 5) * 10) / 10,
      cat: catName || '',
    };
    mine.push(n); if (mine.length > MAX) mine.shift();
    save(); render();
    const el = cork.querySelector(`[data-id="${n.id}"]`);
    el?.classList.add('drop');
    const r = el?.getBoundingClientRect() || from.getBoundingClientRect();
    burstXY(r.left + r.width / 2, r.top + r.height / 2, 'sparkle', 8);
    play('thunk', .35); say(T('board.pinned')); find('board');
    syncPin(n);
  }
  async function syncPin(n) {
    if (location.protocol === 'file:') return;
    try {
      const res = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p: n.p, c: n.c, x: n.x, y: n.y, r: n.r, path: path || location.pathname }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        if (data.note?.id) { n.remoteId = data.note.id; save(); }
        if (Array.isArray(data.notes)) {
          const prevIds = new Set(shared.map(x => x.id));
          const next = validShared(data.notes);
          const hasOthers = next.some(x => x.id !== n.remoteId && !prevIds.has(x.id));
          shared = next;
          if (hasOthers) render();
        }
      } else if (data?.reason === 'limit') {
        say(T('board.limit'));
      }
    } catch {}
  }
  async function loadShared() {
    if (location.protocol === 'file:') return;
    try {
      const res = await fetch('/api/guestbook');
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.notes)) {
        shared = validShared(data.notes);
        render();
      }
    } catch {}
  }
  function remove(id) { mine = mine.filter(n => n.id !== id); save(); render(); play('rustle', .3); }

  // dragging (mouse, finger or pen) and arrow keys
  function wire(d, n) {
    const localOwn = !n.seed && !n.shared;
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
    const up = () => { if (!d.classList.contains('lift')) return; d.classList.remove('lift'); if (moved && localOwn) save(); if (moved) play('rustle', .15); };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
    d.addEventListener('keydown', e => {
      const step = e.shiftKey ? 6 : 2; let hit = true;
      if (e.key === 'ArrowLeft') n.x = clamp(n.x - step, 0, 90); else if (e.key === 'ArrowRight') n.x = clamp(n.x + step, 0, 90);
      else if (e.key === 'ArrowUp') n.y = clamp(n.y - step, 0, 85); else if (e.key === 'ArrowDown') n.y = clamp(n.y + step, 0, 85);
      else if ((e.key === 'Delete' || e.key === 'Backspace') && localOwn) { e.preventDefault(); remove(n.id); return; }
      else hit = false;
      if (hit) { e.preventDefault(); d.style.left = n.x + '%'; d.style.top = n.y + '%'; if (localOwn) save(); }
    });
  }
  const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  render();
  loadShared();
  return { render }; // call render() again when the language changes
}
