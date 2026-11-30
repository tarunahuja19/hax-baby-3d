// The pieces the neighbourhood is made of, built from parts the way the real things are: walls on stone
// footings with quoins and timber, roofs of separate tiles, framed windows with shutters and sills,
// panelled doors, turned lamp posts, leafy trees. Footprints (and so the colliders, the map and the
// path finding) are the same as the simple shapes they replace; only the looks are richer.

import type { Collider } from "../lib/colliders";
import type { Kit3D } from "./kit3d";

export const WALLS = ["#f6dcae", "#eebfa8", "#bcd9bf", "#f3e2a0", "#b9d3e2", "#dcc3e2"];
export const ROOFS = ["#b4493f", "#c8703f", "#5b7392", "#8a5a3c", "#7c5a86"];
export const ACCENT = ["#3f857c", "#b85a70", "#4c6fae", "#c07f2e"];
export const DOORS = ["#7c4a34", "#37746c", "#a8434a", "#44639c"];
export const WOOD = "#8f623f";
export const TIMBER = "#5f412e";
export const CREAM = "#f4ead6";
export const IRON = "#3b3640";
export const FOOT = "#b3a796";
export const FLOWERS = ["#ff6f96", "#ffc72e", "#ff8a52", "#a184e8", "#ffffff"];
export const LEAVES = ["#5d9a3c", "#6fa83f", "#4f8f45", "#7fae3a"];

export type At = { x: number; z: number; rot: number };
/** Local (lx, lz) of a frame -> world x, z. */
export const toWorld = (f: At, lx: number, lz: number): [number, number] => [f.x + lx * Math.cos(f.rot) + lz * Math.sin(f.rot), f.z - lx * Math.sin(f.rot) + lz * Math.cos(f.rot)];

/** A little bank of flowers: leaves with blossoms peeping out on top and in front. */
export function blossoms(k: Kit3D, x: number, y: number, z: number, w: number, d: number, h: number, shift = 0) {
  const n = Math.max(1, Math.round(w / 0.3));
  for (let i = 0; i < n; i++) k.leaves(x + ((i + 0.5) / n - 0.5) * w, y + h * 0.42, z, (w / n) * 0.62, h * 0.5, d * 0.6, "#5a8f3d", 16, 0.17, false);
  const m = Math.round(w * 13);
  for (let i = 0; i < m; i++) {
    const c = FLOWERS[(i + shift) % FLOWERS.length];
    const bx = x + (k.rnd() - 0.5) * w;
    const by = y + h * (0.45 + k.rnd() * 0.5);
    const bz = z + (k.rnd() - 0.35) * d;
    k.ball(bx, by, bz, 0.032 + k.rnd() * 0.02, k.vary(c, 0.08), 0, { m: "foliage", sy: 0.7, ao: false });
    if (i % 2) k.ball(bx, by + 0.025, bz + 0.01, 0.014, "#ffe9a0", 0, { m: "foliage", ao: false });
  }
}

/** A framed window: deep jambs, sill and lintel, glass set back, glazing bars, louvred shutters, flower box. */
export function windowAt(k: Kit3D, x: number, y: number, z: number, accent: string, flowers = true, w = 0.72, h = 0.86, shutters = true) {
  const y0 = y - h / 2;
  const j = 0.075;
  k.box(x, y0, z - 0.02, w, h, 0.05, "#ffffff", { list: "glass" });
  for (const s of [-1, 1]) k.box(x + s * (w / 2 + j / 2 - 0.01), y0 - 0.02, z + 0.04, j, h + 0.04, 0.16, CREAM, { m: "trim" });
  k.box(x, y0 + h, z + 0.05, w + j * 2 + 0.1, 0.1, 0.2, CREAM, { m: "trim" }); // head
  k.box(x, y0 + h + 0.1, z + 0.06, w + j * 2 + 0.18, 0.045, 0.26, "#d8c9ae", { m: "stone" }); // drip mould
  k.box(x, y0 - 0.07, z + 0.08, w + j * 2 + 0.14, 0.07, 0.28, "#cfc2ab", { m: "stone" }); // sill
  k.box(x, y0, z + 0.02, 0.035, h, 0.04, CREAM, { m: "trim", round: 0 }); // glazing bars
  for (const t of [0.36, 0.68]) k.box(x, y0 + h * t, z + 0.02, w, 0.03, 0.04, CREAM, { m: "trim", round: 0 });
  for (const s of [-1, 1]) k.box(x + s * (w / 2 - 0.025), y0, z + 0.02, 0.05, h, 0.05, CREAM, { m: "trim", round: 0 });
  if (shutters) {
    const sw = w * 0.4;
    for (const s of [-1, 1]) {
      const sx = x + s * (w / 2 + j + sw / 2 + 0.01);
      k.box(sx, y0, z + 0.035, sw, h, 0.03, k.vary(accent, 0.04).multiplyScalar(0.75), { m: "wood", round: 0 });
      for (const e of [-1, 1]) k.box(sx + e * (sw / 2 - 0.022), y0, z + 0.06, 0.045, h, 0.045, accent, { m: "wood", round: 0.008 });
      for (const t of [0, 0.47, 0.94]) k.box(sx, y0 + h * t, z + 0.06, sw, 0.055, 0.045, accent, { m: "wood", round: 0.008 });
      const slats = 9;
      for (let i = 0; i < slats; i++) k.box(sx, y0 + 0.07 + (i * (h - 0.14)) / slats, z + 0.056, sw - 0.06, 0.05, 0.016, accent, { m: "wood", round: 0, rotX: 0.5 });
      k.ball(sx - s * (sw / 2 + 0.0), y0 + h * 0.5, z + 0.09, 0.02, IRON, 0, { m: "metal" });
    }
  }
  if (flowers) {
    k.box(x, y0 - 0.26, z + 0.22, w + 0.16, 0.18, 0.22, WOOD, { m: "wood" });
    for (const s of [-1, 1]) k.box(x + s * w * 0.35, y0 - 0.3, z + 0.16, 0.05, 0.06, 0.3, IRON, { m: "metal", round: 0 });
    k.box(x, y0 - 0.09, z + 0.22, w + 0.1, 0.02, 0.17, "#4a3427", { m: "stone", round: 0 });
    blossoms(k, x, y0 - 0.1, z + 0.24, w + 0.1, 0.24, 0.26, Math.floor(k.rnd() * 5));
  }
}

