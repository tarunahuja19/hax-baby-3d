import { admit, speak, visitorKey } from "../../../../lib/server/mochiApi";

// Text to speech for Mochi's free-talk replies (Sarvam Bulbul). Scripted lines
// use blips or pre-recorded clips, so this is only called for AI replies.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const visitor = visitorKey(req);
  let body: { text?: unknown; lang?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }
  if (typeof body.text !== "string" || !body.text.trim() || body.text.length > 200) {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }
  if (!admit("tts", visitor)) return Response.json({ ok: false, reason: "limit" }, { headers: NO_STORE });
  const out = await speak(body.text, body.lang === "hi" || body.lang === "ja" ? body.lang : "en");
  return Response.json(out, { headers: NO_STORE });
}
