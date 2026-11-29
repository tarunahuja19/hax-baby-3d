import { admit, speak, visitorKey } from "../../../../lib/server/mochiApi";

// Text to speech (Sarvam Bulbul) for Mochi's free-talk replies and, in a different
// voice, for what the visitor types. Scripted lines use pre-recorded clips or blips.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const visitor = visitorKey(req);
  let body: { text?: unknown; lang?: unknown; voice?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }
  if (typeof body.text !== "string" || !body.text.trim() || body.text.length > 200) {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }
  if (!admit("tts", visitor)) return Response.json({ ok: false, reason: "limit" }, { headers: NO_STORE });
  const out = await speak(body.text, body.lang === "hi" || body.lang === "ja" ? body.lang : "en", body.voice === "player" ? "player" : "mochi");
  return Response.json(out, { headers: NO_STORE });
}
