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

// Hindi and Japanese. These scripts have no word boundaries (\b does not work), so
// they are simple "contains" patterns; they run after the English ones.
const KEYWORDS_I18N: [Exclude<Intent["intent"], "route" | "unknown">, RegExp][] = [
  ["who", /(तुम|आप)\s*कौन|तुम्हारा\s*नाम|कौन\s*हो|だれ|誰|なまえ|名前/],
  ["tease", /(तुम|आप).*(सो|नींद|सुस्त)|सो\s*रही|सोती|(きみ|あなた|モチ).*(ねて|寝て|ねむ|眠)|さぼ/],
  ["what404", /404|एरर|त्रुटि|क्या\s*हुआ|ये\s*क्या|エラー|どうしたの|みつからない|見つからない/],
  ["curious", /(अक्षर|चिट्ठ).*(भाग|उड़|क्यों)|(文字|手紙).*(なんで|なぜ|にげ|とんで)/],
  ["next", /अगला|मदद|अब\s*क्या|कहाँ\s*जाऊँ|つぎ|次|ヒント|たすけ|助け|どうすれば/],
  ["lead", /चलो|साथ\s*चल|आगे\s*चल|行こう|いこう|つれて|案内/],
  ["thanks", /धन्यवाद|शुक्रिया|थैंक|ありがとう|あざす/],
  ["goodbye", /अलविदा|बाय|फिर\s*मिलेंगे|さようなら|ばいばい|またね/],
  ["home", /घर|वापस|होम|ホーム|帰|もどる|戻る|家/],
  ["hello", /नमस्ते|नमस्कार|हेलो|हाय|こんにちは|やあ|はじめまして/],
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
  for (const [intent, re] of KEYWORDS_I18N) {
    if (re.test(text)) return { intent };
  }
  const hit = suggest(text);
  if (hit) return { intent: "route", routeId: hit.id };
  return { intent: "unknown" };
}