/** A panelled door in a moulded frame, with a brass handle, a glazed light and two worn steps. */
export function doorAt(k: Kit3D, x: number, z: number, color: string, h = 1.5, steps = true) {
  const w = 0.82;
  for (const s of [-1, 1]) k.box(x + s * (w / 2 + 0.06), 0, z + 0.03, 0.13, h + 0.1, 0.18, CREAM, { m: "trim" });
  k.box(x, h + 0.04, z + 0.04, w + 0.4, 0.14, 0.22, CREAM, { m: "trim" });
  k.box(x, h + 0.18, z + 0.06, w + 0.5, 0.05, 0.3, "#d8c9ae", { m: "stone" });
  k.box(x, 0.1, z, w, h - 0.06, 0.07, color, { m: "wood" });
  for (const s of [-1, 1]) {
    k.box(x + s * 0.18, 0.2, z + 0.035, 0.25, h * 0.32, 0.035, k.vary(color, 0.05), { m: "wood", round: 0.012 });
    if (h > 1.2) k.box(x + s * 0.18, 0.24 + h * 0.34, z + 0.035, 0.25, h * 0.2, 0.035, k.vary(color, 0.05), { m: "wood", round: 0.012 });
  }
  k.box(x, h * 0.72, z + 0.02, 0.5, h * 0.18, 0.045, "#ffffff", { list: "glass" });
  for (const s of [-1, 0, 1]) k.box(x + s * 0.25, h * 0.71, z + 0.045, 0.035, h * 0.2, 0.03, CREAM, { m: "trim", round: 0 });
  for (const t of [0.71, 0.9]) k.box(x, h * t, z + 0.045, 0.53, 0.035, 0.03, CREAM, { m: "trim", round: 0 });
  k.lathe(x + 0.31, h * 0.47, z + 0.04, [[0.035, 0], [0.035, 0.012], [0.014, 0.02], [0.014, 0.05], [0.034, 0.065], [0.03, 0.09], [0, 0.1]], "#d9a93a", 12, { m: "metal", rotX: Math.PI / 2 });
  k.box(x, h * 0.36, z + 0.05, 0.18, 0.035, 0.02, "#d9a93a", { m: "metal", round: 0 }); // letter slot
  if (steps) {
    k.box(x, 0, z + 0.3, 1.3, 0.1, 0.62, "#b9ad9b", { m: "stone", round: 0.04 });
    k.box(x, 0.06, z + 0.2, 1.02, 0.1, 0.36, "#c4b9a7", { m: "stone", round: 0.04 });
  }
}

/** A small wrought lantern on the wall. */
function wallLamp(k: Kit3D, x: number, y: number, z: number) {
  k.box(x, y - 0.1, z, 0.08, 0.24, 0.03, IRON, { m: "metal", round: 0 });
  k.tube([[x, y, z], [x, y + 0.08, z + 0.1], [x, y + 0.02, z + 0.19]], 0.014, IRON, { m: "metal" }, 8, 5);
  k.cyl(x, y - 0.17, z + 0.19, 0.07, 0.05, 0.16, "#ffe2a0", 6, { m: "paint", ao: false });
  k.cyl(x, y - 0.01, z + 0.19, 0.012, 0.1, 0.07, IRON, 6, { m: "metal" });
}

