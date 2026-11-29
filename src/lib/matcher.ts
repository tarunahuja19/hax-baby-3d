import type { RouteInfo } from "../contracts/types";

// "It knows the way back": fuzzy-match what the visitor typed (or said)
// against the café's real routes. Runs entirely in the browser; no AI needed.

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

export type Suggestion = { route: RouteInfo; keyword: string; distance: number };

/** Split free text or a URL path into lowercase word tokens. */
export function tokens(text: string): string[] {
  let t = text;
  try {
    t = decodeURIComponent(t);
  } catch {
    // keep raw
  }
  // \p{M} keeps combining marks, so Devanagari words are not cut at their vowel signs
  return t
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((w) => w.length >= 3);
}

// Hindi and Japanese keywords: these scripts are matched by "contains" (Japanese has no spaces).
const NON_LATIN = /[ऀ-ॿ぀-ヿ一-鿿]/;

/**
 * Best matching real route for some text, or null if nothing is close.
 * A token matches a keyword when it is within about a third of the keyword's
 * length in edits, or is a clear prefix of it ("matc" -> "matcha").
 * `skipHome` keeps "home" out of suggestions unless the text really says it.
 */
export function suggestRoute(
  text: string,
  routes: RouteInfo[],
  opts: { skipHome?: boolean } = {},
): Suggestion | null {
  let best: Suggestion | null = null;
  const lower = text.toLowerCase();
  for (const route of routes) {
    for (const keyword of route.keywords) {
      if (NON_LATIN.test(keyword)) {
        if (lower.includes(keyword) && (!best || best.distance > 0)) best = { route, keyword, distance: 0 };
        continue;
      }
      for (const tok of tokens(text)) {
        const d = levenshtein(tok, keyword);
        const allowed = Math.max(1, Math.floor(keyword.length / 3));
        const isPrefix = tok.length >= 4 && keyword.startsWith(tok);
        if (d <= allowed || isPrefix) {
          if (opts.skipHome && route.id === "home" && d > 0) continue;
          const score = isPrefix ? Math.min(d, 1) : d;
          if (!best || score < best.distance) {
            best = { route, keyword, distance: score };
          }
        }
      }
    }
  }
  return best;
}
