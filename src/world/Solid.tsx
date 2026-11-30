"use client";

// The solid 3D neighbourhood: real houses with roofs, doors and windows, a café with a striped
// awning, trees, hedges, a cobbled street with kerbs and paving, lamp posts, mailboxes, benches,
// bunting, house-name signs made from the URL. The pieces are built in pieces.ts with the kit in
// kit3d.ts; everything casts shadows and registers colliders so nothing can be walked through.

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as THREE from "three";
import { setColliders } from "../lib/colliders";
import type { Collider } from "../lib/colliders";
import { SPOTS, getQuest, setLamps } from "../lib/quest";
import { mulberry32 } from "../lib/seed";
import type { TimeOfDay } from "../lib/visits";
import { INK, Kit3D, wind } from "./kit3d";
import { groundHeight } from "./Island";
import { lampSpots } from "./layout";
import type { PaperLayout } from "./layout";
import { setFlowerSpots } from "./flowers";
import { ACCENT, CREAM, DOORS, FLOWERS, LEAVES, ROOFS, TIMBER, WALLS, WOOD, bench, blossoms, bush, cafe, cottage, cottageShell, crate, doorAt, lamp, mailbox, rose, toWorld, tower, townhouse, tree, windowAt } from "./pieces";
import type { At } from "./pieces";

const GLOW: Record<TimeOfDay, number> = { day: 0, sunset: 1.1, night: 2.6 }; // how warmly the windows glow from inside
const GLASS: Record<TimeOfDay, string> = { day: "#bfe8f7", sunset: "#ffd9a6", night: "#ffcf6a" };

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

// ----------------------------------------------------------------------------- the whole street
type Built = { group: THREE.Group; signs: Sign[]; colliders: Collider[]; lamps: { x: number; z: number }[] };

