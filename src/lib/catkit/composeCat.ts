/**
 * Kettle & Kitten - generated cat composer (one cat per URL).
 *
 * Dependency-free. Deterministic: the same seed string always gives the same
 * choices and the same SVG string (xmur3 + sfc32 PRNG, never Math.random).
 * Byte-for-byte twin of scripts/svgkit/compose.py.
 *
 * Usage:
 *   const svg = composeCatFromSeed(location.pathname);   // colours baked in
 *   el.innerHTML = svg;
 *   // or: const c = choicesFromSeed(seed); composeCat(c, { baked: false })
 *   //   keeps style="fill:var(--fur,...)" and sets --fur etc. on the root <svg>.
 *
 * Note: every composed cat reuses the ids kk-pencil, kk-crayon,
 * catkit-clip-head and catkit-clip-body-<body>. Their definitions are
 * identical across cats, so several cats inlined on one page render correctly.
 */
import {
  ACCESSORIES,
  BODIES,
  EARS,
  EYES,
  EYE_WEIGHTS,
  FURS,
  PARTS,
  PATTERNS,
  PATTERN_RULES,
  PATTERN_WEIGHTS,
  TAILS,
} from "./parts.generated";
import type { Accessory, Body, Ears, Eyes, FurColour, Pattern, Tail } from "./parts.generated";

export type { Accessory, Body, Ears, Eyes, Pattern, Tail } from "./parts.generated";

export interface CatChoices {
  body: Body;
  ears: Ears;
  tail: Tail;
  pattern: Pattern;
  /** FurColour name, e.g. "ginger". */
  fur: string;
  /** Index into PATTERN_RULES.calico.pairs (0 when not calico). */
  calicoPair: number;
  accessory: Accessory;
  eyes: Eyes;
}

export interface ComposeOptions {
  /** true (default): substitute colours into the markup. false: keep var() and set vars on the root. */
  baked?: boolean;
}

const SVG_NS = "http://www.w3.org/2000/svg";

/* ------------------------------------------------------------------ PRNG */
function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

function sfc32(a: number, b: number, c: number, d: number): () => number {
  return () => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

/** Seeded PRNG returning floats in [0, 1). */
export function makeRng(seed: string): () => number {
  const h = xmur3(seed);
  const r = sfc32(h(), h(), h(), h());
  for (let i = 0; i < 12; i++) r();
  return r;
}

function weighted<T extends string>(items: readonly T[], weights: Record<T, number>): T[] {
  const out: T[] = [];
  for (const it of items) for (let i = 0; i < weights[it]; i++) out.push(it);
  return out;
}

/* ------------------------------------------------------------------ choices */
export function choicesFromSeed(seed: string): CatChoices {
  const r = makeRng(seed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)] as T;
  const body = pick(BODIES);
  const ears = pick(EARS);
  const tail = pick(TAILS);
  const pattern = pick(weighted(PATTERNS, PATTERN_WEIGHTS));
  const fur = pick(PATTERN_RULES[pattern].furs);
  const pairs = PATTERN_RULES.calico.pairs ?? [];
  const calico = Math.floor(r() * pairs.length);
  const accessory = pick(ACCESSORIES);
  const eyes = pick(weighted(EYES, EYE_WEIGHTS));
  return { body, ears, tail, pattern, fur, calicoPair: pattern === "calico" ? calico : 0, accessory, eyes };
}

/** CSS custom-property values for a cat, in a fixed key order. */
export function coloursFor(ch: CatChoices): Record<string, string> {
  const fur: FurColour = FURS.find((f) => f.name === ch.fur) ?? (FURS[0] as FurColour);
  const rule = PATTERN_RULES[ch.pattern];
  const c: Record<string, string> = {
    "--fur": fur.fur,
    "--fur-hatch": fur.furHatch,
    "--fur-2": fur.stripe,
    "--fur-3": fur.furHatch,
    "--face-line": fur.faceLine ?? "#3f3238",
  };
  if (ch.pattern === "calico") {
    const pair = (rule.pairs ?? [])[ch.calicoPair];
    if (pair) {
      c["--fur-2"] = pair.fur2;
      c["--fur-3"] = pair.fur3;
    }
  } else if (rule.fur2 && rule.fur2.startsWith("#")) {
    c["--fur-2"] = rule.fur2;
  }
  if (rule.faceLine) c["--face-line"] = rule.faceLine;
  return c;
}

const VAR_RE = /var\((--[a-z0-9-]+),(#[0-9a-fA-F]{3,8})\)/g;

function bake(svg: string, colours: Record<string, string>): string {
  return svg.replace(VAR_RE, (_m, name: string, fallback: string) => colours[name] ?? fallback);
}

/* ------------------------------------------------------------------ compose */
export function composeCat(ch: CatChoices, opts: ComposeOptions = {}): string {
  const baked = opts.baked !== false;
  const col = coloursFor(ch);
  const b = PARTS.body[ch.body];
  const e = PARTS.ears[ch.ears];
  const t = PARTS.tail[ch.tail];
  const pat = PARTS.pattern[ch.pattern];
  const a = ch.accessory === "none" ? undefined : PARTS.acc[ch.accessory];
  const color = [
    t.color,
    pat.tail[ch.tail],
    b.color,
    pat.body[ch.body],
    e.color,
    PARTS.head.color,
    pat.head,
    e.front,
    PARTS.face.color,
    a ? a.color : "",
  ].join("");
  const line = [b.line, t.line, e.line, PARTS.head.line, a ? a.line : ""].join("");
  const face = PARTS.face.eyes[ch.eyes] + PARTS.face.rest;
  const data = [ch.body, ch.ears, ch.tail, ch.pattern, ch.fur, ch.accessory, ch.eyes].join("/");
  const style = baked
    ? ""
    : ' style="' +
      Object.entries(col)
        .map(([k, v]) => `${k}:${v}`)
        .join(";") +
      '"';
  const svg =
    `<svg xmlns="${SVG_NS}" viewBox="0 0 240 240" width="240" height="240" data-cat="${data}"${style}>` +
    `<defs>${PARTS.filters}${PARTS.head.defs}${b.defs}</defs>` +
    `<g class="catkit-cat" stroke-linecap="round" stroke-linejoin="round">` +
    `<g filter="url(#kk-crayon)">${b.shadow}</g>` +
    `<g transform="rotate(-30 120 120)"><g filter="url(#kk-pencil)"><g transform="rotate(30 120 120)">${color}</g></g></g>` +
    `<g filter="url(#kk-crayon)" fill="none" stroke="#3f3238">${line}</g>` +
    `<g filter="url(#kk-crayon)">${face}</g>` +
    `</g></svg>`;
  return baked ? bake(svg, col) : svg;
}

export function composeCatFromSeed(seed: string, opts: ComposeOptions = {}): string {
  return composeCat(choicesFromSeed(seed), opts);
}
