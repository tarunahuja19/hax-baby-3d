import { admit, chat, visitorKey } from "../../../../lib/server/mochiApi";
import type { ChatTurn } from "../../../../lib/server/mochiApi";

// Mochi's optional free-talk brain (Gemini). The scripted dialogue is the real
// product: any failure here returns { ok:false } and the page falls back to it.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const visitor = visitorKey(req);
  let body: { text?: unknown; history?: unknown; lang?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }
  if (typeof body.text !== "string" || !body.text.trim() || body.text.length > 300) {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }
  const history: ChatTurn[] = Array.isArray(body.history)
    ? body.history
        .filter(
          (t): t is ChatTurn =>
            !!t && (t.role === "you" || t.role === "mochi") && typeof t.text === "string",
        )
        .slice(-6)
    : [];

  if (!admit("chat", visitor)) return Response.json({ ok: false, reason: "limit" }, { headers: NO_STORE });
  const lang = body.lang === "hi" || body.lang === "ja" ? body.lang : "en"; // anything else is English
  const out = await chat(body.text, history, lang);
  return Response.json(out, { headers: NO_STORE });
}