/** The stone footing: separate blocks of different lengths along a wall (front and sides). */
function footing(k: Kit3D, w: number, d: number, doorX: number | null = null, doorW = 1.1) {
  const run = (len: number, put: (t: number, l: number) => unknown) => {
    let t = -len / 2;
    while (t < len / 2 - 0.05) {
      const l = Math.min(len / 2 - t, 0.3 + k.rnd() * 0.28);
      put(t + l / 2, l);
      t += l;
    }
  };
  for (const s of [-1, 1]) {
    run(w + 0.12, (t, l) => !(s === 1 && doorX !== null && Math.abs(t - doorX) < doorW / 2 + l / 2 - 0.05) && k.box(t, 0, (s * d) / 2, l - 0.015, 0.2 + k.rnd() * 0.06, 0.16, k.vary(FOOT, 0.14), { m: "stone", round: 0.035 }));
    run(d + 0.12, (t, l) => k.box((s * w) / 2, 0, t, 0.16, 0.2 + k.rnd() * 0.06, l - 0.015, k.vary(FOOT, 0.14), { m: "stone", round: 0.035 }));
  }
}

/** Corner stones, long and short by turns. */
function quoins(k: Kit3D, w: number, d: number, h: number) {
  const n = Math.max(4, Math.round((h - 0.2) / 0.27));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const long = i % 2;
        k.box(sx * (w / 2 - (long ? 0.13 : 0.07)), 0.22 + (i * (h - 0.24)) / n, sz * (d / 2 - (long ? 0.07 : 0.13)), long ? 0.32 : 0.2, (h - 0.24) / n - 0.018, long ? 0.2 : 0.32, k.vary("#cdbfa8", 0.1), { m: "stone", round: 0.025 });
      }
    }
  }
}

function chimney(k: Kit3D, x: number, y: number, z: number, w: number, h: number) {
  k.box(x, y, z, w, h, w, "#a8614c", { m: "brick", ao: false, round: 0.015 });
  k.box(x, y + h - 0.02, z, w + 0.1, 0.07, w + 0.1, "#b9ad9b", { m: "stone", ao: false });
  k.box(x, y + h + 0.05, z, w + 0.02, 0.06, w + 0.02, "#a8614c", { m: "brick", ao: false, round: 0.01 });
  for (const s of w > 0.42 ? [-0.5, 0.5] : [0]) k.lathe(x + s * w * 0.5, y + h + 0.1, z, [[0.09, 0], [0.075, 0.05], [0.07, 0.2], [0.09, 0.22], [0.085, 0.27], [0.05, 0.27]], "#b8674a", 12, { m: "clay", ao: false });
}

/** Ivy climbing a wall from the ground: leafy clumps along a wandering stem. */
function ivy(k: Kit3D, x: number, z: number, h: number) {
  let px = x;
  const pts: [number, number, number][] = [];
  for (let y = 0.1; y < h; y += 0.26) {
    px += (k.rnd() - 0.5) * 0.18;
    pts.push([px, y, z + 0.02]);
    const s = 0.24 * (1.15 - (y / h) * 0.6);
    k.leaves(px, y, z + 0.03, s, s, 0.09, "#4f8a3d", 22, 0.2, false);
  }
  if (pts.length > 2) k.tube(pts, 0.02, "#5d4632", { m: "bark" }, 12, 5);
}

function downpipe(k: Kit3D, x: number, z: number, h: number) {
  k.tube([[x, h + 0.02, z + 0.22], [x, h - 0.12, z + 0.2], [x, h - 0.26, z + 0.07], [x, h * 0.5, z + 0.06], [x, 0.14, z + 0.06], [x, 0.06, z + 0.16]], 0.036, "#6d6670", { m: "metal" }, 22, 8);
}

// ----------------------------------------------------------------------------- houses
type House = { collider: Collider };
const boxOf = (f: At, w: number, d: number): Collider => ({ kind: "box", x: f.x, z: f.z, hw: Math.abs(f.rot) > 1 ? d / 2 : w / 2, hd: Math.abs(f.rot) > 1 ? w / 2 : d / 2 });

