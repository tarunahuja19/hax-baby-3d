// Pure server-side helpers for the voice routes: rate limits, spend caps and
// reply cleaning. No imports, so scripts/selftest.mjs can test it directly.
//
// LIMITATION (stated in the README): counters live in memory per serverless
// instance, so they reset on cold starts and are not shared between instances.
// The real spend ceiling is the billing budget set in the provider consoles;
// these limits stop casual abuse and keep each visitor's session small.

const DAY = 86_400_000;
const hits = new Map<string, number[]>();
const daily = new Map<string, number>();

/** Per-visitor limit: at most `perMinute` calls a minute and `perDay` a day. */
export function allow(key: string, perMinute: number, perDay: number, now = Date.now()): boolean {
  const arr = (hits.get(key) ?? []).filter((t) => now - t < DAY);
  const lastMinute = arr.filter((t) => now - t < 60_000).length;
  if (lastMinute >= perMinute || arr.length >= perDay) {
    hits.set(key, arr);
    return false;
  }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) {
    // keep memory bounded: drop the oldest visitors
    for (const k of [...hits.keys()].slice(0, 1000)) hits.delete(k);
  }
  return true;
}

/** Global per-day cap for one kind of call (UTC day). */
export function globalAllow(bucket: string, cap: number, now = Date.now()): boolean {
  const key = `${bucket}:${new Date(now).toISOString().slice(0, 10)}`;
  const used = daily.get(key) ?? 0;
  if (used >= cap) return false;
  daily.set(key, used + 1);
  if (daily.size > 20) {
    for (const k of [...daily.keys()].slice(0, daily.size - 5)) daily.delete(k);
  }
  return true;
}

/** Test helper. */
export function resetGuards() {
  hits.clear();
  daily.clear();
}

/** Pull the first JSON object out of a model reply (it may add prose or code fences). */
export function extractJson(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const v = JSON.parse(raw.slice(start, end + 1));
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// Characters a Hindi / Japanese reply may contain: its own script, digits, spaces and punctuation. No Latin letters.
const ALLOWED = {
  hi: /^[ऀ-ॿ‌‍\s0-9.,!?'"“”‘’()\-:;~…।॥]+$/,
  ja: /^[　-〿぀-ヿ㐀-鿿＀-￯\s0-9.,!?'"()\-:;~…]+$/,
} as const;
const NATIVE = { hi: /[ऀ-ॿ]/, ja: /[぀-ヿ㐀-鿿]/ } as const;

/**
 * Is this reply actually written in the requested language? The model sometimes drifts:
 * English words inside Hindi ("हमारे cats पेज"), or a stray Bengali letter in Japanese. Such
 * a reply is rejected so the page falls back to Mochi's scripted line.
 */
export function scriptOk(text: string, lang: "en" | "hi" | "ja"): boolean {
  // English: a reply written in Hindi or Japanese is wrong for a visitor who chose English
  if (lang === "en") return !/[ऀ-ॿ぀-ヿ㐀-鿿]/.test(text);
  if (!ALLOWED[lang].test(text)) return false; // another script (or a Latin word) slipped in
  return NATIVE[lang].test(text);
}

export type Cleaned = { text: string; emotion: string; routeId: string | null };

/**
 * Make a model reply safe to show and speak:
 *  - plain text only (no markup), at most `maxLen` characters
 *  - emotion and route must come from the allowed lists, anything else is dropped
 *  - rude output is rejected (returns null so the caller falls back to a scripted line)
 */
export function cleanReply(
  raw: string,
  allowed: { emotions: readonly string[]; routeIds: readonly string[] },
  isRude: (s: string) => boolean,
  maxLen = 140,
): Cleaned | null {
  const obj = extractJson(raw);
  let text = typeof obj?.text === "string" ? obj.text : obj ? "" : raw;
  text = text.replace(/<[^>]*>/g, "").replace(/[`*_#>]/g, "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (text.length > maxLen) {
    const cut = text.slice(0, maxLen);
    const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    text = stop > 40 ? cut.slice(0, stop + 1) : cut.replace(/\s+\S*$/, "") + "…";
  }
  if (isRude(text)) return null;
  const emotion = typeof obj?.emotion === "string" && allowed.emotions.includes(obj.emotion) ? obj.emotion : "calm";
  const route = typeof obj?.route === "string" && allowed.routeIds.includes(obj.route) ? obj.route : null;
  return { text, emotion, routeId: route };
}
