import * as THREE from "three";
import { buildCutout } from "../lib/three/loadCutout";
import { mergeCutout } from "./mergeCutout";

// Loads Jemin's pencil-style art for the 3D world, once, on demand:
//  - cutouts (public/assets/world/*.svg): extruded paper cards, merged to few draw calls
//  - sprites (public/assets/quests, characters): his pencil-filtered drawings as
//    stand-up cards (crisp textures drawn from the SVG at a chosen resolution)
// Any single file that fails just goes missing: the scene falls back to primitives.

export const CUTOUTS = [
  "island-top",
  "street-tile",
  "cafe-building",
  "house-a",
  "house-b",
  "house-c",
  "house-d",
  "tree-round",
  "tree-pine",
  "tree-blossom",
  "bush",
  "flowers-a",
  "flowers-b",
  "lamppost-unlit",
  "lamppost-lit",
  "signpost-double",
  "empty-lot",
  "popup-house-open",
] as const;
export type CutName = (typeof CUTOUTS)[number];

/** id -> file under /assets (drawn SVG, converted to a texture). */
export const SPRITES = {
  "letter-h": "quests/letter-h.svg",
  "letter-o": "quests/letter-o.svg",
  "letter-m": "quests/letter-m.svg",
  "letter-e": "quests/letter-e.svg",
  "herb-patch": "quests/herb-patch.svg",
  "plant-label": "quests/plant-label.svg",
  boxes: "quests/boxes.svg",
  "house-cat-legs": "quests/house-cat-legs.svg",
  "yarn-bridge": "quests/yarn-bridge.svg",
  "window-seat": "quests/window-seat.svg",
  cushion: "quests/cushion.svg",
  "mochi-sitting": "characters/mochi/mochi-sitting.svg",
  "mochi-purring": "characters/mochi/mochi-purring.svg",
  "mochi-curious": "characters/mochi/mochi-curious.svg",
  "mochi-embarrassed": "characters/mochi/mochi-embarrassed.svg",
  "mochi-proud": "characters/mochi/mochi-proud.svg",
  "mochi-sleepy": "characters/mochi/mochi-sleepy-night.svg",
  "mochi-walk-a": "characters/mochi/mochi-walking-a.svg",
  "mochi-walk-b": "characters/mochi/mochi-walking-b.svg",
} as const;
export type SpriteName = keyof typeof SPRITES;

export type SpriteTex = { tex: THREE.CanvasTexture; aspect: number };
export type Kit = {
  cut: Partial<Record<CutName, THREE.Group>>;
  sprite: Partial<Record<SpriteName, SpriteTex>>;
};

const A = "/assets/";
const MAX_SIDE = 768; // keeps GPU memory sane on phones

const SATURATION = 1.6; // bolder, cartoon colour for the stand-up drawings
const CONTRAST = 1.08;

/** Push saturation and contrast of a drawn canvas (done by hand: canvas filters are not in every browser). */
function boost(ctx: CanvasRenderingContext2D, w: number, h: number) {
  let img: ImageData;
  try {
    img = ctx.getImageData(0, 0, w, h);
  } catch {
    return; // a tainted canvas cannot be read: keep the drawing as it is
  }
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    d[i] = Math.max(0, Math.min(255, (y + (r - y) * SATURATION - 128) * CONTRAST + 128));
    d[i + 1] = Math.max(0, Math.min(255, (y + (g - y) * SATURATION - 128) * CONTRAST + 128));
    d[i + 2] = Math.max(0, Math.min(255, (y + (b - y) * SATURATION - 128) * CONTRAST + 128));
  }
  ctx.putImageData(img, 0, 0);
}

/** Draw SVG markup to a canvas at a given pixel width and use it as a texture. */
export async function svgToTexture(svgText: string, targetW = 512): Promise<SpriteTex> {
  const vb = /viewBox="([\d.\-\s,]+)"/.exec(svgText)?.[1].split(/[\s,]+/).map(Number) ?? [0, 0, 200, 200];
  const aspect = vb[2] / vb[3];
  let w = Math.round(Math.min(targetW, MAX_SIDE));
  let h = Math.round(w / aspect);
  if (h > MAX_SIDE) {
    h = MAX_SIDE;
    w = Math.round(h * aspect);
  }
  const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.width = w;
    img.height = h;
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx?.drawImage(img, 0, 0, w, h);
    if (ctx) boost(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { tex, aspect };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const text = async (path: string) => {
  const r = await fetch(A + path);
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.text();
};

// layers that must stay separate: windows (recoloured at night) and the door seal (hidden when the door opens)
const keepLayer = (layer: string, data: Record<string, string>) =>
  "night" in data || layer === "door-seal" || layer === "door-paw";

let cached: Promise<Kit> | null = null;

export function loadKit(gradientMap: THREE.Texture): Promise<Kit> {
  cached ??= (async () => {
    const kit: Kit = { cut: {}, sprite: {} };
    await Promise.all([
      ...CUTOUTS.map(async (name) => {
        try {
          const raw = buildCutout(await text(`world/${name}.svg`), { gradientMap });
          kit.cut[name] = mergeCutout(raw, keepLayer);
        } catch {
          /* missing piece: the scene falls back to a primitive */
        }
      }),
      ...(Object.entries(SPRITES) as [SpriteName, string][]).map(async ([name, file]) => {
        try {
          const wide = name.startsWith("mochi-walk") || name === "yarn-bridge" || name === "herb-patch";
          kit.sprite[name] = await svgToTexture(await text(file), wide ? 640 : 512);
        } catch {
          /* missing sprite */
        }
      }),
    ]);
    return kit;
  })();
  return cached;
}