/** A plastered cottage with corner stones, a tiled roof, a brick chimney and ivy. */
export function cottage(k: Kit3D, f: At, w: number, d: number, h: number, wall: string, roof: string, accent: string, door: string): House {
  k.at(f.x, f.z, f.rot);
  const q = Math.max(0.72, Math.min(1, w / 3.5));
  k.box(0, 0, 0, w, h, d, wall, { round: 0.02 });
  footing(k, w, d, 0);
  quoins(k, w, d, h);
  k.roof(0, h, 0, d + 0.5, 1.25, w + 0.5, roof, wall, { rotY: Math.PI / 2 });
  chimney(k, w * 0.28, h + 0.35, -d * 0.16, 0.4, 1.15);
  doorAt(k, 0, d / 2, door, 1.5 * Math.max(0.85, q));
  // a little tiled porch on brackets
  const py = 1.5 * Math.max(0.85, q) + 0.36;
  k.box(0, py, d / 2 + 0.3, 1.3 * q, 0.06, 0.66, "#8a6248", { m: "wood", rotX: 0.42 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) k.box((c - 2.5) * 0.215 * q + (r % 2 ? 0.05 : -0.05) * q, py + 0.2 - r * 0.073, d / 2 + 0.09 + r * 0.155, 0.2 * q, 0.035, 0.2, k.vary(roof, 0.12), { m: "clay", rotX: 0.34, round: 0.012, ao: false });
  for (const s of [-1, 1]) k.tube([[s * 0.52 * q, py - 0.42, d / 2 + 0.04], [s * 0.52 * q, py - 0.2, d / 2 + 0.3], [s * 0.52 * q, py - 0.08, d / 2 + 0.52]], 0.03, TIMBER, { m: "wood" }, 8, 6);
  wallLamp(k, 0.66 * q, 1.42, d / 2 + 0.02);
  windowAt(k, -w * 0.335, 1.2, d / 2, accent, true, 0.6 * q, 0.84 * q);
  windowAt(k, w * 0.335, 1.2, d / 2, accent, true, 0.6 * q, 0.84 * q);
  // the gable ends
  for (const s of [-1, 1]) {
    k.at(...toWorld(f, (s * w) / 2, 0), f.rot + (s * Math.PI) / 2);
    windowAt(k, 0, 1.2, 0, accent, false, 0.6 * q, 0.8 * q);
    k.cyl(0, h + 0.46, 0.0, 0.17, 0.17, 0.06, "#4a4650", 20, { m: "metal", rotX: Math.PI / 2, ao: false }); // round loft vent
    ivy(k, (s * d) / 3.2, 0.03, h * 0.85);
  }
  k.at(f.x, f.z, f.rot);
  downpipe(k, -w / 2 + 0.16, d / 2, h);
  return { collider: boxOf(f, w, d) };
}

/** A half-timbered townhouse: brick below, beams and plaster above, the upper floor jutting out a little. */
export function townhouse(k: Kit3D, f: At, w: number, d: number, h: number, wall: string, roof: string, accent: string, door: string): House {
  k.at(f.x, f.z, f.rot);
  const q = Math.max(0.7, Math.min(1, w / 3.5));
  const fl = h * 0.52;
  k.box(0, 0, 0, w - 0.06, fl, d - 0.06, "#b0715a", { m: "brick", round: 0.015 });
  footing(k, w - 0.06, d - 0.06, -w * 0.22);
  k.box(0, fl, 0, w + 0.14, h - fl, d + 0.14, wall, { round: 0.02, ao: false });
  // the beam ends that carry the upper floor
  const ends = Math.round(w / 0.36);
  for (let i = 0; i < ends; i++) k.box(((i + 0.5) / ends - 0.5) * w, fl - 0.1, d / 2 + 0.02, 0.11, 0.12, 0.26, TIMBER, { m: "wood" });
  // timber frame on the three visible faces
  const frame = (fx: number, fz: number, rot: number, len: number) => {
    k.at(...toWorld(f, fx, fz), f.rot + rot);
    const H = h - fl;
    k.box(0, fl, 0, len, 0.15, 0.08, TIMBER, { m: "wood" });
    k.box(0, h - 0.14, 0, len, 0.14, 0.08, TIMBER, { m: "wood" });
    const bays = 4;
    for (let i = 0; i <= bays; i++) k.box((i / bays - 0.5) * (len - 0.12), fl, 0, 0.12, H, 0.08, k.vary(TIMBER, 0.05), { m: "wood" });
    for (const s of [-1, 1]) {
      // curved braces in the outer bays
      const x0 = s * (len / 2 - 0.1);
      const x1 = s * (len / 2 - len / bays + 0.04);
      k.tube([[x0, fl + 0.14, 0.015], [x0 + (x1 - x0) * 0.35, fl + H * 0.42, 0.015], [x1, h - 0.16, 0.015]], 0.052, TIMBER, { m: "wood" }, 8, 4);
    }
  };
  frame(0, d / 2 + 0.07, 0, w + 0.14);
  frame(w / 2 + 0.07, 0, Math.PI / 2, d + 0.14);
  frame(-w / 2 - 0.07, 0, -Math.PI / 2, d + 0.14);
  k.at(f.x, f.z, f.rot);
  k.roof(0, h, 0, d + 0.6, 1.2, w + 0.6, roof, wall, { rotY: Math.PI / 2 });
  chimney(k, -w * 0.3, h + 0.3, -d * 0.15, 0.46, 1.2);
  const dh = Math.min(1.5, fl - 0.35);
  doorAt(k, -w * 0.22, d / 2 - 0.03, door, dh);
  wallLamp(k, -w * 0.22 + 0.72, dh * 0.9, d / 2 - 0.01);
  windowAt(k, w * 0.23, Math.min(1.05, fl * 0.62), d / 2 - 0.03, accent, false, 0.66 * q, Math.min(0.78, fl * 0.5), q > 0.85);
  windowAt(k, -w * 0.25, fl + (h - fl) * 0.52, d / 2 + 0.07, accent, true, 0.58 * q, 0.66 * q, false);
  windowAt(k, w * 0.25, fl + (h - fl) * 0.52, d / 2 + 0.07, accent, true, 0.58 * q, 0.66 * q, false);
  for (const s of [-1, 1]) {
    k.at(...toWorld(f, s * (w / 2 + 0.07), 0), f.rot + (s * Math.PI) / 2);
    windowAt(k, 0.0, fl + (h - fl) * 0.52, 0, accent, false, 0.5 * q, 0.62 * q, false);
  }
  k.at(f.x, f.z, f.rot);
  downpipe(k, w / 2 - 0.1, d / 2 + 0.04, h);
  return { collider: boxOf(f, w, d) };
}

/** A round stone-footed tower with a pointed tiled roof and a weathercock ball. */
export function tower(k: Kit3D, f: At, r: number, h: number, wall: string, roof: string, accent: string, door: string): House {
  k.at(f.x, f.z, f.rot);
  k.lathe(0, 0, 0, [[r, 0], [r * 0.985, h * 0.5], [r, h]], wall, 36);
  for (let row = 0; row < 3; row++) {
    const n = Math.round((2 * Math.PI * r) / 0.42);
    for (let i = 0; i < n; i++) {
      const a = ((i + row * 0.5) / n) * Math.PI * 2;
      if (Math.cos(a) > Math.cos(0.75 / r)) continue; // the doorway
      k.box(Math.sin(a) * r, row * 0.21, Math.cos(a) * r, 0.4, 0.2, 0.15, k.vary(FOOT, 0.14), { m: "stone", round: 0.035, rotY: a });
    }
  }
  // scattered stones showing through the plaster, and a ring of corbels under the eaves
  for (let i = 0; i < 16; i++) {
    const a = 1.9 + k.rnd() * 2.5; // round the back, away from the door and the windows
    k.box(Math.sin(a) * (r - 0.03), 0.75 + k.rnd() * (h - 1.1), Math.cos(a) * (r - 0.03), 0.2 + k.rnd() * 0.14, 0.12, 0.1, k.vary("#cdbfa8", 0.12), { m: "stone", round: 0.03, rotY: a });
  }
  const c = Math.round((2 * Math.PI * r) / 0.34);
  for (let i = 0; i < c; i++) {
    const a = (i / c) * Math.PI * 2;
    k.box(Math.sin(a) * (r + 0.06), h - 0.2, Math.cos(a) * (r + 0.06), 0.1, 0.18, 0.24, TIMBER, { m: "wood", rotY: a });
  }
  k.coneRoof(0, h, 0, r + 0.42, 1.75, roof);
  k.lathe(0, h + 1.66, 0, [[0.09, 0], [0.05, 0.08], [0.1, 0.16], [0.1, 0.22], [0.03, 0.3], [0.02, 0.5], [0, 0.54]], "#d9a93a", 12, { m: "metal", ao: false });
  doorAt(k, 0, r - 0.05, door, 1.4);
  if (h > 2.72) windowAt(k, 0, h - 0.5, r - 0.03, accent, false, 0.44, 0.46, false);
  for (const s of [-1, 1]) {
    k.at(f.x, f.z, f.rot + s * 1.25);
    windowAt(k, 0, 1.3, r - 0.02, accent, true, 0.5, 0.7, false);
  }
  k.at(f.x, f.z, f.rot + 2.3);
  ivy(k, 0, r - 0.02, h * 0.8);
  k.at(f.x, f.z, f.rot);
  return { collider: { kind: "circle", x: f.x, z: f.z, r: r + 0.1 } };
}

/** The café: brick below, cream plaster above, two big shop windows, a scalloped awning and planters. */
export function cafe(k: Kit3D, cx: number, cz: number): Collider {
  const W = 5.6;
  const D = 3.8;
  const H = 2.9;
  k.at(cx, cz, Math.PI);
  k.box(0, 0, 0, W, H, D, "#f7e3c3", { round: 0.02 });
  for (const s of [-1, 1]) {
    k.box(s * 1.72, 0, 0, W / 2 - 0.58, 0.62, D + 0.06, "#a8614c", { m: "brick", round: 0.015 });
    k.box(s * 1.74, 0.6, 0, W / 2 - 0.56, 0.07, D + 0.12, "#cfc2ab", { m: "stone" });
  }
  footing(k, W + 0.06, D + 0.06, 0);
  quoins(k, W, D, H);
  k.roof(0, H, 0, D + 0.9, 1.7, W + 0.7, "#a6403c", "#f7e3c3", { rotY: Math.PI / 2 });
  chimney(k, -W * 0.3, H + 0.5, -D * 0.18, 0.52, 1.5);
  const shop = "#6a4630";
  for (const x of [-1.75, 1.75]) {
    k.box(x, 0.72, D / 2 - 0.02, 1.6, 1.22, 0.06, "#ffffff", { list: "glass" });
    for (const s of [-1, 1]) k.box(x + s * 0.84, 0.64, D / 2 + 0.05, 0.12, 1.4, 0.2, shop, { m: "wood" });
    k.box(x, 1.93, D / 2 + 0.05, 1.8, 0.14, 0.22, shop, { m: "wood" });
    k.box(x, 0.62, D / 2 + 0.1, 1.9, 0.1, 0.34, shop, { m: "wood" });
    for (const s of [-0.27, 0.27]) k.box(x + s, 0.72, D / 2 + 0.02, 0.05, 1.22, 0.06, shop, { m: "wood", round: 0 });
    k.box(x, 1.58, D / 2 + 0.02, 1.6, 0.05, 0.06, shop, { m: "wood", round: 0 });
    // panels under the window
    for (const s of [-0.42, 0.42]) k.box(x + s, 0.16, D / 2 + 0.06, 0.74, 0.4, 0.05, "#7d5439", { m: "wood" });
  }
  doorAt(k, 0, D / 2, "#37746c", 1.85);
  // the striped awning with a scalloped valance, on iron arms
  const n = 10;
  const aw = 5.0 / n;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? CREAM : "#b5434a";
    const x = -2.5 + aw * (i + 0.5);
    k.box(x, 2.12, D / 2 + 0.58, aw, 0.03, 1.25, c, { rotX: 0.34, m: "cloth", round: 0 });
    k.box(x, 1.76, D / 2 + 1.165, aw, 0.16, 0.02, c, { m: "cloth", round: 0 });
    k.cyl(x, 1.75, D / 2 + 1.165, aw / 2, aw / 2, 0.02, c, 14, { m: "cloth", rotX: Math.PI / 2 });
  }
  for (const x of [-2.4, 2.4]) k.tube([[x, 1.75, D / 2 + 0.03], [x, 1.78, D / 2 + 0.6], [x, 1.9, D / 2 + 1.1]], 0.022, IRON, { m: "metal" }, 8, 6);
  // sign board and lamps over it
  k.box(0, 2.42, D / 2 + 0.05, 2.9, 0.5, 0.09, WOOD, { m: "wood", round: 0.03 });
  for (const x of [-1.95, 1.95]) wallLamp(k, x, 2.72, D / 2 + 0.02);
  // planters
  for (const x of [-2.4, 2.4]) {
    k.box(x, 0, D / 2 + 0.9, 0.9, 0.38, 0.42, WOOD, { m: "wood" });
    for (const s of [-1, 1]) k.box(x, 0.06 + (s + 1) * 0.13, D / 2 + 0.9, 0.94, 0.04, 0.46, IRON, { m: "metal", round: 0 });
    blossoms(k, x, 0.36, D / 2 + 0.9, 0.82, 0.4, 0.4, x > 0 ? 1 : 3);
  }
  return { kind: "box", x: cx, z: cz, hw: W / 2, hd: D / 2 };
}

