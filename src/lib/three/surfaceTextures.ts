// Small tileable surface maps made in code (no image files): a colour variation, a bump and a
// roughness map for painted plaster, clay tiles, wood, cobbled stone and foliage. They are
// grey-ish on purpose: the vertex colours supply the hue, the maps supply the tactile grain.

import * as THREE from "three";

export type SurfaceKind = "plaster" | "clay" | "wood" | "stone" | "foliage";
type Maps = { color: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture };

const N = 256;
const cache = new Map<SurfaceKind, Maps>();

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Tileable value noise, `cells` cells across the tile. */
function noise(cells: number, seed: number): Float32Array {
  const out = new Float32Array(N * N);
  const s = N / cells;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const gx = x / s;
      const gy = y / s;
      const x0 = Math.floor(gx);
      const y0 = Math.floor(gy);
      const fx = gx - x0;
      const fy = gy - y0;
      const u = fx * fx * (3 - 2 * fx);
      const v = fy * fy * (3 - 2 * fy);
      const a = hash(x0 % cells, y0 % cells, seed);
      const b = hash((x0 + 1) % cells, y0 % cells, seed);
      const c = hash(x0 % cells, (y0 + 1) % cells, seed);
      const d = hash((x0 + 1) % cells, (y0 + 1) % cells, seed);
      out[y * N + x] = a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
  }
  return out;
}

const mix = (a: Float32Array, b: Float32Array, k: number) => a.map((v, i) => v * (1 - k) + b[i] * k);

function toTexture(values: Float32Array, srgb: boolean, tint?: [number, number, number]): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  if (g) {
    const img = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const v = Math.max(0, Math.min(1, values[i]));
      img.data[i * 4] = v * 255 * (tint ? tint[0] : 1);
      img.data[i * 4 + 1] = v * 255 * (tint ? tint[1] : 1);
      img.data[i * 4 + 2] = v * 255 * (tint ? tint[2] : 1);
      img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function surfaceMaps(kind: SurfaceKind): Maps {
  const hit = cache.get(kind);
  if (hit) return hit;
  const height = new Float32Array(N * N);
  const tone = new Float32Array(N * N);
  const rough = new Float32Array(N * N);

  if (kind === "plaster") {
    // painted plaster: soft trowel marks and a fine grain
    const a = noise(6, 1);
    const b = noise(24, 2);
    const c = noise(96, 3);
    for (let i = 0; i < N * N; i++) {
      height[i] = a[i] * 0.45 + b[i] * 0.3 + c[i] * 0.25;
      tone[i] = 0.9 + height[i] * 0.1;
      rough[i] = 0.8 + c[i] * 0.2;
    }
  } else if (kind === "stone") {
    // cobbles / paving: rounded stones with dark mortar between them
    const rows = 8;
    const h = N / rows;
    const wob = noise(16, 4);
    const grain = noise(64, 5);
    for (let y = 0; y < N; y++) {
      const row = Math.floor(y / h);
      const cols = 5;
      const w = N / cols;
      const off = row % 2 ? w / 2 : 0;
      for (let x = 0; x < N; x++) {
        const xx = (x + off) % N;
        const col = Math.floor(xx / w);
        const fx = (xx - col * w) / w - 0.5;
        const fy = (y - row * h) / h - 0.5;
        const edge = 1 - Math.max(Math.abs(fx) * 2, Math.abs(fy) * 2) + wob[y * N + x] * 0.12;
        const stone = Math.min(1, Math.max(0, edge * 4));
        const shade = 0.82 + hash(col, row, 7) * 0.18;
        height[y * N + x] = stone * (0.7 + grain[y * N + x] * 0.3);
        tone[y * N + x] = (0.55 + stone * 0.45) * shade;
        rough[y * N + x] = 0.82 + (1 - stone) * 0.18;
      }
    }
  } else if (kind === "clay") {
    // roof tiles in staggered rows
    const rows = 10;
    const h = N / rows;
    const grain = noise(48, 6);
    for (let y = 0; y < N; y++) {
      const row = Math.floor(y / h);
      const cols = 8;
      const w = N / cols;
      const off = row % 2 ? w / 2 : 0;
      for (let x = 0; x < N; x++) {
        const xx = (x + off) % N;
        const col = Math.floor(xx / w);
        const fx = (xx - col * w) / w;
        const fy = (y - row * h) / h;
        const curve = Math.sin(fx * Math.PI) * 0.6 + fy * 0.4; // each tile is a little scoop
        height[y * N + x] = curve * (0.8 + grain[y * N + x] * 0.2);
        tone[y * N + x] = (0.78 + hash(col, row, 8) * 0.22) * (0.9 + fy * 0.1);
        rough[y * N + x] = 0.75 + grain[y * N + x] * 0.2;
      }
    }
  } else if (kind === "wood") {
    // long grain, stretched along the board
    const a = noise(4, 9);
    const fine = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) fine[y * N + x] = 0.5 + 0.5 * Math.sin(x * 0.45 + a[y * N + x] * 9 + hash(x >> 3, 0, 10) * 2);
    const n2 = noise(32, 11);
    for (let i = 0; i < N * N; i++) {
      height[i] = fine[i] * 0.7 + n2[i] * 0.3;
      tone[i] = 0.82 + fine[i] * 0.18;
      rough[i] = 0.5 + n2[i] * 0.25;
    }
  } else {
    // foliage: mottled leaf clumps
    const a = noise(10, 12);
    const b = noise(40, 13);
    const c = mix(a, b, 0.5);
    for (let i = 0; i < N * N; i++) {
      height[i] = c[i];
      tone[i] = 0.78 + c[i] * 0.22;
      rough[i] = 0.7 + b[i] * 0.25;
    }
  }

  const maps = { color: toTexture(tone, true), bump: toTexture(height, false), rough: toTexture(rough, false) };
  cache.set(kind, maps);
  return maps;
}