export function buildNeighbourhood(L: PaperLayout, tod: TimeOfDay): Built {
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
  for (let i = 0; i < 44; i++) rnd(); // (the old lawn patches used these numbers: keep every house where it was)

  // ---- street: a bed of sand with separate cobbles, kerb stones and paving slabs
  k.current = "stone";
  k.box(0, -0.02, zc, 3.1, 0.04, len, "#6f5f52", { round: 0, ao: false });
  const stones = ["#b08d7c", "#a58576", "#bb9a88", "#987a6c", "#a99181", "#b5a091"];
  let course = 0;
  for (let z = streetTop - 0.1; z > streetEnd + 0.08; z -= 0.235, course++) {
    for (let x = -1.54; x < 1.5; ) {
      let w = (x === -1.54 && course % 2 ? 0.16 : 0.24) + k.rnd() * 0.12;
      if (x + w > 1.4) w = 1.54 - x; // the last stone fills the row
      k.cobble(x + w / 2, 0.005, z + (k.rnd() - 0.5) * 0.03, w * 1.06, 0.245, 0.034 + k.rnd() * 0.016, k.vary(stones[Math.floor(k.rnd() * stones.length)], 0.1));
      x += w;
    }
  }
  // (the old cobbles drew random numbers too; take the same amount so the rest of the village stays put)
  for (let z = streetTop - 0.2; z > streetEnd + 0.1; z -= 0.46) {
    for (let x = -1.3; x <= 1.31; x += 0.52) {
      const ox = x + (rnd() - 0.5) * 0.08 + (Math.round((streetTop - z) / 0.46) % 2 ? 0.26 : 0);
      if (Math.abs(ox) > 1.34) continue;
      rnd();
      rnd();
    }
  }
  for (const sd of [-1, 1]) {
    for (let z = streetTop; z > streetEnd + 0.05; ) {
      const l = Math.min(z - streetEnd, 0.62 + k.rnd() * 0.25);
      k.box(sd * 1.68, -0.02, z - l / 2, 0.26, 0.15 + k.rnd() * 0.012, l - 0.02, k.vary("#c9bda8", 0.08), { round: 0.03, ao: false });
      z -= l;
    }
    k.box(sd * 2.56, -0.02, zc, 1.5, 0.07, len, "#857867", { round: 0, ao: false });
    let row = 0;
    for (let z = streetTop; z > streetEnd + 0.1; row++) {
      const d = Math.min(z - streetEnd, 0.5);
      for (let x = row % 2 ? -0.25 : 0; x < 1.5; x += 0.5) {
        const x0 = Math.max(0, x);
        const x1 = Math.min(1.5, x + 0.5);
        if (x1 - x0 < 0.1) continue;
        k.box(sd * (1.81 + (x0 + x1) / 2), 0.02, z - d / 2, x1 - x0 - 0.018, 0.065 + k.rnd() * 0.01, d - 0.018, k.vary("#d3c8b4", 0.1), { round: 0.014, ao: false });
      }
      z -= d;
    }
  }

  k.current = "plaster";
  // ---- the café behind the start of the street
  cols.push(cafe(k, 0, 7.9));
  {
    const [sx, sz] = toWorld({ x: 0, z: 7.9, rot: Math.PI }, 0, 1.9 + 0.105);
    signs.push({ tex: signTexture("Kettle & Kitten", 640, 128, "#6a4630", "#ffe9b8"), pos: [sx, 2.67, sz], rotY: Math.PI, w: 2.62, h: 0.44 });
  }
  k.at(0, 0, 0); // everything after this is placed in world coordinates

  // ---- houses, one per URL segment
  const taken: { x: number; z: number; r: number }[] = [{ x: 0, z: 7.9, r: 3.6 }];
  L.houses.forEach((h) => {
    const side = h.x > 0 ? 1 : -1;
    const kind = Math.floor(rnd() * 3);
    const wall = pick(WALLS);
    const roof = pick(ROOFS);
    const accent = pick(ACCENT);
    const door = pick(DOORS);
    const w = (3.3 + rnd() * 0.6) * s;
    const d = (2.9 + rnd() * 0.5) * s;
    const ht = (2.0 + rnd() * 0.5) * s + (kind === 1 ? 1.0 : 0);
    const cx = side * (3.45 + d / 2);
    const f: At = { x: cx, z: h.z, rot: side > 0 ? -Math.PI / 2 : Math.PI / 2 };
    const res = kind === 2 ? tower(k, f, Math.min(w, d) * 0.62, ht + 0.6, wall, roof, accent, door) : kind === 1 ? townhouse(k, f, w, d, ht, wall, roof, accent, door) : cottage(k, f, w, d, ht, wall, roof, accent, door);
    cols.push(res.collider);
    k.at(0, 0, 0); // back to world coordinates (the mailbox and sign post below are placed in the world)
    taken.push({ x: cx, z: h.z, r: Math.max(w, d) * 0.8 + 0.8 });
    // a mailbox on the sidewalk and the house-name post
    const mb = toWorld(f, -w * 0.32, d / 2 + 1.0);
    mailbox(k, mb[0], mb[1], f.rot);
    cols.push({ kind: "circle", x: mb[0], z: mb[1], r: 0.22 });
    if (h.name) {
      const post = toWorld(f, w * 0.34, d / 2 + 0.9);
      k.lathe(post[0], 0, post[1], [[0.075, 0], [0.075, 0.08], [0.045, 0.13], [0.04, 1.22], [0.065, 1.25], [0.06, 1.3], [0, 1.36]], TIMBER, 10, { m: "wood" });
      k.box(post[0], 0.76, post[1], 0.07, 0.38, 1.02, WOOD, { m: "wood", round: 0.02 });
      const label = h.name.length > 14 ? h.name.slice(0, 13) + "…" : h.name;
      const faceX = side > 0 ? post[0] - 0.045 : post[0] + 0.045;
      signs.push({ tex: signTexture(label, 384, 128, "#f1dfb6", "#4a2a35"), pos: [faceX, 0.95, post[1]], rotY: side > 0 ? -Math.PI / 2 : Math.PI / 2, w: 0.92, h: 0.3 });
      cols.push({ kind: "circle", x: post[0], z: post[1], r: 0.18 });
    }
  });

  // ---- lamps and bunting on a line between them
  lamps.forEach((p) => {
    lamp(k, p.x, p.z);
    cols.push({ kind: "circle", x: p.x, z: p.z, r: 0.22 });
    taken.push({ x: p.x, z: p.z, r: 0.6 });
  });
  const flags = ["#e8688a", "#eab52c", "#4fa89c", "#8f74cf", "#e57f48"];
  for (let i = 0; i + 1 < lamps.length; i++) {
    const a = lamps[i];
    const b = lamps[i + 1];
    const n = 13;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const dl = Math.hypot(dx, dz) || 1;
    const at = (t: number): [number, number, number] => [a.x + dx * t, 2.6 - Math.sin(Math.PI * t) * 0.45, a.z + dz * t];
    k.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.008, "#e9dcc0", { m: "wood", ao: false }, 24, 4);
    for (let j = 0; j < n; j++) {
      const [px, py, pz] = at((j + 0.5) / n);
      const ux = (dx / dl) * 0.12;
      const uz = (dz / dl) * 0.12;
      const c = k.vary(flags[j % flags.length], 0.05);
      // each flag is two folded halves, so it catches the light
      k.tri([px - ux, py, pz - uz], [px + uz * 0.2, py - 0.01, pz - ux * 0.2], [px, py - 0.28, pz], c);
      k.tri([px + uz * 0.2, py - 0.01, pz - ux * 0.2], [px + ux, py, pz + uz], [px, py - 0.28, pz], c);
    }
  }

  // ---- benches
  const benchAt: [number, number, number][] = [[2.95, 3.6, -Math.PI / 2], [-2.95, -3.2, Math.PI / 2]];
  benchAt.forEach(([x, z, r]) => {
    if (z < L.lotZ + 3) return;
    k.at(x, z, r);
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
    if (place(t.x, t.z, 1.0 * t.s)) tree(k, kind, t.x, t.z, t.s, groundHeight(t.x, t.z));
  });
  for (let i = 0, placed = 0; i < 60 && placed < 14; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 10.3 + rnd() * 2.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const sc = 0.9 + rnd() * 0.7;
    if (place(x, z, 1.0 * sc)) {
      tree(k, Math.floor(rnd() * 3), x, z, sc, groundHeight(x, z));
      placed++;
    }
  }

  // ---- bushes, hedges and rocks
  for (let i = 0, placed = 0; i < 80 && placed < 12; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 4 + rnd() * 8;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r * 0.9;
    if (rnd() > 0.3) {
      const sc = 0.7 + rnd() * 0.5;
      if (place(x, z, 0.8 * sc)) {
        bush(k, x, z, sc, pick(LEAVES), groundHeight(x, z), placed % 2 ? pick(FLOWERS) : null);
        placed++;
      }
    } else if (place(x, z, 0.8)) {
      const y = groundHeight(x, z);
      k.rock(x, y + 0.16, z, 0.46, "#9a938b");
      k.rock(x + 0.42, y + 0.08, z + 0.2, 0.24, "#a8a097");
      k.rock(x - 0.2, y + 0.06, z + 0.42, 0.17, "#8e877f");
      placed++;
    }
  }
  for (let i = 0, placed = 0; i < 80 && placed < 4; i++) {
    const x = (rnd() > 0.5 ? 1 : -1) * (3.9 + rnd() * 0.3 + 1.6);
    const z = L.lotZ + 2 + rnd() * (5.5 - L.lotZ);
    if (clear(x, z, 1.1)) {
      taken.push({ x, z, r: 1.1 });
      k.hedge(x, z, 0.62, 0.74, 1.8, LEAVES[2]);
      cols.push({ kind: "box", x, z, hw: 0.3, hd: 0.95 });
      placed++;
    }
  }
  // pebbles along the edge of the pavement and on the lawn
  for (let i = 0; i < 46; i++) {
    const a = k.rnd() * Math.PI * 2;
    const r = 3.5 + k.rnd() * 9.3;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (clear(x, z, 0.1)) k.rock(x, groundHeight(x, z) + 0.01, z, 0.04 + k.rnd() * 0.07, "#a39b91");
  }

  const group = k.finish(GLASS[tod], GLOW[tod]);
  group.add(groundShade(cols));
  return { group, signs, colliders: cols, lamps };
}