// ----------------------------------------------------------------------------- street furniture and plants
export function mailbox(k: Kit3D, x: number, z: number, rot = 0) {
  const f = { ...k.frame };
  k.at(x, z, rot);
  k.box(0, 0, 0, 0.09, 0.86, 0.09, TIMBER, { m: "wood" });
  k.tube([[0, 0.55, 0.02], [0, 0.72, 0.1], [0, 0.82, 0.17]], 0.025, TIMBER, { m: "wood" }, 6, 5);
  k.box(0, 0.84, 0, 0.3, 0.17, 0.5, "#b93a36", { m: "paint", round: 0.02 });
  k.cyl(0, 0.76, 0, 0.15, 0.15, 0.5, "#c9443f", 20, { m: "paint", rotX: Math.PI / 2 }); // the barrel top
  k.cyl(0, 0.995, 0.25, 0.152, 0.152, 0.02, "#a8322f", 20, { m: "paint", rotX: Math.PI / 2 });
  k.box(0, 0.98, 0.265, 0.07, 0.02, 0.03, "#d9a93a", { m: "metal", round: 0 });
  k.box(0.165, 0.94, 0.05, 0.018, 0.22, 0.03, "#e8b62e", { m: "paint", round: 0 });
  k.box(0.165, 1.1, 0.09, 0.018, 0.09, 0.11, "#e8b62e", { m: "paint", round: 0 });
  k.at(f.x, f.z, f.rot, f.y);
}

