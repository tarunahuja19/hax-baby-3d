"use client";

// The solid 3D neighbourhood: real houses with roofs, doors and windows, a café with a striped
// awning, trees, hedges, a cobbled street with curbs and sidewalks, lamp posts, mailboxes,
// benches, bunting, house-name signs made from the URL. Everything is flat-coloured low-poly with
// a thick ink outline and casts shadows, and registers colliders so nothing can be walked through.

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { setColliders } from "../lib/colliders";
import type { Collider } from "../lib/colliders";
import { SPOTS, getQuest, setLamps } from "../lib/quest";
import { mulberry32 } from "../lib/seed";
import type { TimeOfDay } from "../lib/visits";
import { INK, Kit3D } from "./kit3d";
import { lampSpots } from "./layout";
import type { PaperLayout } from "./layout";

const WALLS = ["#ffe9c2", "#f8c9ba", "#cfe8d5", "#fff0a8", "#cde4f2", "#e7d0ee"];
const ROOFS = ["#c9575f", "#e0875a", "#5f7fb0", "#6fa35f", "#8a6bb0"];
const ACCENT = ["#5aa39a", "#d9778c", "#6d8fd0", "#e0a14a"];
const WOOD = "#9a6b4f";
const CREAM = "#fff7e6";
const FLOWERS = ["#ff8aa8", "#ffd23f", "#ff9b6a", "#b69cf0", "#ffffff"];
const GLASS: Record<TimeOfDay, string> = { day: "#bfe8f7", sunset: "#ffd9a6", night: "#ffcf6a" };