/** Soft dark rims where things meet the ground, so houses and trees sit on it instead of floating. One mesh. */
function groundShade(cols: Collider[]): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    const img = g.createImageData(64, 64);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const dx = Math.abs(x - 31.5) / 32;
        const dy = Math.abs(y - 31.5) / 32;
        const d = Math.pow(Math.pow(dx, 4) + Math.pow(dy, 4), 0.25); // a soft rounded square
        img.data[(y * 64 + x) * 4 + 3] = 255 * Math.pow(Math.max(0, Math.min(1, (1 - d) / 0.45)), 1.4);
      }
    }
    g.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(c);
  const list = cols.map((o) => {
    const hw = o.kind === "box" ? o.hw + 0.55 : o.r * 1.25 + 0.2;
    const hd = o.kind === "box" ? o.hd + 0.55 : o.r * 1.25 + 0.2;
    const onPath = Math.abs(o.x) < 3.4; // lamps and mailboxes stand on the pavement
    const q = new THREE.PlaneGeometry(hw * 2, hd * 2).rotateX(-Math.PI / 2);
    q.translate(o.x, (onPath ? 0.1 : 0.015) + groundHeight(o.x, o.z), o.z);
    return q;
  });
  const geo = mergeGeometries(list, false) ?? new THREE.BufferGeometry();
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: "#16240f", transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "ground-shade";
  mesh.renderOrder = 1;
  return mesh;
}

// ----------------------------------------------------------------------------- the lot and the pop-up house
/** The empty lot: bare ground, stakes with ribbons and a "for adoption" sign. */
export function buildLot(): THREE.Group {
  const k = new Kit3D();
  k.box(0, -0.03, 0, 3.8, 0.08, 3.2, "#8f6a4a", { m: "stone", round: 0.06, ao: false });
  for (let i = 0; i < 26; i++) k.rock((k.rnd() - 0.5) * 3.5, 0.05, (k.rnd() - 0.5) * 2.9, 0.04 + k.rnd() * 0.09, i % 3 ? "#7d5c40" : "#a39b91", { ao: false });
  for (const [x, z] of [[-1.9, -1.6], [1.9, -1.6], [-1.9, 1.6], [1.9, 1.6]]) {
    k.cyl(x, 0, z, 0.045, 0.055, 0.74, WOOD, 8, { m: "wood" });
    k.tri([x, 0.68, z], [x + 0.3, 0.6, z], [x, 0.5, z], "#e8688a");
  }
  const rope: [number, number, number][] = [[-1.9, 0.6, 1.6], [-1, 0.5, 1.6], [0, 0.48, 1.6], [1, 0.5, 1.6], [1.9, 0.6, 1.6]];
  k.tube(rope, 0.014, "#d8c08a", { m: "wood" }, 16, 5);
  k.tube(rope.map(([x, y, z]) => [x, y, -z] as [number, number, number]), 0.014, "#d8c08a", { m: "wood" }, 16, 5);
  for (const x of [-0.5, 0.5]) k.box(x, 0, 1.88, 0.09, 1.3, 0.09, TIMBER, { m: "wood" });
  k.box(0, 0.8, 1.9, 1.34, 0.46, 0.07, WOOD, { m: "wood", round: 0.02 });
  const g = k.finish(GLASS.day, 0);
  const tex = signTexture("Adopted soon", 512, 160, "#f1dfb6", INK);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.38), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  board.position.set(0, 1.03, 1.95);
  g.add(board);
  return g;
}