/** kind 0: a round leafy tree, 1: a fir, 2: a cherry in blossom. y = ground height. */
export function tree(k: Kit3D, kind: number, x: number, z: number, s: number, y = 0) {
  const f = { ...k.frame };
  k.at(x, z, k.rnd() * 6.28, y - 0.03);
  if (kind === 1) {
    k.lathe(0, 0, 0, [[0.24 * s, 0], [0.16 * s, 0.14 * s], [0.12 * s, 0.6 * s], [0.04 * s, 3.0 * s]], "#6b4a38", 10, { m: "bark" });
    const tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const r = (1.08 - t * 0.92) * s;
      const n = Math.round(52 - t * 28);
      const c = ["#356b3c", "#3f7741", "#4a8045"][i % 3];
      k.cyl(0, (0.62 + t * 2.35) * s, 0, 0, r * 0.5, 0.62 * s, "#1c3a28", 10, { m: "foliage", ao: false });
      k.leaves(0, (0.8 + t * 2.4) * s, 0, r, 0.26 * s, r, c, n, 0.52 * s, false);
    }
  } else {
    const lean = (k.rnd() - 0.5) * 0.16 * s;
    const bark = kind === 2 ? "#8a6a60" : "#92755a";
    k.lathe(0, 0, 0, [[0.33 * s, 0], [0.24 * s, 0.1 * s], [0.18 * s, 0.35 * s], [0.15 * s, 0.8 * s], [0.13 * s, 1.25 * s]], bark, 12, { m: "bark" });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4;
      k.tube([[0, 0.85 * s, 0], [Math.cos(a) * 0.22 * s, 1.18 * s, Math.sin(a) * 0.22 * s], [Math.cos(a) * 0.55 * s + lean, 1.7 * s, Math.sin(a) * 0.55 * s]], 0.06 * s, bark, { m: "bark" }, 8, 6);
      const ra = a + Math.PI * 0.5;
      k.tube([[0, 0.12 * s, 0], [Math.cos(ra) * 0.3 * s, 0.05 * s, Math.sin(ra) * 0.3 * s], [Math.cos(ra) * 0.52 * s, -0.03 * s, Math.sin(ra) * 0.52 * s]], 0.055 * s, bark, { m: "bark" }, 6, 5); // roots
    }
    const c = kind === 2 ? ["#f0a3bd", "#f5b8cc", "#e88fae"] : [LEAVES[Math.floor(k.rnd() * 4)], "#6aa240", "#5b9540"];
    const puffs: [number, number, number, number][] = [
      [0, 1.95, 0, 0.82],
      [0.62, 1.6, 0.2, 0.6],
      [-0.6, 1.66, -0.18, 0.64],
      [0.1, 1.62, -0.62, 0.56],
      [-0.12, 1.55, 0.62, 0.55],
      [0.22, 2.4, 0.12, 0.5],
    ];
    puffs.forEach(([px, py, pz, r], i) => k.leaves(px * s + lean, py * s, pz * s, r * s, r * 0.86 * s, r * s, c[i % 3], i === 0 ? 130 : 92, 0.42 * s));
  }
  k.at(f.x, f.z, f.rot, f.y);
}

