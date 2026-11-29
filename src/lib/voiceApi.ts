// Browser side of the voice routes. Every call fails soft (returns null/false)
// so the scripted dialogue keeps working with no keys, no network or a hit cap.
// Absolute paths only: a relative URL would break from nested 404 paths.

import type { Lang } from "./i18n";

export type VoiceStatus = { stt: boolean; tts: boolean; chat: boolean };
const OFF: VoiceStatus = { stt: false, tts: false, chat: false };

let status: Promise<VoiceStatus> | null = null;
export function getVoiceStatus(): Promise<VoiceStatus> {
  status ??= fetch("/api/mochi/status", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : OFF))
    .then((j) => ({ stt: !!j.stt, tts: !!j.tts, chat: !!j.chat }))
    .catch(() => OFF);
  return status;
}

// Never let a slow network stall the conversation: every call has a deadline.
async function post<T>(path: string, init: RequestInit, timeoutMs = 10_000): Promise<T | null> {
  try {
    const r = await fetch(path, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(timeoutMs), ...init });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.ok ? (j as T) : null;
  } catch {
    return null;
  }
}

/** Mic audio -> text (Sarvam). Null on any failure. */
export async function transcribe(blob: Blob, lang: Lang = "en"): Promise<string | null> {
  const form = new FormData();
  form.append("audio", blob, "speech");
  form.append("lang", lang);
  const j = await post<{ text: string }>("/api/mochi/stt", { body: form }, 15_000);
  return j?.text?.trim() || null;
}

export type ChatReply = { text: string; emotion: string; routeId: string | null };
export type HistoryTurn = { role: "you" | "mochi"; text: string };

/** Mochi's free-talk reply (Gemini). Null means "use the scripted line". */
export async function askChat(text: string, history: HistoryTurn[], lang: Lang = "en"): Promise<ChatReply | null> {
  const j = await post<{ reply: ChatReply }>("/api/mochi/chat", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, history, lang }),
  });
  return j?.reply ?? null;
}

/** Spoken version of a reply (Sarvam Bulbul). Null means "use blips". */
export async function fetchSpeech(text: string, lang: Lang = "en", voice: "mochi" | "player" = "mochi"): Promise<{ audio: string; mime: string } | null> {
  const j = await post<{ audio: string; mime: string }>("/api/mochi/tts", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, lang, voice }),
  });
  return j ? { audio: j.audio, mime: j.mime } : null;
}
