// Solid things in the world: the visitor (and Mochi) cannot walk through them.
// Flat 2D shapes on the ground plane: boxes (houses, hedges) and circles (trees, lamps,
// props). The world registers them when it builds; the first-person controller asks
// resolve() every frame. No physics engine.

export type Collider =
  | { kind: "box"; x: number; z: number; hw: number; hd: number } // centre, half width (x), half depth (z)
  | { kind: "circle"; x: number; z: number; r: number };

let list: Collider[] = [];

let grid: Uint8Array | null = null;

export function setColliders(next: Collider[]) {
  list = next;
  grid = null; // the walkable map is rebuilt when a path is asked for
}

export const getColliders = () => list;

/** Push a circle (centre x,z, radius r) out of everything it overlaps. Sliding along walls falls out of this. */
export function resolve(x: number, z: number, r: number): { x: number; z: number } {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const c of list) {
      if (c.kind === "circle") {
        const dx = x - c.x;
        const dz = z - c.z;
        const min = c.r + r;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2);
          if (d < 1e-6) x = c.x + min; // dead centre: any way out will do
          else {
            x = c.x + (dx / d) * min;
            z = c.z + (dz / d) * min;
          }
          moved = true;
        }
      } else {
        // nearest point of the box to the circle's centre
        const nx = Math.max(c.x - c.hw, Math.min(x, c.x + c.hw));
        const nz = Math.max(c.z - c.hd, Math.min(z, c.z + c.hd));
        const dx = x - nx;
        const dz = z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 > 0) {
          if (d2 < r * r) {
            const d = Math.sqrt(d2);
            x = nx + (dx / d) * r;
            z = nz + (dz / d) * r;
            moved = true;
          }
        } else {
          // the centre is inside the box: leave by the shortest way
          const left = x - (c.x - c.hw);
          const right = c.x + c.hw - x;
          const near = z - (c.z - c.hd);
          const far = c.z + c.hd - z;
          const m = Math.min(left, right, near, far);
          if (m === left) x = c.x - c.hw - r;
          else if (m === right) x = c.x + c.hw + r;
          else if (m === near) z = c.z - c.hd - r;
          else z = c.z + c.hd + r;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return { x, z };
}

// ---------------------------------------------------------------- path finding ("Where next?")
const CELL = 0.5;
const HALF = 14;
const N = Math.round((HALF * 2) / CELL) + 1;
const ARRIVE_R = 0.5; // how much room the walker needs

const cellX = (i: number) => -HALF + i * CELL;
const toCell = (v: number) => Math.max(0, Math.min(N - 1, Math.round((v + HALF) / CELL)));

function blockedMap(): Uint8Array {
  if (grid) return grid;
  const g = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = cellX(i);
      const z = cellX(j);
      const p = resolve(x, z, ARRIVE_R);
      g[j * N + i] = Math.hypot(p.x - x, p.z - z) > 0.01 || Math.hypot(x, z) > 13.2 ? 1 : 0;
    }
  }
  grid = g;
  return g;
}

/** Can she walk the straight line between two points? */
function clearLine(a: { x: number; z: number }, b: { x: number; z: number }) {
  const g = blockedMap();
  const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CELL * 0.5)));
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    if (g[toCell(a.z + (b.z - a.z) * t) * N + toCell(a.x + (b.x - a.x) * t)]) return false;
  }
  return true;
}

/**
 * A walkable route from (sx, sz) toward (gx, gz) around houses, trees and props, as a few
 * waypoints. If the goal itself is inside something solid, the route ends at the nearest free
 * spot, and `reach` says how close to the goal that is (so "arrived" can be judged fairly).
 */
export function findPath(sx: number, sz: number, gx: number, gz: number): { points: { x: number; z: number }[]; reach: number } {
  const g = blockedMap();
  const start = toCell(sz) * N + toCell(sx);
  // the goal: the free cell nearest to the target
  let goal = toCell(gz) * N + toCell(gx);
  if (g[goal]) {
    let best = Infinity;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        if (g[j * N + i]) continue;
        const d = Math.hypot(cellX(i) - gx, cellX(j) - gz);
        if (d < best) {
          best = d;
          goal = j * N + i;
        }
      }
    }
  }
  const reach = Math.hypot(cellX(goal % N) - gx, cellX(Math.floor(goal / N)) - gz);
  // A* over the grid (8 neighbours, no corner cutting)
  const cost = new Float32Array(N * N).fill(Infinity);
  const from = new Int32Array(N * N).fill(-1);
  const open: number[] = [start];
  cost[start] = 0;
  const h = (c: number) => Math.hypot((c % N) - (goal % N), Math.floor(c / N) - Math.floor(goal / N));
  const done = new Uint8Array(N * N);
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (cost[open[k]] + h(open[k]) < cost[open[bi]] + h(open[bi])) bi = k;
    const cur = open.splice(bi, 1)[0];
    if (done[cur]) continue;
    done[cur] = 1;
    if (cur === goal) break;
    const cx = cur % N;
    const cz = Math.floor(cur / N);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const nc = nz * N + nx;
        if (g[nc] || done[nc]) continue;
        if (dx && dz && (g[cz * N + nx] || g[nz * N + cx])) continue;
        const c = cost[cur] + (dx && dz ? 1.414 : 1);
        if (c < cost[nc]) {
          cost[nc] = c;
          from[nc] = cur;
          open.push(nc);
        }
      }
    }
  }
  if (cost[goal] === Infinity) return { points: [{ x: gx, z: gz }], reach: 0 };
  const raw: { x: number; z: number }[] = [];
  for (let c = goal; c !== -1; c = from[c]) raw.push({ x: cellX(c % N), z: cellX(Math.floor(c / N)) });
  raw.reverse();
  // string-pull: keep only the corners we actually need
  const points: { x: number; z: number }[] = [];
  let anchor = { x: sx, z: sz };
  for (let k = 1; k < raw.length; k++) {
    if (!clearLine(anchor, raw[k])) {
      points.push(raw[k - 1]);
      anchor = raw[k - 1];
    }
  }
  points.push(raw[raw.length - 1]);
  return { points, reach };
}