/** A 4-band toon ramp (hard but friendly steps). */
export function makeRamp() {
  const t = new THREE.DataTexture(new Uint8Array([120, 180, 232, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// ----------------------------------------------------------------------------- signs
type Sign = { tex: THREE.CanvasTexture; pos: [number, number, number]; rotY: number; w: number; h: number };

function signTexture(text: string, w: number, h: number, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = INK;
    g.lineWidth = Math.max(6, h * 0.07);
    g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
    let size = h * 0.55;
    g.font = `800 ${size}px Fraunces, Georgia, serif`;
    while (g.measureText(text).width > w * 0.86 && size > 12) {
      size -= 3;
      g.font = `800 ${size}px Fraunces, Georgia, serif`;
    }
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + size * 0.04);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ----------------------------------------------------------------------------- pieces
type At = { x: number; z: number; rot: number };
/** Local (lx, lz) of a frame -> world x, z. */
const toWorld = (f: At, lx: number, lz: number): [number, number] => [f.x + lx * Math.cos(f.rot) + lz * Math.sin(f.rot), f.z - lx * Math.sin(f.rot) + lz * Math.cos(f.rot)];

function windowAt(k: Kit3D, x: number, y: number, z: number, accent: string, flowers = true) {
  k.box(x, y - 0.45, z, 0.9, 0.9, 0.08, CREAM, { t: false }); // frame
  k.box(x, y - 0.35, z + 0.03, 0.7, 0.7, 0.06, "#ffffff", { t: false, list: "glass" });
  k.box(x, y - 0.35, z + 0.07, 0.05, 0.7, 0.04, CREAM, { t: false }); // mullions
  k.box(x, y - 0.025, z + 0.07, 0.7, 0.05, 0.04, CREAM, { t: false });
  k.box(x - 0.6, y - 0.45, z + 0.03, 0.2, 0.9, 0.06, accent, { t: 0.02 }); // shutters
  k.box(x + 0.6, y - 0.45, z + 0.03, 0.2, 0.9, 0.06, accent, { t: 0.02 });
  if (flowers) {
    k.box(x, y - 0.66, z + 0.14, 0.95, 0.17, 0.24, WOOD, { t: 0.02 });
    [-0.3, 0, 0.3].forEach((dx, i) => k.ball(x + dx, y - 0.5, z + 0.14, 0.1, FLOWERS[i % FLOWERS.length], 0, { t: false }));
  }
}

function doorAt(k: Kit3D, x: number, z: number, color: string, h = 1.4) {
  k.box(x, 0, z, 1.0, h + 0.1, 0.1, CREAM, { t: false });
  k.box(x, 0, z + 0.04, 0.8, h, 0.1, color, { t: 0.02 });
  k.ball(x + 0.25, h * 0.48, z + 0.12, 0.05, "#f0c24b", 0, { t: false }); // knob
  k.box(x, 0, z + 0.32, 1.25, 0.1, 0.55, "#d9cdb8", { t: 0.03 }); // step
}

function mailbox(k: Kit3D, x: number, z: number) {
  k.cyl(x, 0, z, 0.04, 0.04, 0.8, "#6b5560", 6, { t: 0.02 });
  k.box(x, 0.8, z, 0.34, 0.24, 0.5, "#d9534f", { t: 0.03 });
  k.box(x + 0.2, 0.9, z, 0.04, 0.24, 0.06, "#ffd23f", { t: 0.02 }); // the flag
}

function tree(k: Kit3D, kind: number, x: number, z: number, s: number) {
  k.cyl(x, 0, z, 0.15 * s, 0.24 * s, 1.1 * s, "#8a5a44", 7);
  if (kind === 1) {
    k.cyl(x, 0.8 * s, z, 0, 1.05 * s, 1.35 * s, "#3f9a6a", 7);
    k.cyl(x, 1.5 * s, z, 0, 0.85 * s, 1.2 * s, "#4aab76", 7);
    k.cyl(x, 2.15 * s, z, 0, 0.58 * s, 1.05 * s, "#5bbb84", 7);
  } else {
    const a = kind === 2 ? "#f6a6c1" : "#76c860";
    const b = kind === 2 ? "#f9bdd2" : "#8fd672";
    k.ball(x, 1.75 * s, z, 1.0 * s, a);
    k.ball(x + 0.6 * s, 1.4 * s, z + 0.2 * s, 0.72 * s, b);
    k.ball(x - 0.55 * s, 1.45 * s, z - 0.25 * s, 0.78 * s, a);
  }
}

function lamp(k: Kit3D, x: number, z: number) {
  k.cyl(x, 0, z, 0.15, 0.19, 0.2, "#4a3a46", 8);
  k.cyl(x, 0.2, z, 0.05, 0.07, 2.3, "#4a3a46", 6, { t: 0.03 });
  k.cyl(x, 2.55, z, 0, 0.26, 0.22, "#4a3a46", 6, { t: 0.03 }); // the lantern's roof
}

function bench(k: Kit3D, x: number, z: number, rot: number) {
  k.at(x, z, rot);
  k.box(0, 0.42, 0, 1.4, 0.08, 0.46, WOOD, { t: 0.03 });
  k.box(0, 0.7, -0.2, 1.4, 0.4, 0.06, WOOD, { t: 0.03 });
  k.box(-0.6, 0, 0, 0.08, 0.42, 0.4, "#6b5560", { t: 0.02 });
  k.box(0.6, 0, 0, 0.08, 0.42, 0.4, "#6b5560", { t: 0.02 });
}

// ----------------------------------------------------------------------------- houses
type House = { collider: Collider };

function cottage(k: Kit3D, f: At, w: number, d: number, h: number, wall: string, roof: string, accent: string, door: string): House {
  k.at(f.x, f.z, f.rot);
  k.box(0, 0, 0, w, h, d, wall);
  k.box(0, 0, 0, w + 0.06, 0.28, d + 0.06, "#e6d3b0", { t: false }); // stone footing
  k.roof(0, h, 0, d + 0.5, 1.15, w + 0.5, roof, wall, { rotY: Math.PI / 2 });
  k.box(w * 0.26, h + 0.3, -d * 0.18, 0.38, 1.0, 0.38, "#b4705e"); // chimney
  doorAt(k, w * 0.1, d / 2, door);
  windowAt(k, -w * 0.3, 1.15, d / 2, accent);
  windowAt(k, w * 0.38, 1.15, d / 2, accent, false);
  return { collider: { kind: "box", x: f.x, z: f.z, hw: Math.abs(f.rot) > 1 ? d / 2 : w / 2, hd: Math.abs(f.rot) > 1 ? w / 2 : d / 2 } };
}

function townhouse(k: Kit3D, f: At, w: number, d: number, h: number, wall: string, roof: string, accent: string, door: string): House {
  k.at(f.x, f.z, f.rot);
  k.box(0, 0, 0, w, h, d, wall);
  k.box(0, h * 0.5, d / 2 + 0.01, w + 0.04, 0.12, 0.06, "#e6d3b0", { t: false }); // a band between the floors
  k.roof(0, h, 0, d + 0.5, 0.8, w + 0.5, roof, wall, { rotY: Math.PI / 2 });
  doorAt(k, -w * 0.22, d / 2, door);
  k.box(-w * 0.22, 1.6, d / 2 + 0.4, 1.3, 0.07, 0.8, accent, { rotX: 0.3, t: 0.03 }); // a little awning
  windowAt(k, w * 0.25, 1.1, d / 2, accent, false);
  windowAt(k, -w * 0.22, h * 0.5 + 0.9, d / 2, accent);
  windowAt(k, w * 0.25, h * 0.5 + 0.9, d / 2, accent);
  return { collider: { kind: "box", x: f.x, z: f.z, hw: Math.abs(f.rot) > 1 ? d / 2 : w / 2, hd: Math.abs(f.rot) > 1 ? w / 2 : d / 2 } };
}

function tower(k: Kit3D, f: At, r: number, h: number, wall: string, roof: string, accent: string, door: string): House {
  k.at(f.x, f.z, f.rot);
  k.cyl(0, 0, 0, r, r, h, wall, 10);
  k.cyl(0, h, 0, 0, r + 0.4, 1.5, roof, 10);
  k.ball(0, h + 1.55, 0, 0.14, "#f0c24b", 0, { t: 0.03 });
  doorAt(k, 0, r - 0.02, door, 1.3);
  windowAt(k, 0, h - 0.7, r - 0.05, accent, false);
  return { collider: { kind: "circle", x: f.x, z: f.z, r: r + 0.1 } };
}

function cafe(k: Kit3D, cx: number, cz: number, signs: Sign[]): Collider {
  const W = 5.6;
  const D = 3.8;
  const H = 2.9;
  k.at(cx, cz, Math.PI);
  k.box(0, 0, 0, W, H, D, "#fff0d8");
  k.box(0, 0, 0, W + 0.08, 0.45, D + 0.08, "#e8b9a0", { t: false });
  k.roof(0, H, 0, D + 0.9, 1.5, W + 0.7, "#b9474f", "#fff0d8", { rotY: Math.PI / 2 });
  k.box(-W * 0.3, H + 0.4, -D * 0.2, 0.5, 1.3, 0.5, "#b4705e");
  for (const x of [-1.8, 1.8]) {
    k.box(x, 0.65, D / 2, 1.7, 1.3, 0.1, "#8a5a44", { t: false });
    k.box(x, 0.75, D / 2 + 0.04, 1.5, 1.1, 0.06, "#ffffff", { t: false, list: "glass" });
    k.box(x, 0.75, D / 2 + 0.08, 0.06, 1.1, 0.04, "#8a5a44", { t: false });
    k.box(x, 1.28, D / 2 + 0.08, 1.5, 0.06, 0.04, "#8a5a44", { t: false });
  }
  k.box(0, 0, D / 2, 1.2, 2.15, 0.1, "#8a5a44", { t: false });
  k.box(0, 0.15, D / 2 + 0.04, 0.8, 1.5, 0.06, "#ffffff", { t: false, list: "glass" });
  k.ball(0.38, 1.0, D / 2 + 0.1, 0.06, "#f0c24b", 0, { t: false });
  // the striped awning
  for (let i = 0; i < 8; i++) {
    k.box(-2.45 + i * 0.7, 2.1, D / 2 + 0.55, 0.7, 0.07, 1.25, i % 2 ? CREAM : "#c9575f", { rotX: 0.3, t: 0.025 });
  }
  // sign board with the café's name
  k.box(0, 2.42, D / 2 + 0.04, 2.8, 0.5, 0.08, WOOD, { t: 0.03 });
  const [sx, sz] = toWorld({ x: cx, z: cz, rot: Math.PI }, 0, D / 2 + 0.1);
  signs.push({ tex: signTexture("Kettle & Kitten", 640, 128, "#9a6b4f", "#fff3d6"), pos: [sx, 2.67, sz], rotY: Math.PI, w: 2.62, h: 0.44 });
  // planters
  for (const x of [-2.4, 2.4]) {
    k.box(x, 0, D / 2 + 0.9, 0.9, 0.38, 0.4, WOOD, { t: 0.03 });
    [-0.25, 0, 0.25].forEach((dx, i) => k.ball(x + dx, 0.55, D / 2 + 0.9, 0.18, FLOWERS[(i + 1) % FLOWERS.length], 0, { t: 0.02 }));
  }
  return { kind: "box", x: cx, z: cz, hw: W / 2, hd: D / 2 };
}

// ----------------------------------------------------------------------------- the whole street
type Built = { group: THREE.Group; signs: Sign[]; colliders: Collider[]; lamps: { x: number; z: number }[] };

export function buildNeighbourhood(L: PaperLayout, tod: TimeOfDay, ramp: THREE.Texture): Built {
  const k = new Kit3D();
  const rnd = mulberry32(L.seed ^ 0x51ed);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const cols: Collider[] = [];
  const signs: Sign[] = [];
  const lamps = lampSpots(L);
  const s = Math.max(L.scale, 0.72);
  const streetTop = 6.0;
  const streetEnd = L.lotZ - 1.2;
  const zc = (streetTop + streetEnd) / 2;
  const len = streetTop - streetEnd;

  // ---- ground: a few lighter and darker lawn patches
  for (let i = 0; i < 22; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 3 + rnd() * 9;
    k.disc(Math.cos(a) * r, 0.006 + i * 0.0004, Math.sin(a) * r, 0.9 + rnd() * 1.6, i % 2 ? "#7fcb62" : "#9ad977");
  }

  // ---- street: cobbles, curbs, sidewalks
  k.box(0, 0, zc, 3.1, 0.04, len, "#dfb09d", { t: false });
  for (let z = streetTop - 0.2; z > streetEnd + 0.1; z -= 0.46) {
    for (let x = -1.3; x <= 1.31; x += 0.52) {
      const ox = x + (rnd() - 0.5) * 0.08 + (Math.round((streetTop - z) / 0.46) % 2 ? 0.26 : 0);
      if (Math.abs(ox) > 1.34) continue;
      k.box(ox, 0.04, z + (rnd() - 0.5) * 0.04, 0.46, 0.024, 0.36, pick(["#efc6b4", "#e7b9a6", "#f3cfbe", "#d9a995"]), { t: false });
    }
  }
  for (const sd of [-1, 1]) {
    k.box(sd * 1.68, 0, zc, 0.3, 0.16, len, "#f3e8cd", { t: 0.03 });
    k.box(sd * 2.55, 0, zc, 1.5, 0.09, len, "#f6ecd6", { t: false });
  }

  // ---- the café behind the start of the street
  cols.push(cafe(k, 0, 7.9, signs));
  k.at(0, 0, 0); // everything after this is placed in world coordinates

  // ---- houses, one per URL segment
  const taken: { x: number; z: number; r: number }[] = [{ x: 0, z: 7.9, r: 3.6 }];
  L.houses.forEach((h, i) => {
    const side = h.x > 0 ? 1 : -1;
    const kind = Math.floor(rnd() * 3);
    const wall = pick(WALLS);
    const roof = pick(ROOFS);
    const accent = pick(ACCENT);
    const door = pick(["#8f5a46", "#5aa39a", "#c9575f", "#6d8fd0"]);
    const w = (3.3 + rnd() * 0.6) * s;
    const d = (2.9 + rnd() * 0.5) * s;
    const ht = (2.0 + rnd() * 0.5) * s + (kind === 1 ? 1.0 : 0);
    const cx = side * (3.45 + d / 2);
    const f: At = { x: cx, z: h.z, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2 };
    const res = kind === 2 ? tower(k, f, Math.min(w, d) * 0.62, ht + 0.3, wall, roof, accent, door) : kind === 1 ? townhouse(k, f, w, d, ht, wall, roof, accent, door) : cottage(k, f, w, d, ht, wall, roof, accent, door);
    cols.push(res.collider);
    k.at(0, 0, 0); // back to world coordinates (the mailbox and sign post below are placed in the world)
    taken.push({ x: cx, z: h.z, r: Math.max(w, d) * 0.8 + 0.8 });
    // a mailbox on the sidewalk and the house-name post
    const mb = toWorld(f, -w * 0.32, d / 2 + 1.0);
    mailbox(k, mb[0], mb[1]);
    cols.push({ kind: "circle", x: mb[0], z: mb[1], r: 0.22 });
    if (h.name) {
      const post = toWorld(f, w * 0.34, d / 2 + 0.9);
      k.cyl(post[0], 0, post[1], 0.05, 0.05, 1.0, "#6b5560", 6, { t: 0.02 });
      k.box(post[0], 0.78, post[1], 0.06, 0.34, 1.0, WOOD, { t: 0.025, rotY: 0 });
      const label = h.name.length > 14 ? h.name.slice(0, 13) + "…" : h.name;
      const faceX = side > 0 ? post[0] - 0.05 : post[0] + 0.05;
      signs.push({ tex: signTexture(label, 384, 128, "#f5e4c0", "#4a2a35"), pos: [faceX, 0.95, post[1]], rotY: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: 0.92, h: 0.3 });
      cols.push({ kind: "circle", x: post[0], z: post[1], r: 0.18 });
    }
  });

  // ---- lamps and bunting between them
  lamps.forEach((p) => {
    lamp(k, p.x, p.z);
    cols.push({ kind: "circle", x: p.x, z: p.z, r: 0.22 });
    taken.push({ x: p.x, z: p.z, r: 0.6 });
  });
  const flags = ["#ff8aa8", "#ffd23f", "#7fd1c7", "#b69cf0", "#ff9b6a"];
  for (let i = 0; i + 1 < lamps.length; i++) {
    const a = lamps[i];
    const b = lamps[i + 1];
    const n = 10;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const dl = Math.hypot(dx, dz) || 1;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      const px = a.x + dx * t;
      const pz = a.z + dz * t;
      const py = 2.62 - Math.sin(Math.PI * t) * 0.5;
      const ux = (dx / dl) * 0.13;
      const uz = (dz / dl) * 0.13;
      k.tri([px - ux, py, pz - uz], [px + ux, py, pz + uz], [px, py - 0.3, pz], flags[j % flags.length]);
    }
  }

  // ---- benches
  const benchAt: [number, number, number][] = [[2.95, 3.6, -Math.PI / 2], [-2.95, -3.2, Math.PI / 2]];
  benchAt.forEach(([x, z, r]) => {
    if (z < L.lotZ + 3) return;
    bench(k, x, z, r);
    cols.push({ kind: "box", x, z, hw: 0.3, hd: 0.72 });
  });
  k.at(0, 0, 0);

  // ---- scatter helper: stay out of the street, the houses, the quest spots and each other
  const clear = (x: number, z: number, r: number) => {
    if (Math.hypot(x, z) > 12.9) return false;
    if (Math.abs(x) < 3.4 + r && z < 8.5 && z > L.lotZ - 2.5) return false; // the street and its sidewalks
    if (Math.hypot(x, z - L.lotZ) < 3.6 + r) return false; // around the lot
    if (SPOTS.some((p) => Math.hypot(p.x - x, p.z - z) < 3.2 + r)) return false;
    return taken.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r);
  };
  const place = (x: number, z: number, r: number, collider = true) => {
    if (!clear(x, z, r)) return false;
    taken.push({ x, z, r });
    if (collider) cols.push({ kind: "circle", x, z, r: r * 0.8 });
    return true;
  };

  // ---- trees (from the layout), then a ring of extra trees framing the island
  L.trees.forEach((t) => {
    const kind = Math.floor(rnd() * 3);
    if (place(t.x, t.z, 1.0 * t.s)) tree(k, kind, t.x, t.z, t.s);
  });
  for (let i = 0, placed = 0; i < 60 && placed < 14; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 10.3 + rnd() * 2.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const sc = 0.9 + rnd() * 0.7;
    if (place(x, z, 1.0 * sc)) {
      tree(k, Math.floor(rnd() * 3), x, z, sc);
      placed++;
    }
  }

  // ---- bushes, hedges, rocks, flowers and grass tufts
  for (let i = 0, placed = 0; i < 80 && placed < 12; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 4 + rnd() * 8;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r * 0.9;
    if (rnd() > 0.3) {
      const sc = 0.7 + rnd() * 0.5;
      if (place(x, z, 0.8 * sc)) {
        k.ball(x, 0.42 * sc, z, 0.62 * sc, pick(["#69bd5a", "#7ccb66", "#5aae56"]), 1, { sy: 0.8 });
        placed++;
      }
    } else if (place(x, z, 0.8)) {
      k.ball(x, 0.2, z, 0.45, "#c3bbb3", 0, { sy: 0.6 });
      placed++;
    }
  }
  for (let i = 0, placed = 0; i < 80 && placed < 4; i++) {
    const x = (rnd() > 0.5 ? 1 : -1) * (3.9 + rnd() * 0.3 + 1.6);
    const z = L.lotZ + 2 + rnd() * (5.5 - L.lotZ);
    if (clear(x, z, 1.1)) {
      taken.push({ x, z, r: 1.1 });
      k.box(x, 0, z, 0.55, 0.65, 1.8, "#69bd5a");
      cols.push({ kind: "box", x, z, hw: 0.3, hd: 0.95 });
      placed++;
    }
  }
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 3.5 + rnd() * 9.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!clear(x, z, 0.2)) continue;
    if (i % 3) k.ball(x, 0.12, z, 0.09, FLOWERS[Math.floor(rnd() * FLOWERS.length)], 0, { t: false });
    else for (const [ox, oz] of [[-0.06, 0], [0.06, 0.03], [0, -0.07]]) k.cyl(x + ox, 0, z + oz, 0, 0.07, 0.26, "#5bb04c", 4, { t: false });
  }

  const group = k.finish(ramp, GLASS[tod]);
  return { group, signs, colliders: cols, lamps };
}