/** The adopted cat's new house. Front faces +z. `catAt` is where the cat sits in the window. */
export function buildPopupHouse(tod: TimeOfDay): { group: THREE.Group; catAt: [number, number, number] } {
  const k = new Kit3D();
  const W = 3.6;
  const D = 3.0;
  const H = 2.4;
  cottageShell(k, W, D, H, "#eebfa8", "#b4493f");
  doorAt(k, 0.8, D / 2, "#7c4a34", 1.5);
  // the wide window on the left, where the cat waves from
  k.box(-0.9, 1.02, D / 2 - 0.02, 1.08, 1.04, 0.05, "#ffffff", { list: "glass" });
  for (const s of [-1, 1]) k.box(-0.9 + s * 0.58, 1.0, D / 2 + 0.04, 0.1, 1.1, 0.18, CREAM, { m: "wood" });
  k.box(-0.9, 2.06, D / 2 + 0.05, 1.36, 0.1, 0.22, CREAM, { m: "wood" });
  k.box(-0.9, 0.93, D / 2 + 0.2, 1.36, 0.08, 0.4, "#cfc2ab", { m: "stone" }); // the sill
  blossoms(k, -0.9, 0.62, D / 2 + 0.24, 1.1, 0.2, 0.28, 2);
  k.box(-0.9, 0.48, D / 2 + 0.22, 1.2, 0.2, 0.24, WOOD, { m: "wood" });
  const group = k.finish(GLASS[tod], GLOW[tod]);
  // the wax seal on the door breaks when the door opens (Paper.tsx hides this by name)
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 24), new THREE.MeshStandardMaterial({ color: "#a8434a", roughness: 0.32 }));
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
        const body = new THREE.MeshBasicMaterial({ color: "#f3e8c8", toneMapped: false });
        const root = new THREE.Group();
        root.position.set(p.x, 0, p.z);
        const box = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.108, 0.38, 6), body); // the lantern's glass
        box.position.y = 2.34;
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: "#ffd36a", toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        halo.position.y = 2.34;
        halo.scale.setScalar(1.7);
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(1.9, 24),
          new THREE.MeshBasicMaterial({ map: glowTex, color: "#ffc860", toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.y = 0.05;
        // a real light: lit lanterns warm the street and the walls (intensity 0 when dark, so no shader recompile)
        const light = new THREE.PointLight("#ffc870", 0, 9, 2);
        light.position.y = 2.2;
        root.add(box, halo, pool, light);
        return { root, body, halo, pool, light, lit: null as boolean | null };
      }),
    [spots, glowTex],
  );
  useEffect(() => {
    setLamps(tod === "night" ? spots : []); // at night the visitor lights these for sleepy Mochi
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
      a.light.intensity = lit ? 26 : 0;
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

// ----------------------------------------------------------------------------- the four quest sets
/** The four places where a runaway letter hides, as real 3D scenes. Each faces the middle of the island. */
export function buildQuestSet(tod: TimeOfDay): { group: THREE.Group; signs: Sign[] } {
  const k = new Kit3D();
  const signs: Sign[] = [];
  const face = (id: string) => {
    const p = SPOTS.find((s) => s.id === id)!;
    return { x: p.x, z: p.z, rot: Math.atan2(-p.x, -p.z) };
  };

  // Typo Garden: a planter bed whose sign misspells "Roses"
  {
    const f = face("garden");
    k.at(f.x, f.z, f.rot);
    for (const dz of [-0.8, 0.8]) for (const y of [0, 0.21]) k.box(0, y, dz, 3.36, 0.2, 0.1, k.vary(WOOD, 0.08), { m: "wood" });
    for (const dx of [-1.62, 1.62]) for (const y of [0, 0.21]) k.box(dx, y, 0, 0.1, 0.2, 1.6, k.vary(WOOD, 0.08), { m: "wood" });
    for (const dx of [-1.62, 1.62]) for (const dz of [-0.8, 0.8]) k.box(dx, 0, dz, 0.14, 0.5, 0.14, TIMBER, { m: "wood" });
    k.box(0, 0, 0, 3.15, 0.34, 1.52, "#4d3524", { m: "stone", ao: false });
    for (let i = 0; i < 6; i++) {
      for (const dz of [-0.4, 0.4]) {
        const x = -1.25 + i * 0.5;
        const h = 0.5 + ((i + (dz > 0 ? 1 : 0)) % 2) * 0.1;
        k.leaves(x, 0.34 + h * 0.4, dz, 0.22, h * 0.46, 0.22, LEAVES[i % 4], 26, 0.22);
        const c = FLOWERS[(i + (dz > 0 ? 1 : 0)) % FLOWERS.length];
        for (const [ox, oy, oz] of [[0, h * 0.78, 0], [0.14, h * 0.58, 0.1], [-0.12, h * 0.6, 0.12], [0.02, h * 0.5, 0.19]] as const) rose(k, x + ox, 0.36 + oy, dz + oz, 0.075, c);
      }
    }
    k.lathe(2.1, 0, 0.4, [[0.06, 0], [0.045, 0.08], [0.04, 1.06], [0.06, 1.1], [0, 1.16]], TIMBER, 10, { m: "wood" });
    k.box(2.1, 0.6, 0.4, 0.98, 0.4, 0.07, WOOD, { m: "wood", round: 0.02 });
    const [sx, sz] = toWorld(f, 2.1, 0.445);
    signs.push({ tex: signTexture("Rosse", 384, 128, "#f1dfb6", INK), pos: [sx, 0.8, sz], rotY: f.rot, w: 0.88, h: 0.3 });
    // a watering can left on the corner
    k.lathe(1.15, 0.42, 0.95, [[0.11, 0], [0.12, 0.02], [0.1, 0.2], [0.07, 0.22]], "#4a8f88", 16, { m: "paint", ao: false });
    k.tube([[1.25, 0.46, 0.95], [1.4, 0.56, 0.95], [1.47, 0.66, 0.95]], 0.016, "#4a8f88", { m: "paint", ao: false }, 8, 6);
    k.tube([[1.06, 0.6, 0.95], [0.95, 0.7, 0.95], [0.94, 0.52, 0.95], [1.05, 0.46, 0.95]], 0.013, "#4a8f88", { m: "paint", ao: false }, 10, 5);
  }

  // Moving Day: a little house with legs, caught mid-step, beside the packed crates
  {
    const f = face("moving");
    const c = toWorld(f, 3.0, 0);
    k.at(c[0], c[1], f.rot);
    for (const [dx, dz, r] of [[-0.6, -0.5, 0.3], [0.6, -0.5, -0.3], [-0.6, 0.5, -0.3], [0.6, 0.5, 0.3]] as const) {
      k.tube([[dx, 0.7, dz], [dx + 0.05, 0.4, dz + r * 0.7], [dx, 0.1, dz + r]], 0.075, "#b9794a", { m: "bark" }, 8, 8);
      k.ball(dx, 0.08, dz + r + 0.05, 0.12, "#f0dcc0", 1, { m: "foliage", sy: 0.65, sz: 1.35 });
    }
    k.at(c[0], c[1], f.rot, 0.62);
    cottageShell(k, 1.9, 1.6, 1.3, "#eebfa8", "#b4493f", 0.85);
    doorAt(k, -0.35, 0.8, "#7c4a34", 0.92, false);
    windowAt(k, 0.5, 0.78, 0.8, "#3f857c", false, 0.4, 0.46, false);
    k.at(f.x, f.z, f.rot);
    // the crates, nailed planks with rope handles
    crate(k, -2.3, 0, 0.3, 1.0, 0.8, 0.85);
    crate(k, -2.25, 0.8, 0.3, 0.8, 0.6, 0.7);
    crate(k, -1.45, 0, 0.75, 0.5, 0.42, 0.45);
    // a rolled rug and a pot plant riding on top
    k.cyl(-2.3, 1.4, 0.3, 0.12, 0.12, 0.9, "#a8434a", 16, { m: "cloth", rotX: Math.PI / 2, ao: false });
    k.lathe(-2.05, 1.4, 0.5, [[0.09, 0], [0.13, 0.2], [0.14, 0.24], [0.11, 0.24]], "#b8674a", 14, { m: "clay", ao: false });
    k.leaves(-2.05, 1.8, 0.5, 0.2, 0.22, 0.2, LEAVES[1], 24, 0.2);
  }

  // Snapped-String Bridge: planks over a small pond, the rope hanging loose in the middle
  {
    const f = face("bridge");
    k.at(f.x, f.z, f.rot);
    k.current = "water";
    k.disc(0, 0.06, 0, 2.6, "#3f8fae", 40);
    k.disc(0, 0.065, 0, 1.7, "#2f7596", 32);
    k.current = "plaster";
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const r = 2.62 + (k.rnd() - 0.5) * 0.22;
      k.rock(Math.cos(a) * r, 0.07, Math.sin(a) * r, 0.17 + k.rnd() * 0.14, "#948c83");
    }
    for (let i = 0; i < 12; i++) {
      const x = -2.2 + i * 0.4;
      if (Math.abs(x) < 0.45) continue; // the gap where the bridge is broken
      k.box(x, 0.3 + (1 - Math.abs(x) / 2.4) * 0.12, (k.rnd() - 0.5) * 0.05, 0.35, 0.06, 1.12, k.vary(i % 2 ? "#9c6f49" : "#87603f", 0.08), { m: "wood", rotZ: (k.rnd() - 0.5) * 0.06, round: 0.015 });
    }
    for (const dz of [-0.42, 0.42]) for (const s of [-1, 1]) k.tube([[s * 2.4, 0.22, dz], [s * 1.4, 0.32, dz], [s * 0.5, 0.36, dz]], 0.05, TIMBER, { m: "wood" }, 8, 6);
    k.box(0.1, 0.05, 0.2, 0.34, 0.05, 1.0, "#87603f", { m: "wood", rotY: 0.6, rotZ: 0.2 }); // the plank that fell in
    for (const sx of [-2.3, 2.3]) for (const dz of [-0.6, 0.6]) k.lathe(sx, 0, dz, [[0.07, 0], [0.065, 0.85], [0.09, 0.88], [0.09, 0.94], [0.04, 1.0], [0, 1.02]], TIMBER, 10, { m: "wood" });
    for (const dz of [-0.6, 0.6]) {
      for (const s of [-1, 1]) k.tube([[s * 2.3, 0.86, dz], [s * 1.7, 0.66, dz], [s * 1.1, 0.64, dz], [s * 0.72, 0.5, dz], [s * 0.62, 0.22, dz + 0.04]], 0.022, "#d0aa58", { m: "wood" }, 18, 6);
    }
    // reeds and lily pads
    for (let i = 0; i < 18; i++) {
      const a = 0.6 + k.rnd() * 1.6;
      const r = 2.0 + k.rnd() * 0.45;
      const x = Math.cos(a) * r;
      const z = -Math.sin(a) * r;
      const h = 0.55 + k.rnd() * 0.5;
      k.tube([[x, 0, z], [x + 0.03, h * 0.6, z], [x + 0.1, h, z + 0.05]], 0.012, "#5f8a3a", { m: "foliage" }, 6, 4);
      if (i % 3 === 0) k.cyl(x + 0.09, h - 0.04, z + 0.05, 0.028, 0.028, 0.18, "#6b4526", 8, { m: "foliage" });
    }
    for (const [x, z, r] of [[-0.9, 1.5, 0.24], [0.5, 1.7, 0.2], [1.3, 1.2, 0.17]] as const) {
      k.cyl(x, 0.07, z, r, r, 0.015, "#4f8f45", 18, { m: "foliage", ao: false });
      rose(k, x, 0.12, z, 0.09, "#f7c6d6");
    }
  }

  // The Empty Cushion: a window seat with nobody on it
  {
    const f = face("cushion");
    k.at(f.x, f.z, f.rot);
    k.box(0, 0, 0, 2.1, 0.5, 0.8, CREAM, { m: "wood", round: 0.02 });
    for (const x of [-0.68, 0, 0.68]) k.box(x, 0.1, 0.4, 0.56, 0.3, 0.03, "#e6d8bd", { m: "wood", round: 0.012 });
    k.box(0, 0.5, 0.02, 2.2, 0.06, 0.88, WOOD, { m: "wood" });
    k.box(0, 0.5, -0.42, 2.1, 1.4, 0.1, "#e8d3b0", { m: "plaster" });
    k.box(0, 0.72, -0.37, 1.64, 0.98, 0.04, "#ffffff", { list: "glass" });
    for (const s of [-1, 1]) {
      k.box(s * 0.87, 0.64, -0.32, 0.12, 1.16, 0.14, WOOD, { m: "wood" });
      // gathered curtains
      for (let i = 0; i < 4; i++) k.cyl(s * (0.96 - i * 0.07), 0.58, -0.22 + (i % 2) * 0.03, 0.045, 0.06, 1.24, "#c9667c", 8, { m: "cloth" });
    }
    k.box(0, 1.72, -0.32, 1.9, 0.12, 0.16, WOOD, { m: "wood" });
    k.tube([[-1.15, 1.86, -0.2], [1.15, 1.86, -0.2]], 0.02, "#d9a93a", { m: "metal" }, 2, 8);
    k.box(0, 0.74, -0.33, 0.045, 0.96, 0.05, CREAM, { m: "wood", round: 0 });
    k.box(0, 1.2, -0.33, 1.64, 0.04, 0.05, CREAM, { m: "wood", round: 0 });
    k.ball(0.1, 0.68, 0.06, 0.5, "#c9667c", 1, { m: "cloth", sx: 1.2, sy: 0.3, sz: 0.8, ao: false }); // the plump cushion
    k.ball(0.1, 0.755, 0.06, 0.16, "#b45267", 1, { m: "cloth", sx: 1.6, sy: 0.35, sz: 1.1, ao: false }); // the dent where a cat sat
    k.ball(-0.75, 0.82, -0.14, 0.24, "#e9a3b6", 1, { m: "cloth", sx: 1, sy: 0.95, sz: 0.5, ao: false });
    k.lathe(0.85, 0.56, 0.2, [[0.06, 0], [0.08, 0.02], [0.085, 0.14], [0.075, 0.145], [0.07, 0.05], [0, 0.04]], "#f2efe8", 18, { m: "paint", ao: false }); // a mug, still warm
    k.tube([[0.93, 0.67, 0.2], [0.99, 0.65, 0.2], [0.98, 0.6, 0.2], [0.93, 0.59, 0.2]], 0.012, "#f2efe8", { m: "paint", ao: false }, 10, 5);
  }

  k.at(0, 0, 0);
  return { group: k.finish(GLASS[tod], GLOW[tod]), signs };
}

// ----------------------------------------------------------------------------- meadow
/** Tufts of grass (a few thousand) and wildflowers with real petals: four instanced meshes, swaying in the breeze. */
function Meadow({ colliders, lotZ, seed }: { colliders: Collider[]; lotZ: number; seed: number }) {
  const data = useMemo(() => {
    const rnd = mulberry32(seed ^ 0x6a55);
    const small = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    const free = (x: number, z: number) => {
      if (Math.hypot(x, z) > 13.7) return false;
      if (Math.abs(x) < 3.36 && z < 8.8 && z > lotZ - 1.3) return false; // the street
      if (Math.abs(x) < 2.1 && Math.abs(z - lotZ) < 1.85) return false;
      if (SPOTS.some((p) => Math.hypot(p.x - x, p.z - z) < (p.id === "bridge" ? 2.85 : 0.9))) return false;
      return colliders.every((c) => (c.kind === "circle" ? Math.hypot(c.x - x, c.z - z) > c.r * 0.6 : Math.abs(x - c.x) > c.hw + 0.06 || Math.abs(z - c.z) > c.hd + 0.06));
    };
    const tufts: { x: number; z: number; y: number; h: number; w: number; ry: number; c: THREE.Color }[] = [];
    const greens = ["#6f9a38", "#7faa40", "#5f8f3a", "#8fb04a", "#53823a"].map((c) => new THREE.Color(c));
    const want = small ? 2600 : 6500;
    for (let tries = 0; tufts.length < want && tries < want * 3; tries++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 13.7;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!free(x, z)) continue;
      const wild = 0.5 + 0.5 * Math.sin(x * 0.9 + 2) * Math.cos(z * 0.8 - 1); // longer grass grows in drifts
      tufts.push({ x, z, y: groundHeight(x, z), h: 0.09 + wild * 0.15 + rnd() * 0.08, w: 0.8 + rnd() * 0.6, ry: rnd() * 6.28, c: greens[Math.floor(rnd() * greens.length)] });
    }
    const flowers: { x: number; z: number; y: number; h: number; s: number; ry: number; c: THREE.Color }[] = [];
    for (let tries = 0; flowers.length < (small ? 160 : 320) && tries < 3000; tries++) {
      // in patches, the way wildflowers seed themselves
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 13;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const c = new THREE.Color(FLOWERS[Math.floor(rnd() * FLOWERS.length)]);
      const n = 3 + Math.floor(rnd() * 5);
      for (let i = 0; i < n; i++) {
        const x = cx + (rnd() - 0.5) * 1.1;
        const z = cz + (rnd() - 0.5) * 1.1;
        if (free(x, z)) flowers.push({ x, z, y: groundHeight(x, z), h: 0.2 + rnd() * 0.16, s: 0.75 + rnd() * 0.5, ry: rnd() * 6.28, c: c.clone().offsetHSL((rnd() - 0.5) * 0.03, 0, (rnd() - 0.5) * 0.08) });
      }
    }
    return { tufts, flowers };
  }, [colliders, lotZ, seed]);
  // tell the butterflies where the flower heads are (the top of the petals)
  useEffect(() => setFlowerSpots(data.flowers.map((f) => ({ x: f.x, y: f.y + f.h + 0.03 * f.s, z: f.z }))), [data]);

  const tuftGeo = useMemo(() => {
    // seven curved blades fanning out, 1 unit tall: dark at the root, bright at the tip, lit from above like a lawn
    const pos: number[] = [];
    const col: number[] = [];
    const nor: number[] = [];
    const idx: number[] = [];
    const rnd = mulberry32(99);
    for (let b = 0; b < 7; b++) {
      const a = (b / 7) * Math.PI * 2 + rnd();
      const rad = 0.01 + rnd() * 0.06;
      const tall = 0.6 + rnd() * 0.5;
      const out = 0.04 + rnd() * 0.1;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const base = pos.length / 3;
      for (let i = 0; i < 3; i++) {
        const t = i / 2;
        const w = 0.011 * (1 - t * 0.9);
        const d = rad + out * t * t;
        pos.push(ca * d - sa * w, t * tall, sa * d + ca * w, ca * d + sa * w, t * tall, sa * d - ca * w);
        const k = 0.5 + 0.62 * t;
        col.push(k, k, k * 0.92, k, k, k * 0.92);
        nor.push(ca * 0.3, 1, sa * 0.3, ca * 0.3, 1, sa * 0.3);
        if (i < 2) idx.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }, []);
  const [petalGeo, stemGeo] = useMemo(() => {
    const paint = (g: THREE.BufferGeometry, rgb: [number, number, number]) => {
      const f = g.index ? g.toNonIndexed() : g;
      f.deleteAttribute("uv");
      const n = f.getAttribute("position").count;
      const c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) c.set(rgb, i * 3);
      f.setAttribute("color", new THREE.BufferAttribute(c, 3));
      return f;
    };
    const petals = Array.from({ length: 6 }, (_, i) => {
      const p = new THREE.CircleGeometry(0.034, 7).scale(0.72, 1, 1).translate(0, 0.036, 0).rotateX(-Math.PI / 2 + 0.28);
      return paint(p.rotateY((i / 6) * Math.PI * 2), [1, 1, 1]);
    });
    const eye = paint(new THREE.SphereGeometry(0.018, 8, 6).scale(1, 0.7, 1).translate(0, 0.006, 0), [0.95, 0.62, 0.08]);
    const stem = paint(new THREE.CylinderGeometry(0.005, 0.007, 0.4, 4).translate(0, -0.2, 0), [0.16, 0.3, 0.06]);
    const leaf = paint(new THREE.CircleGeometry(0.05, 6).scale(0.35, 1, 1).translate(0, 0.05, 0).rotateX(-0.9).translate(0, -0.16, 0), [0.18, 0.34, 0.07]);
    return [mergeGeometries(petals, false)!, mergeGeometries([eye, stem, leaf], false)!];
  }, []);

  const grass = useRef<THREE.InstancedMesh>(null);
  const bloom = useRef<THREE.InstancedMesh>(null);
  const stalk = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWind = wind;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uWind;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n float ph = uWind * 1.9 + instanceMatrix[3].x * 0.8 + instanceMatrix[3].z * 0.6;\n float bend = max(position.y, 0.0) * max(position.y, 0.0) * 0.12;\n transformed.x += sin(ph) * bend;\n transformed.z += cos(ph * 0.8) * bend * 0.6;",
        );
      // both sides of a blade are lit from above, like the lawn around it
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"));
    };
    m.customProgramCacheKey = () => "wind-meadow";
    return m;
  }, []);
  useEffect(
    () => () => {
      material.dispose();
      tuftGeo.dispose();
      petalGeo.dispose();
      stemGeo.dispose();
    },
    [material, tuftGeo, petalGeo, stemGeo],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    data.tufts.forEach((b, i) => {
      q.setFromEuler(e.set(0, b.ry, 0));
      grass.current?.setMatrixAt(i, m.compose(p.set(b.x, b.y - 0.01, b.z), q, s.set(b.w, b.h, b.w)));
      grass.current?.setColorAt(i, b.c);
    });
    data.flowers.forEach((f, i) => {
      q.setFromEuler(e.set(0.18 * Math.sin(i), f.ry, 0.18 * Math.cos(i * 1.7)));
      m.compose(p.set(f.x, f.y + f.h, f.z), q, s.setScalar(f.s));
      bloom.current?.setMatrixAt(i, m);
      stalk.current?.setMatrixAt(i, m);
      bloom.current?.setColorAt(i, f.c);
    });
    for (const im of [grass.current, bloom.current, stalk.current]) {
      if (!im) continue;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  }, [data]);

  return (
    <>
      <instancedMesh ref={grass} args={[tuftGeo, material, data.tufts.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={bloom} args={[petalGeo, material, data.flowers.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={stalk} args={[stemGeo, material, data.flowers.length]} frustumCulled={false} />
    </>
  );
}

/** Ticks the shared breeze clock (it stays 0 under reduced motion). */
function Breeze({ reduced }: { reduced: boolean }) {
  useFrame(({ clock }) => {
    wind.value = reduced ? 0 : clock.elapsedTime;
  });
  return null;
}

// ----------------------------------------------------------------------------- the component
export default function SolidWorld({ layout, tod, reduced = false }: { layout: PaperLayout; tod: TimeOfDay; reduced?: boolean }) {
  const built = useMemo(() => buildNeighbourhood(layout, tod), [layout, tod]);

  const quest = useMemo(() => buildQuestSet(tod), [tod]);
  useEffect(
    () => () => {
      quest.group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
      });
      quest.signs.forEach((s) => s.tex.dispose());
    },
    [quest],
  );

  // the visitor and Mochi cannot walk through what stands here
  const props = useMemo<Collider[]>(() => {
    const at = (id: string) => SPOTS.find((p) => p.id === id)!;
    const g = at("garden");
    const m = at("moving");
    const b = at("bridge");
    const c = at("cushion");
    const fm = { x: m.x, z: m.z, rot: Math.atan2(-m.x, -m.z) }; // the scene faces the middle of the island
    const movingHouse = toWorld(fm, 3.0, 0);
    const movingCrates = toWorld(fm, -2.3, 0.3);
    return [
      { kind: "circle", x: g.x, z: g.z, r: 1.5 },
      { kind: "circle", x: movingHouse[0], z: movingHouse[1], r: 1.3 },
      { kind: "circle", x: movingCrates[0], z: movingCrates[1], r: 0.75 },
      { kind: "circle", x: b.x, z: b.z, r: 1.6 },
      { kind: "circle", x: c.x, z: c.z, r: 1.2 },
    ];
  }, []);
  useEffect(() => {
    // the adopted cat's house (and the empty lot where it will stand)
    const lotHouse: Collider = { kind: "box", x: 0, z: layout.lotZ, hw: 1.9, hd: 1.6 };
    setColliders([...built.colliders, ...props, lotHouse]);
    return () => setColliders([]);
  }, [built, props, layout.lotZ]);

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
      <primitive object={quest.group} />
      {[...built.signs, ...quest.signs].map((s, i) => (
        <mesh key={i} position={s.pos} rotation={[0, s.rotY, 0]}>
          <planeGeometry args={[s.w, s.h]} />
          <meshBasicMaterial toneMapped={false} map={s.tex} color={night ? "#a8acd6" : "#ffffff"} />
        </mesh>
      ))}
      <Lanterns spots={built.lamps} tod={tod} />
      <Meadow colliders={built.colliders} lotZ={layout.lotZ} seed={layout.seed} />
      <Breeze reduced={reduced} />
    </>
  );
}
