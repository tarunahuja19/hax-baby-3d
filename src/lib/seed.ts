import type { SeedInfo } from "../contracts/types";

// Pure, dependency-free helpers shared by the card (name of the adopted cat)
// and the 3D world (island + cat seeds). NEVER use Math.random in generation:
// the same URL must always give the same island and the same cat.

const MAX_SEGMENTS = 6;
const MAX_SEGMENT_LEN = 24;

/** xmur3 string hash: returns a function producing successive 32-bit seeds. */
export function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

/** mulberry32 PRNG: small, fast, deterministic. Returns floats in [0, 1). */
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

/** Seed for a path prefix, so /deep/lost/a and /deep/lost/b share early districts. */
export function seedForPrefix(segments: string[], count: number): number {
  return xmur3(segments.slice(0, count).join("/"))();
}

/**
 * Clean a pathname for seeding: decode safely (a malformed %E0 must not throw
 * and cause a console error), drop query/hash, lowercase, cap segment count
 * and length.
 */
export function normalizePath(pathname: string): SeedInfo {
  let p = pathname.split("?")[0].split("#")[0];
  try {
    p = decodeURIComponent(p);
  } catch {
    // keep the raw path
  }
  const segments = p
    .toLowerCase()
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_SEGMENTS)
    .map((s) => s.slice(0, MAX_SEGMENT_LEN));
  return { segments, seed: xmur3(segments.join("/"))() };
}

const FALLBACK_NAMES = [
  "Biscuit",
  "Pumpkin",
  "Waffles",
  "Noodle",
  "Maple",
  "Pickle",
  "Clover",
  "Tofu",
  "Mango",
  "Pudding",
];

// Small safety net so a rude URL segment never becomes a cat's name.
const BLOCKLIST = ["fuck", "shit", "cunt", "dick", "bitch", "nazi", "porn", "sex", "rape", "slut", "whore"];

function isRude(s: string): boolean {
  const flat = s.toLowerCase().replace(/[^a-z]/g, "");
  return BLOCKLIST.some((w) => flat.includes(w));
}

/** The name of the cat who "moved out", taken from the last path segment. */
export function catName(info: SeedInfo): string {
  const fallback = FALLBACK_NAMES[info.seed % FALLBACK_NAMES.length];
  const last = info.segments[info.segments.length - 1];
  if (!last) return fallback;
  const cleaned = last
    .replace(/\.[a-z0-9]{1,5}$/, "") // strip file extension (.php, .html)
    .replace(/[-_+.]+/g, " ")
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim();
  const word = cleaned.split(" ")[0] ?? "";
  if (word.length < 2 || word.length > 14 || /^\d+$/.test(word) || isRude(word)) {
    return fallback;
  }
  return word.charAt(0).toUpperCase() + word.slice(1);
}
