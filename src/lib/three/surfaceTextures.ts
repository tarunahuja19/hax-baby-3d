// Small tileable surface maps made in code (no image files): a colour variation, a bump and a
// roughness map for painted plaster, fired clay, brick, wood, rock, bark and lawn, plus two
// cut-out pictures: a cluster of leaves and what is seen through a window pane. The surface maps
// are grey-ish on purpose: the vertex colours supply the hue, the maps supply the tactile grain.

import * as THREE from "three";

export type SurfaceKind = "plaster" | "clay" | "brick" | "wood" | "stone" | "bark" | "grass";
type Maps = { color: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture };

const N = 256;
const cache = new Map<SurfaceKind, Maps>();

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Tileable value noise, `cx` by `cy` cells across the tile. */
function noise(cx: number, seed: number, cy = cx): Float32Array {
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    const gy = (y / N) * cy;
    const y0 = Math.floor(gy);
    const fy = gy - y0;
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    for (let x = 0; x < N; x++) {
      const gx = (x / N) * cx;
      const x0 = Math.floor(gx);
      const fx = gx - x0;
      const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
      const a = hash(x0 % cx, y0 % cy, seed);
      const b = hash((x0 + 1) % cx, y0 % cy, seed);
      const c = hash(x0 % cx, (y0 + 1) % cy, seed);
      const d = hash((x0 + 1) % cx, (y0 + 1) % cy, seed);
      out[y * N + x] = a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
  }
  return out;
}

/** Several octaves added up, so no single grid shows through as squares. Cell counts are primes on purpose. */
function fbm(cells: number[], seed: number, stretch = 1): Float32Array {
  const out = new Float32Array(N * N);
  let total = 0;
  cells.forEach((c, o) => {
    const k = Math.pow(0.58, o);
    total += k;
    const n = noise(c, seed + o * 17, Math.max(1, Math.round(c * stretch)));
    for (let i = 0; i < out.length; i++) out[i] += n[i] * k;
  });
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function toTexture(values: Float32Array, srgb: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  if (g) {
    const img = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const v = Math.max(0, Math.min(1, values[i])) * 255;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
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
    // limewashed plaster: big soft stains, small trowel ripples, a fine sandy grain
    const stain = fbm([3, 7, 13], 1);
    const ripple = fbm([11, 23, 47], 2);
    const grain = fbm([61, 127], 3);
    for (let i = 0; i < N * N; i++) {
      height[i] = ripple[i] * 0.55 + grain[i] * 0.45;
      tone[i] = 0.84 + stain[i] * 0.14 + grain[i] * 0.05;
      rough[i] = 0.82 + grain[i] * 0.18;
    }
  } else if (kind === "stone") {
    // weathered rock: pits and speckles (the stones themselves are real shapes, so no mortar lines here)
    const a = fbm([5, 11, 23, 47], 4);
    const speck = fbm([83, 127], 5);
    for (let i = 0; i < N * N; i++) {
      const pit = Math.max(0, 0.42 - a[i]) * 2.2;
      height[i] = a[i] * 0.7 + speck[i] * 0.3 - pit * 0.4;
      tone[i] = 0.74 + a[i] * 0.22 + speck[i] * 0.1 - pit * 0.25;
      rough[i] = 0.78 + speck[i] * 0.22;
    }
  } else if (kind === "brick") {
    const rows = 12;
    const cols = 4;
    const h = N / rows;
    const w = N / cols;
    const wob = fbm([17, 31], 6);
    const grain = fbm([43, 89], 7);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        const row = Math.floor(y / h);
        const xx = (x + (row % 2 ? w / 2 : 0)) % N;
        const col = Math.floor(xx / w);
        const ex = Math.min(xx - col * w, (col + 1) * w - xx);
        const ey = Math.min(y - row * h, (row + 1) * h - y);
        const e = Math.min(ex, ey) + (wob[i] - 0.5) * 2.4;
        const b = Math.min(1, Math.max(0, (e - 1.2) / 2));
        height[i] = b * (0.75 + grain[i] * 0.25);
        tone[i] = b ? 0.66 + hash(col, row, 8) * 0.26 + grain[i] * 0.1 : 1;
        if (b > 0 && b < 1) tone[i] = tone[i] * b + (1 - b);
        rough[i] = 0.8 + grain[i] * 0.2;
      }
    }
  } else if (kind === "clay") {
    // fired clay: cloudy, a little sooty, fine pores
    const a = fbm([5, 13, 29], 9);
    const p = fbm([71, 127], 10);
    for (let i = 0; i < N * N; i++) {
      height[i] = a[i] * 0.4 + p[i] * 0.6;
      tone[i] = 0.74 + a[i] * 0.24 + p[i] * 0.06;
      rough[i] = 0.68 + p[i] * 0.25;
    }
  } else if (kind === "wood" || kind === "bark") {
    // grain runs along v: noise squeezed across and stretched along the board
    const bark = kind === "bark";
    const long = fbm(bark ? [13, 29, 61] : [19, 43, 97], bark ? 12 : 11, bark ? 0.25 : 0.06);
    const warp = fbm([3, 7], 13);
    const fine = fbm([53, 113], 14, 0.3);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        const xx = (x + Math.round((warp[i] - 0.5) * (bark ? 26 : 14)) + N) % N;
        const g = long[y * N + xx];
        const crack = Math.max(0, (bark ? 0.47 : 0.36) - g) * (bark ? 4 : 5);
        height[i] = g * 0.7 + fine[i] * 0.3 - crack * 0.5;
        tone[i] = (bark ? 0.6 : 0.72) + g * 0.3 + fine[i] * 0.08 - crack * 0.4;
        rough[i] = 0.62 + fine[i] * 0.3;
      }
    }
  } else {
    // mown lawn: short strokes at every angle over clumps
    const clump = fbm([5, 11, 23], 15);
    const strokes = new Float32Array(N * N).fill(0.35);
    for (let s = 0; s < 5200; s++) {
      const x0 = hash(s, 1, 16) * N;
      const y0 = hash(s, 2, 16) * N;
      const a = hash(s, 3, 16) * Math.PI * 2;
      const len = 5 + hash(s, 4, 16) * 9;
      const v = 0.2 + hash(s, 5, 16) * 0.8;
      for (let t = 0; t < len; t++) {
        const px = (Math.floor(x0 + Math.cos(a) * t) + N) % N;
        const py = (Math.floor(y0 + Math.sin(a) * t) + N) % N;
        strokes[py * N + px] = v * (0.6 + 0.4 * (t / len));
      }
    }
    for (let i = 0; i < N * N; i++) {
      height[i] = strokes[i];
      tone[i] = 0.62 + clump[i] * 0.2 + strokes[i] * 0.22;
      rough[i] = 0.85 + strokes[i] * 0.15;
    }
  }

  const maps = { color: toTexture(tone, true), bump: toTexture(height, false), rough: toTexture(rough, false) };
  cache.set(kind, maps);
  return maps;
}