export function bush(k: Kit3D, x: number, z: number, s: number, color: string, y = 0, flower: string | null = null) {
  const f = { ...k.frame };
  k.at(x, z, k.rnd() * 6, y);
  k.leaves(0, 0.4 * s, 0, 0.56 * s, 0.46 * s, 0.54 * s, color, 110, 0.32 * s);
  k.leaves(0.36 * s, 0.28 * s, 0.14 * s, 0.36 * s, 0.32 * s, 0.36 * s, color, 36, 0.3 * s);
  k.leaves(-0.34 * s, 0.26 * s, -0.12 * s, 0.34 * s, 0.3 * s, 0.34 * s, color, 34, 0.3 * s);
  if (flower) {
    for (let i = 0; i < 22; i++) {
      const a = k.rnd() * 6.28;
      const t = 0.15 + k.rnd() * 0.8;
      k.ball(Math.cos(a) * 0.55 * s * Math.sqrt(1 - t * t * 0.7), 0.4 * s + t * 0.4 * s, Math.sin(a) * 0.53 * s * Math.sqrt(1 - t * t * 0.7), 0.045 * s, k.vary(flower, 0.08), 0, { m: "foliage", ao: false });
    }
  }
  k.at(f.x, f.z, f.rot, f.y);
}

/** A cast-iron street lamp: turned base, fluted post, scrolls and a glazed lantern (the glass itself lights up at run time). */
export function lamp(k: Kit3D, x: number, z: number) {
  const f = { ...k.frame };
  k.at(x, z, 0);
  k.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.06], [0.16, 0.09], [0.15, 0.2], [0.1, 0.27], [0.115, 0.32], [0.07, 0.4], [0.055, 0.7], [0.07, 0.74], [0.07, 0.78], [0.045, 0.82], [0.036, 1.8], [0.06, 1.84], [0.06, 1.9], [0.035, 1.95], [0.03, 2.06], [0.1, 2.12], [0.1, 2.15], [0, 2.16]], IRON, 16, { m: "metal" });
  k.tube([[-0.24, 1.86, 0], [-0.1, 1.82, 0], [0, 1.86, 0], [0.1, 1.82, 0], [0.24, 1.86, 0]], 0.015, IRON, { m: "metal" }, 14, 5);
  for (const s of [-1, 1]) {
    k.ball(s * 0.25, 1.86, 0, 0.028, IRON, 0, { m: "metal" });
    k.tube([[s * 0.03, 1.98, 0], [s * 0.16, 2.0, 0], [s * 0.14, 2.1, 0], [s * 0.1, 2.12, 0]], 0.012, IRON, { m: "metal" }, 10, 5);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    k.tube([[Math.sin(a) * 0.115, 2.14, Math.cos(a) * 0.115], [Math.sin(a) * 0.18, 2.54, Math.cos(a) * 0.18]], 0.012, IRON, { m: "metal" }, 2, 5);
  }
  k.lathe(0, 2.52, 0, [[0.21, 0], [0.23, 0.02], [0.2, 0.05], [0.1, 0.15], [0.07, 0.2], [0.08, 0.23], [0.03, 0.27], [0.035, 0.32], [0, 0.37]], IRON, 16, { m: "metal" });
  k.at(f.x, f.z, f.rot, f.y);
}