// ----------------------------------------------------------------------------- the lot and the pop-up house
/** The empty lot: bare ground, stakes with ribbons and a "for adoption" sign. */
export function buildLot(ramp: THREE.Texture): THREE.Group {
  const k = new Kit3D();
  k.box(0, 0, 0, 3.8, 0.07, 3.2, "#c79a6e", { t: 0.03 });
  for (const [x, z] of [[-1.9, -1.6], [1.9, -1.6], [-1.9, 1.6], [1.9, 1.6]]) {
    k.cyl(x, 0, z, 0.05, 0.05, 0.7, WOOD, 6, { t: 0.025 });
    k.tri([x, 0.68, z], [x + 0.3, 0.6, z], [x, 0.5, z], "#ff8aa8");
  }
  k.ball(-0.5, 0.12, -0.3, 0.3, "#b88a62", 0, { sy: 0.7 });
  k.ball(0.45, 0.1, 0.2, 0.22, "#c3bbb3", 0, { sy: 0.7 });
  k.cyl(0, 0, 1.9, 0.05, 0.05, 1.0, "#6b5560", 6, { t: 0.025 });
  k.box(0, 0.8, 1.9, 1.3, 0.45, 0.07, WOOD, { t: 0.03 });
  const g = k.finish(ramp, GLASS.day);
  const tex = signTexture("Adopted soon", 512, 160, "#f5e4c0", INK);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.38), new THREE.MeshBasicMaterial({ map: tex }));
  board.position.set(0, 1.02, 1.94);
  g.add(board);
  return g;
}

