// Pure server-side guestbook store & validation for Mochi's corkboard (#board).
// Zero runtime imports so scripts/selftest.mjs can test it directly in Node.
//
// Only preset phrase IDs are accepted (no free-form user text), eliminating XSS
// and moderation risks while turning the corkboard into a shared guestbook.
// Limitation: like src/lib/server/guard.ts, visitor notes live in memory per
// serverless instance and reset on cold starts, backed by curated seed notes.

export const GUESTBOOK_PHRASES = ["p1", "p2", "p3", "p4", "p5", "p6"] as const;
export type GuestbookPhrase = (typeof GUESTBOOK_PHRASES)[number];

export type GuestbookNote = {
  id: string;
  p: GuestbookPhrase;
  c: number;
  x: number;
  y: number;
  r: number;
  cat: string;
  at: number;
};

export type GuestbookInput = {
  p: GuestbookPhrase;
  c: number;
  x: number;
  y: number;
  r: number;
  cat: string;
};

const MAX_SHARED_NOTES = 12;
const MAX_VISITOR_NOTES = 10;

const CURATED_NOTES: readonly GuestbookNote[] = [
  { id: "g-clover", p: "p5", c: 3, x: 28, y: 8, r: 2.5, cat: "Clover", at: 1 },
  { id: "g-pepper", p: "p3", c: 0, x: 64, y: 12, r: -2.8, cat: "Pepper", at: 2 },
  { id: "g-marmalade", p: "p4", c: 4, x: 14, y: 56, r: -1.8, cat: "Marmalade", at: 3 },
  { id: "g-earlgrey", p: "p1", c: 5, x: 70, y: 54, r: 3.4, cat: "Earl Grey", at: 4 },
];

const visitorNotes: GuestbookNote[] = [];
let seq = 0;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
const round1 = (v: number) => Math.round(v * 10) / 10;

/** Validate and clamp a guestbook submission; returns null on invalid input. */
export function parseGuestbookInput(
  raw: unknown,
  resolveCat: (path: string) => string,
): GuestbookInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.p !== "string" || !(GUESTBOOK_PHRASES as readonly string[]).includes(o.p)) {
    return null;
  }
  const cRaw = typeof o.c === "number" && Number.isFinite(o.c) ? Math.trunc(o.c) : 0;
  const c = ((cRaw % 6) + 6) % 6;
  const x = typeof o.x === "number" && Number.isFinite(o.x) ? round1(clamp(o.x, 2, 76)) : 24;
  const y = typeof o.y === "number" && Number.isFinite(o.y) ? round1(clamp(o.y, 4, 72)) : 24;
  const r = typeof o.r === "number" && Number.isFinite(o.r) ? round1(clamp(o.r, -6, 6)) : 0;

  let cat = "Traveler";
  if (typeof o.path === "string" && o.path.trim()) {
    const resolved = resolveCat(o.path.slice(0, 160)).replace(/[^\p{L}\p{N} .-]/gu, "").trim().slice(0, 24);
    if (resolved) cat = resolved;
  }

  return { p: o.p as GuestbookPhrase, c, x, y, r, cat };
}

/** Current corkboard notes: recent visitor notes plus curated seeds up to MAX_SHARED_NOTES. */
export function listGuestbookNotes(): GuestbookNote[] {
  const keepCurated = Math.max(0, MAX_SHARED_NOTES - visitorNotes.length);
  return [...CURATED_NOTES.slice(0, keepCurated), ...visitorNotes].map((n) => ({ ...n }));
}

/** Append a validated visitor note to the bounded ring buffer. */
export function addGuestbookNote(input: GuestbookInput, now = Date.now()): {
  note: GuestbookNote;
  notes: GuestbookNote[];
} {
  const note: GuestbookNote = {
    id: `g-${now.toString(36)}-${(++seq).toString(36)}`,
    p: input.p,
    c: input.c,
    x: input.x,
    y: input.y,
    r: input.r,
    cat: input.cat,
    at: now,
  };
  visitorNotes.push(note);
  while (visitorNotes.length > MAX_VISITOR_NOTES) visitorNotes.shift();
  return { note: { ...note }, notes: listGuestbookNotes() };
}

/** Test helper. */
export function resetGuestbook() {
  visitorNotes.length = 0;
  seq = 0;
}
