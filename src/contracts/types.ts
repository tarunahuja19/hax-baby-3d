// Shared contracts between Track A (platform/voice) and Track B (world/art).
// FROZEN after M0: change only through a small PR that both tracks review.

export type Lang = "en" | "hi" | "ja";

export type Emotion =
  | "calm"
  | "happy"
  | "curious"
  | "embarrassed"
  | "sleepy"
  | "proud";

export type Letter = "H" | "O" | "M" | "E";

export type RouteInfo = {
  id: string;
  path: string;
  label: string;
  keywords: string[];
};

/** Output of path normalisation; the single source of randomness for the world. */
export type SeedInfo = {
  /** Cleaned, lowercased path segments (max ~6, each shortened). */
  segments: string[];
  /** 32-bit hash of the full cleaned path (world seed). */
  seed: number;
};

/** One cat per URL. Built from the seed, never from Math.random. */
export type CatSpec = {
  name: string;
  body: 0 | 1 | 2;
  pattern: "solid" | "tabby" | "tuxedo" | "calico" | "spots";
  ears: 0 | 1 | 2;
  tail: 0 | 1 | 2;
  fur: string; // hex colour
  accessory: "bow" | "scarf" | "bell" | "hat" | "none";
};

/** Events the 3D world emits; the rules engine (Track A) turns them into lines. */
export type GameEvent =
  | { type: "arrive" }
  | { type: "askLooking" } // Mochi asks "what were you trying to find?"
  | { type: "idle"; seconds: number }
  | { type: "nearLandmark"; id: string }
  | { type: "letterFound"; letter: Letter; lettersFound: number }
  | { type: "allLetters" }
  | { type: "finale" } // the empty lot has popped up into the adopted cat's house
  | { type: "doorOpen" }
  | { type: "lampLit"; lit: number; total: number; allLit: boolean } // night visit: the visitor lights a lamp for Mochi
  | { type: "stuck"; tier: 1 | 2 | 3 }
  | { type: "pet" }
  | { type: "playerAsk"; intent: string; routeId?: string }
  | { type: "playerSilent" };

/** One line of dialogue (text comes from content/strings/<lang>.json by id). */
export type Line = {
  id: string;
  speaker: "mochi" | "player";
  emotion?: Emotion;
  /** Optional action the world performs, e.g. a paw-print trail to the next letter. */
  action?: { type: "trailTo"; target: string } | { type: "suggestRoute"; routeId: string };
};

/** Rule schema for content/rules.json. */
export type Rule = {
  id: string;
  concept: GameEvent["type"];
  criteria: Record<string, string | number | boolean>;
  lines: string[];
  /** Extra line ids spoken in order right after the chosen line (a short sequence). */
  follow?: string[];
  priority: 0 | 1 | 2 | 3 | 4;
  cooldown?: number;
  remember?: Record<string, string | number | boolean>;
  emotion?: Emotion;
  action?: Line["action"];
};
