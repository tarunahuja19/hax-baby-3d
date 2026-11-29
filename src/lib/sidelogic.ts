// Pure maths for the Postmaster's round (the three optional challenges in the 3D walk):
// where the hidden kittens, the shy critters and the parcel pads go, and how long a fair parcel dash takes.
// No React and no three.js in here, so the self-test can run it.
import type { Collider } from "./colliders";

export type Pt = { x: number; z: number };
export type SideLayout = {
  kittens: Pt[]; // tucked behind houses and trees
  critters: Pt[]; // where the shy flyers live
  crate: Pt; // the glowing parcel
  pads: Pt[]; // delivery pads, in order
};

/** Signed distance from a point to the nearest solid thing (negative = inside it). Infinity when nothing is solid. */
export function clearance(x: number, z: number, list: Collider[]): number {
  let best = Infinity;
  for (const c of list) {
    let d: number;
    if (c.kind === "circle") d = Math.hypot(x - c.x, z - c.z) - c.r;
    else {
      const dx = Math.abs(x - c.x) - c.hw;
      const dz = Math.abs(z - c.z) - c.hd;
      d = dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz); // inside: negative
    }
    if (d < best) best = d;
  }
  return best;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * Deterministic placement from a seeded random generator, so the same missing URL always hides
 * the kittens in the same places. `avoid` are spots to keep clear (the four letters, the start).
 */
export function buildSideLayout(rnd: () => number, colliders: Collider[], avoid: Pt[], radius: number): SideLayout {
  const start = { x: 0, z: 3 }; // where the visitor arrives
  const cands: { p: Pt; c: number; r: number }[] = [];
  for (let i = 0; i < 900; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 2.5 + rnd() * (radius - 4.5);
    const p = { x: Math.cos(a) * r, z: Math.sin(a) * r };
    const c = clearance(p.x, p.z, colliders);
    if (c < 1.0) continue; // the visitor must be able to stand there
    if (avoid.some((q) => dist(p, q) < 3)) continue;
    cands.push({ p, c, r });
  }

  // kittens: prefer spots tucked right beside something solid and away from the middle
  const far = cands.filter((k) => dist(k.p, start) >= 8); // never in sight at the start
  const tucked = far.filter((k) => k.c < 2.6 && k.r > 5).sort((a, b) => a.c - b.c);
  const pool = tucked.length >= 12 ? tucked : far.length >= 12 ? far : cands.filter((k) => k.r > 4);
  const kittens: Pt[] = [];
  for (const k of [...pool].sort(() => rnd() - 0.5)) {
    if (kittens.length === 3) break;
    if (kittens.every((q) => dist(q, k.p) >= 7)) kittens.push(k.p);
  }
  for (const k of cands) if (kittens.length < 3 && kittens.every((q) => dist(q, k.p) >= 4)) kittens.push(k.p);

  // critters: spread around the island
  const critters: Pt[] = [];
  for (const k of [...cands].sort(() => rnd() - 0.5)) {
    if (critters.length === 6) break;
    if (k.r > 4 && dist(k.p, start) >= 8 && critters.every((q) => dist(q, k.p) >= 3.5)) critters.push(k.p);
  }
  while (critters.length < 6) critters.push({ x: Math.cos(critters.length * 1.05) * 6, z: Math.sin(critters.length * 1.05) * 6 });

  // the parcel: not too near the start (it would trigger at once), then three pads far apart (hard but fair)
  const roomy = cands.filter((k) => k.c >= 1.3);
  const crate = (roomy.filter((k) => dist(k.p, start) > 3.5 && dist(k.p, start) < 7)[0] ?? roomy[0] ?? cands[0]).p;
  const pads: Pt[] = [];
  let from = crate;
  for (let leg = 0; leg < 3; leg++) {
    let best: Pt | null = null;
    let bestScore = -1;
    for (let i = 0; i < 60; i++) {
      const k = roomy[Math.floor(rnd() * roomy.length)];
      if (!k) break;
      if (pads.some((q) => dist(q, k.p) < 8) || dist(crate, k.p) < 7) continue;
      const d = dist(from, k.p);
      if (d < 8) continue;
      const score = d + rnd() * 3; // far, with a little luck so it is not always the farthest
      if (score > bestScore) {
        bestScore = score;
        best = k.p;
      }
    }
    if (!best) best = roomy[(leg * 37) % Math.max(1, roomy.length)]?.p ?? crate;
    pads.push(best);
    from = best;
  }
  return { kittens, critters, crate, pads };
}

/** Length of a polyline. */
export function routeLength(points: Pt[], from: Pt): number {
  let len = 0;
  let prev = from;
  for (const p of points) {
    len += dist(prev, p);
    prev = p;
  }
  return len;
}

/**
 * Seconds for the whole parcel dash: the shortest route at walking pace, plus slack for turning and
 * for choosing the way. Tight enough to feel like a challenge, loose enough to always be possible.
 */
export function parcelSeconds(totalMetres: number, speed = 3.2): number {
  return Math.round((totalMetres / speed) * 1.4 + 6);
}

/** How warm (0 cold .. 1 burning) a kitten this far away feels. */
export function warmth(d: number): number {
  return Math.max(0, Math.min(1, 1 - (d - 1.5) / 13)) ** 1.6;
}

/** Word for a warmth value (the HUD translates the key). */
export function warmthKey(w: number): "ice" | "cold" | "cool" | "warm" | "hot" | "burning" {
  return w > 0.82 ? "burning" : w > 0.6 ? "hot" : w > 0.38 ? "warm" : w > 0.2 ? "cool" : w > 0.07 ? "cold" : "ice";
}