/** The adopted cat's new house. Front faces +z. `catAt` is where the cat sits in the window. */
export function buildPopupHouse(tod: TimeOfDay, ramp: THREE.Texture): { group: THREE.Group; catAt: [number, number, number] } {
  const k = new Kit3D();
  const W = 3.6;
  const D = 3.0;
  const H = 2.4;
  k.at(0, 0, 0);
  k.box(0, 0, 0, W, H, D, "#f8c9ba");
  k.box(0, 0, 0, W + 0.06, 0.28, D + 0.06, "#e6d3b0", { t: false });
  k.roof(0, H, 0, D + 0.5, 1.4, W + 0.5, "#c9575f", "#f8c9ba", { rotY: Math.PI / 2 });
  k.box(W * 0.28, H + 0.35, -D * 0.2, 0.42, 1.1, 0.42, "#b4705e");
  doorAt(k, 0.8, D / 2, "#8f5a46", 1.5);
  // a round-ish window high on the left, where the cat waves from
  k.box(-0.9, 1.0, D / 2, 1.2, 1.2, 0.08, CREAM, { t: false });
  k.box(-0.9, 1.1, D / 2 + 0.03, 1.0, 1.0, 0.06, "#ffffff", { t: false, list: "glass" });
  k.box(-0.9, 0.94, D / 2 + 0.2, 1.2, 0.14, 0.34, WOOD, { t: 0.02 }); // sill
  [-0.35, 0, 0.35].forEach((dx, i) => k.ball(-0.9 + dx, 1.12, D / 2 + 0.2, 0.1, FLOWERS[i], 0, { t: false }));
  const group = k.finish(ramp, GLASS[tod]);
  // the wax seal on the door breaks when the door opens (Paper.tsx hides this by name)
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14), new THREE.MeshToonMaterial({ color: "#b87579", gradientMap: ramp }));
  seal.name = "door-seal";
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0.8, 0.75, D / 2 + 0.16);
  group.add(seal);
  return { group, catAt: [-0.9, 1.28, D / 2 + 0.14] };
}