/** A park bench: wooden slats on curled iron ends. */
export function bench(k: Kit3D, x: number, z: number, rot: number) {
  k.at(x, z, rot);
  for (let i = 0; i < 5; i++) k.box(0, 0.42 + (i === 0 ? 0.015 : 0), -0.19 + i * 0.098, 1.5, 0.035, 0.085, k.vary(WOOD, 0.08), { m: "wood", round: 0.012 });
  for (let i = 0; i < 4; i++) k.box(0, 0.54 + i * 0.1, -0.235 - i * 0.026, 1.5, 0.08, 0.032, k.vary(WOOD, 0.08), { m: "wood", round: 0.01, rotX: -0.25 });
  for (const s of [-0.62, 0.62]) {
    k.tube([[s, 0, 0.24], [s, 0.18, 0.18], [s, 0.4, 0.22], [s, 0.41, -0.18], [s, 0.6, -0.27], [s, 0.95, -0.37]], 0.026, IRON, { m: "metal" }, 24, 6);
    k.tube([[s, 0, -0.28], [s, 0.2, -0.2], [s, 0.41, -0.16]], 0.026, IRON, { m: "metal" }, 10, 6);
    k.tube([[s, 0.64, -0.28], [s, 0.68, -0.05], [s, 0.65, 0.18], [s, 0.56, 0.22], [s, 0.42, 0.2]], 0.022, IRON, { m: "metal" }, 18, 6);
  }
}

/** The walls, footing, corner stones, roof and chimney of a small plain house at the current frame. */
export function cottageShell(k: Kit3D, w: number, d: number, h: number, wall: string, roof: string, roofH = 1.4) {
  const big = w > 2.5;
  k.box(0, 0, 0, w, h, d, wall, { round: 0.02 });
  if (big) {
    footing(k, w, d, 0.8);
    quoins(k, w, d, h);
  }
  k.roof(0, h, 0, d + 0.5, roofH, w + 0.5, roof, wall, { rotY: Math.PI / 2 });
  chimney(k, w * 0.28, h + roofH * 0.3, -d * 0.18, big ? 0.42 : 0.26, roofH * 0.85);
}

/** A rose: a bud with two rings of cupped petals. */
export function rose(k: Kit3D, x: number, y: number, z: number, r: number, color: string) {
  k.ball(x, y, z, r * 0.6, k.vary(color, 0.05).multiplyScalar(0.8), 0, { m: "foliage", ao: false });
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    k.ball(x + Math.cos(a) * r * 0.55, y - r * 0.1 + (i % 2) * r * 0.16, z + Math.sin(a) * r * 0.55, r * 0.5, k.vary(color, 0.08), 0, { m: "foliage", ao: false, rotY: -a, sx: 0.5, sy: 0.75 });
  }
}

/** A packing crate of planks with corner posts and a rope handle. */
export function crate(k: Kit3D, x: number, y: number, z: number, w: number, h: number, d: number) {
  k.box(x, y, z, w - 0.06, h - 0.02, d - 0.06, "#8a6238", { m: "wood", round: 0 });
  const n = Math.max(3, Math.round(h / 0.19));
  for (let i = 0; i < n; i++) {
    const yy = y + (i * h) / n;
    for (const s of [-1, 1]) {
      k.box(x, yy, z + s * (d / 2 - 0.02), w, h / n - 0.015, 0.035, k.vary("#c49a63", 0.1), { m: "wood", round: 0.008 });
      k.box(x + s * (w / 2 - 0.02), yy, z, 0.035, h / n - 0.015, d, k.vary("#c49a63", 0.1), { m: "wood", round: 0.008 });
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(x + sx * (w / 2 - 0.04), y, z + sz * (d / 2), 0.1, h, 0.04, k.vary("#a87c48", 0.06), { m: "wood", round: 0.008 });
  k.box(x, y + h - 0.02, z, w + 0.02, 0.04, d + 0.02, k.vary("#c49a63", 0.06), { m: "wood" });
  k.tube([[x - w * 0.16, y + h * 0.62, z + d / 2 + 0.02], [x - w * 0.1, y + h * 0.5, z + d / 2 + 0.05], [x + w * 0.1, y + h * 0.5, z + d / 2 + 0.05], [x + w * 0.16, y + h * 0.62, z + d / 2 + 0.02]], 0.016, "#d8c08a", { m: "wood" }, 10, 5);
}
