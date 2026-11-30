"use client";

// The floating island: a lawn with a gently rolling outer meadow (the middle, where the street,
// the quest places and the walking happen, is flat), a rounded rim, and an underside of layered
// earth, clay and rock that narrows to a hanging point. Vertex colours give the patchy grass and
// the strata; the stone bump map gives the cliff its grain.

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SPOTS } from "../lib/quest";
import { mulberry32 } from "../lib/seed";
import { surfaceMaps } from "../lib/three/surfaceTextures";

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Ground height: flat in the middle and around the quest places, softly rolling toward the rim. */
export function groundHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  let h = smooth(8.5, 12.5, r) * (0.2 + 0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.6) + 0.09 * Math.sin((x + z) * 0.5));
  h *= smooth(3.6, 5.6, Math.abs(x)); // level along the street and at the empty lot
  for (const s of SPOTS) h *= smooth(2.8, 5.0, Math.hypot(x - s.x, z - s.z));
  return Math.max(0, h);
}

function build(radius: number) {
  const rnd = mulberry32(7771);
  const S = 80;
  const R = 24;
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  const grassA = new THREE.Color("#8fb548");
  const grassB = new THREE.Color("#5f9440");

  const push = (x: number, y: number, z: number, color: THREE.Color) => {
    pos.push(x, y, z);
    col.push(color.r, color.g, color.b);
    uv.push(x * 0.62, z * 0.62 + y * 0.5);
    return pos.length / 3 - 1;
  };

  // ---- the lawn
  for (let k = 0; k <= R; k++) {
    const r = radius * (k / R);
    for (let s = 0; s < S; s++) {
      const a = (s / S) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const patch = 0.5 + 0.5 * Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.5 - 0.7) + 0.25 * Math.sin((x - z) * 1.3);
      c.copy(grassA).lerp(grassB, THREE.MathUtils.clamp(patch, 0, 1));
      push(x, groundHeight(x, z), z, c);
    }
  }
  for (let k = 0; k < R; k++) {
    for (let s = 0; s < S; s++) {
      const a = k * S + s;
      const b = k * S + ((s + 1) % S);
      const d = (k + 1) * S + s;
      const e = (k + 1) * S + ((s + 1) % S);
      idx.push(a, b, d, b, e, d);
    }
  }

  const lawnCount = idx.length;

  // ---- the rounded rim and the layered cliff
  const profile = [
    { r: radius, y: 0 }, // the lawn's edge (height blended in below)
    { r: radius + 0.18, y: -0.22 },
    { r: radius + 0.12, y: -1.0 },
    { r: radius - 0.6, y: -2.0 },
    { r: radius - 1.9, y: -3.1 },
    { r: radius - 4.2, y: -4.4 },
    { r: radius - 9.0, y: -5.6 },
    { r: 0, y: -6.6 },
  ];
  const amp = [0, 0.15, 0.3, 0.55, 0.9, 1.3, 1.6, 0];
  const phase = profile.map(() => [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28]);
  const band = ["#8a6a45", "#7a5a40", "#b8895f", "#a79a8e", "#6e5f5c", "#5a4c4c", "#4c4048"].map((h) => new THREE.Color(h));
  const ringAt = (i: number, a: number) => {
    const p = profile[i];
    const j = amp[i] * (0.5 * Math.sin(3 * a + phase[i][0]) + 0.3 * Math.sin(7 * a + phase[i][1]) + 0.2 * Math.sin(13 * a + phase[i][2]));
    const r = Math.max(0, p.r + j);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    return { x, z, y: i === 0 ? groundHeight(Math.cos(a) * radius, Math.sin(a) * radius) : p.y };
  };
  for (let b = 0; b < profile.length - 1; b++) {
    const start = pos.length / 3;
    for (let s = 0; s < S; s++) {
      const a = (s / S) * Math.PI * 2;
      const p0 = ringAt(b, a);
      const p1 = ringAt(b + 1, a);
      c.copy(band[b]).multiplyScalar(0.85 + 0.15 * Math.sin(a * 9 + b));
      push(p0.x, p0.y, p0.z, c);
      push(p1.x, p1.y, p1.z, c);
    }
    for (let s = 0; s < S; s++) {
      const n = (s + 1) % S;
      const a0 = start + s * 2;
      const a1 = start + n * 2;
      idx.push(a0, a0 + 1, a1, a1, a0 + 1, a1 + 1);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.addGroup(0, lawnCount, 0); // the lawn
  g.addGroup(lawnCount, idx.length - lawnCount, 1); // the cliff
  g.computeVertexNormals();
  return g;
}

export default function Island({ radius = 14 }: { radius?: number }) {
  const geometry = useMemo(() => build(radius), [radius]);
  const material = useMemo(() => {
    const lawn = surfaceMaps("grass");
    const rock = surfaceMaps("stone");
    return [
      new THREE.MeshStandardMaterial({ vertexColors: true, map: lawn.color, bumpMap: lawn.bump, bumpScale: 1.6, roughness: 1, metalness: 0 }),
      new THREE.MeshStandardMaterial({ vertexColors: true, map: rock.color, bumpMap: rock.bump, bumpScale: 2, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
    ];
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.forEach((m) => m.dispose());
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} receiveShadow />;
}