// ----------------------------------------------------------------------------- lanterns (they change at runtime)
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.35, "rgba(255,255,255,0.4)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Lanterns({ spots, tod }: { spots: { x: number; z: number }[]; tod: TimeOfDay }) {
  const glowTex = useMemo(glowTexture, []);
  const parts = useMemo(
    () =>
      spots.map((p) => {
        const body = new THREE.MeshBasicMaterial({ color: "#f3e8c8" });
        const root = new THREE.Group();
        root.position.set(p.x, 0, p.z);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.3), body);
        box.position.y = 2.34;
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: "#ffd36a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        halo.position.y = 2.34;
        halo.scale.setScalar(1.7);
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(1.9, 24),
          new THREE.MeshBasicMaterial({ map: glowTex, color: "#ffc860", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.y = 0.05;
        root.add(box, halo, pool);
        return { root, body, halo, pool, lit: null as boolean | null };
      }),
    [spots, glowTex],
  );
  useEffect(() => {
    if (tod === "night") setLamps(spots); // the visitor lights these for sleepy Mochi
  }, [spots, tod]);
  useEffect(
    () => () => {
      parts.forEach((a) => {
        a.root.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
        });
      });
      glowTex.dispose();
    },
    [parts, glowTex],
  );
  useFrame(() => {
    const lamps = getQuest().lamps;
    parts.forEach((a, i) => {
      const lit = tod === "sunset" ? true : tod === "night" ? !!lamps[i] : false;
      if (a.lit === lit) return;
      a.lit = lit;
      a.body.color.set(lit ? "#ffd36a" : tod === "night" ? "#3b3550" : "#f3e8c8");
      a.halo.visible = lit;
      a.pool.visible = lit;
    });
  });
  return (
    <>
      {parts.map((a, i) => (
        <primitive key={i} object={a.root} />
      ))}
    </>
  );
}

