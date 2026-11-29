/**
 * Shared colored-pencil grain for the paper-diorama world.
 *
 * Returns a square grayscale canvas (light paper with diagonal pencil streaks and
 * paper tooth). It is meant to be MULTIPLIED with a material colour (use it as
 * `map` on MeshToonMaterial / MeshStandardMaterial; `color` carries the hue).
 * Deterministic: a seeded mulberry32 PRNG, never Math.random. Tileable: every
 * streak is also drawn wrapped at +-size so RepeatWrapping shows no seams.
 *
 * No three.js dependency, so it can also be used for 2D canvases.
 */

export interface PencilTextureOptions {
  /** canvas size in px (square). Default 256. */
  size?: number;
  /** PRNG seed. Default 404. */
  seed?: number;
  /** streak angle in degrees, measured up from the +x axis. Default 56 (matches kk-pencil). */
  angle?: number;
  /** number of pencil streaks. Default 900. */
  streaks?: number;
  /** 0..1 overall strength of the grain (0 = flat white). Default 1. */
  strength?: number;
}

/** mulberry32: tiny, fast, deterministic PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPencilTexture(opts: PencilTextureOptions = {}): HTMLCanvasElement {
  const size = opts.size ?? 256;
  const seed = opts.seed ?? 404;
  const angle = ((opts.angle ?? 56) * Math.PI) / 180;
  const streaks = opts.streaks ?? 900;
  const strength = Math.min(1, Math.max(0, opts.strength ?? 1));
  const rand = mulberry32(seed);

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. paper base (near-white so the material colour stays true)
  const base = Math.round(255 - 10 * strength);
  ctx.fillStyle = `rgb(${base},${base},${base})`;
  ctx.fillRect(0, 0, size, size);

  // 2. diagonal colored-pencil streaks (darker and lighter strokes), wrapped for tiling
  ctx.lineCap = 'round';
  const dirX = Math.cos(angle);
  const dirY = -Math.sin(angle);
  for (let i = 0; i < streaks; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = (6 + rand() * 18) * (size / 256);
    const jitter = (rand() - 0.5) * 0.25;
    const dx = (dirX * Math.cos(jitter) - dirY * Math.sin(jitter)) * len;
    const dy = (dirX * Math.sin(jitter) + dirY * Math.cos(jitter)) * len;
    const light = rand() < 0.22;
    const v = light ? 255 : Math.round(255 - (25 + rand() * 45) * strength);
    ctx.strokeStyle = `rgba(${v},${v},${v},${(light ? 0.55 : 0.35 + rand() * 0.35).toFixed(3)})`;
    ctx.lineWidth = (0.6 + rand() * 1.4) * (size / 256);
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const sx = x + ox;
        const sy = y + oy;
        if (sx + Math.abs(dx) < -2 || sx - Math.abs(dx) > size + 2) continue;
        if (sy + Math.abs(dy) < -2 || sy - Math.abs(dy) > size + 2) continue;
        ctx.beginPath();
        ctx.moveTo(sx - dx / 2, sy - dy / 2);
        ctx.lineTo(sx + dx / 2, sy + dy / 2);
        ctx.stroke();
      }
    }
  }

  // 3. paper tooth: per-pixel speckle that leaves tiny pale gaps and dark pits
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let p = 0; p < d.length; p += 4) {
    const r = rand();
    let m = 1 - rand() * 0.06 * strength; // fine grain
    if (r < 0.035) m -= 0.12 * strength; // pit
    else if (r > 0.97) m = 1.04; // paper showing through
    const g = Math.max(0, Math.min(255, Math.round(d[p] * m)));
    d[p] = d[p + 1] = d[p + 2] = g;
    d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