let leafTex: THREE.CanvasTexture | null = null;
/** A spray of about twenty leaves on a transparent card (grey: the vertex colour tints it). */
export function leafTexture(): THREE.CanvasTexture {
  if (leafTex) return leafTex;
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  if (g) {
    for (let i = 0; i < 78; i++) {
      const ring = i / 78;
      const a = hash(i, 1, 21) * Math.PI * 2;
      const r = (1 - ring * 0.9) * 96 + hash(i, 2, 21) * 14; // outer leaves first, the middle on top
      const x = S / 2 + Math.cos(a) * r;
      const y = S / 2 + Math.sin(a) * r;
      const L = 15 + hash(i, 3, 21) * 8;
      const v = Math.round(140 + ring * 70 + hash(i, 4, 21) * 35);
      g.save();
      g.translate(x, y);
      g.rotate(a + (hash(i, 5, 21) - 0.5) * 1.5);
      const grad = g.createLinearGradient(-L, 0, L, 0);
      grad.addColorStop(0, `rgb(${v - 42},${v - 42},${v - 42})`);
      grad.addColorStop(1, `rgb(${v},${v},${v})`);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(-L, 0);
      g.quadraticCurveTo(-L * 0.1, -L * 0.62, L, 0);
      g.quadraticCurveTo(-L * 0.1, L * 0.62, -L, 0);
      g.fill();
      g.strokeStyle = `rgba(255,255,255,.28)`;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-L, 0);
      g.lineTo(L * 0.9, 0);
      g.stroke();
      g.restore();
    }
    // colour under the transparent parts too, so far-away leaves get no dark fringe
    const img = g.getImageData(0, 0, S, S);
    for (let i = 0; i < S * S; i++) if (img.data[i * 4 + 3] < 8) img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 190;
    g.putImageData(img, 0, 0);
  }
  leafTex = new THREE.CanvasTexture(c);
  leafTex.colorSpace = THREE.SRGBColorSpace;
  leafTex.anisotropy = 4;
  return leafTex;
}

let paneTex: THREE.CanvasTexture | null = null;
/** What a window shows: a dim room, linen curtains drawn aside, and a slanting reflection. */
export function paneTexture(): THREE.CanvasTexture {
  if (paneTex) return paneTex;
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  if (g) {
    const room = g.createLinearGradient(0, 0, 0, S);
    room.addColorStop(0, "#43535f");
    room.addColorStop(0.55, "#525c62");
    room.addColorStop(1, "#33373b");
    g.fillStyle = room;
    g.fillRect(0, 0, S, S);
    const lamp = g.createRadialGradient(S * 0.5, S * 0.5, 4, S * 0.5, S * 0.5, S * 0.5);
    lamp.addColorStop(0, "rgba(255,226,170,.55)");
    lamp.addColorStop(1, "rgba(255,226,170,0)");
    g.fillStyle = lamp;
    g.fillRect(0, 0, S, S);
    for (const side of [0, 1]) {
      for (let f = 0; f < 9; f++) {
        const v = 208 + (f % 2 ? 34 : 0) - f * 3;
        g.fillStyle = `rgb(${v},${v - 8},${v - 24})`;
        const x = side ? S - (f + 1) * 8 : f * 8;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + 9, 0);
        const pull = (side ? 1 : -1) * 0.16 * f * 8;
        g.quadraticCurveTo(x + 9 + pull, S * 0.5, x + 9 + pull * 1.6, S);
        g.lineTo(x + pull * 1.6, S);
        g.quadraticCurveTo(x + pull, S * 0.5, x, 0);
        g.fill();
      }
    }
    g.fillStyle = "#efe4cc";
    g.fillRect(0, 0, S, 22);
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      g.arc(i * 23 + 4, 22, 12, 0, Math.PI);
      g.fill();
    }
    g.fillStyle = "rgba(255,255,255,.13)";
    g.beginPath();
    g.moveTo(S * 0.36, S);
    g.lineTo(S * 0.72, 0);
    g.lineTo(S * 0.9, 0);
    g.lineTo(S * 0.54, S);
    g.fill();
  }
  paneTex = new THREE.CanvasTexture(c);
  paneTex.colorSpace = THREE.SRGBColorSpace;
  return paneTex;
}