// ----------------------------------------------------------------------------- the component
export default function SolidWorld({ layout, tod }: { layout: PaperLayout; tod: TimeOfDay; reduced?: boolean }) {
  const ramp = useMemo(makeRamp, []);
  const built = useMemo(() => buildNeighbourhood(layout, tod, ramp), [layout, tod, ramp]);

  // the visitor and Mochi cannot walk through what stands here
  const props = useMemo<Collider[]>(() => {
    const at = (id: string) => SPOTS.find((p) => p.id === id)!;
    const g = at("garden");
    const m = at("moving");
    const b = at("bridge");
    const c = at("cushion");
    return [
      { kind: "circle", x: g.x, z: g.z, r: 1.0 },
      { kind: "circle", x: m.x + 0.7, z: m.z, r: 0.9 },
      { kind: "circle", x: m.x - 1.5, z: m.z + 0.3, r: 0.6 },
      { kind: "box", x: b.x, z: b.z, hw: 2.3, hd: 0.35 },
      { kind: "box", x: c.x, z: c.z, hw: 1.4, hd: 0.35 },
    ];
  }, []);
  useEffect(() => {
    setColliders([...built.colliders, ...props]);
    return () => setColliders([]);
  }, [built, props]);

  useEffect(
    () => () => {
      built.group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | undefined;
        mat?.dispose?.();
      });
      built.signs.forEach((s) => s.tex.dispose());
    },
    [built],
  );

  const night = tod === "night";
  return (
    <>
      <primitive object={built.group} />
      {built.signs.map((s, i) => (
        <mesh key={i} position={s.pos} rotation={[0, s.rotY, 0]}>
          <planeGeometry args={[s.w, s.h]} />
          <meshBasicMaterial map={s.tex} color={night ? "#a8acd6" : "#ffffff"} />
        </mesh>
      ))}
      <Lanterns spots={built.lamps} tod={tod} />
    </>
  );
}
