// Turns what the visitor typed (or later, said) into one of Mochi's scripted
// intents. Pure keyword matching, no AI, works offline. The route fuzzy-match
// is injected so this file stays dependency-free.

export type Intent =
  | { intent: "what404" | "home" | "next" | "who" | "tease" | "thanks" | "hello" | "goodbye" | "lead" | "curious" | "unknown" }
  | { intent: "route"; routeId: string };

const KEYWORDS: [Exclude<Intent["intent"], "route" | "unknown">, RegExp][] = [
  ["who", /\b(who are you|your name|who'?re you|who is this)\b/],
  // only when the visitor is talking TO Mochi ("were you asleep?"), not about cats in general
  ["tease", /\b(you|mochi|u)\b.*(sleep|asleep|napping|\bnap\b|lazy|snooz)|(sleep|asleep|lazy)\s+on the job/],
  ["what404", /\b(404|error|not found|what happened|what is this|what'?s wrong|why .*(page|here)|broken)\b/],
  ["curious", /\b(why|how come)\b.*\b(letters?|run|ran|off|blew|hid)/],
  ["next", /\b(next|hint|help|stuck|letters?|where do i go|what now)\b/],
  ["lead", /\b(lead|follow|show me|let'?s go|take the lead)\b/],
  ["thanks", /\b(thanks|thank you|thx|cheers)\b/],
  ["goodbye", /\b(bye|goodbye|see you|cya)\b/],
  ["home", /\b(home|leave|exit|take me|go back|back to)\b/],
  ["hello", /^(hi|hello|hey|yo|hola|namaste)\b/],
];

export function detectIntent(
  rawText: string,
  suggest: (text: string) => { id: string } | null,
): Intent {
  const text = rawText.toLowerCase().trim().slice(0, 120);
  if (!text) return { intent: "unknown" };
  for (const [intent, re] of KEYWORDS) {
    if (re.test(text)) return { intent };
  }
  const hit = suggest(text);
  if (hit) return { intent: "route", routeId: hit.id };
  return { intent: "unknown" };
}
