import { admit, transcribe, visitorKey } from "../../../../lib/server/mochiApi";

// Speech to text for the mic button. The audio is forwarded to Sarvam and
// dropped: nothing is stored or logged here.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2_000_000; // ~30 s of opus is far below this
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const visitor = visitorKey(req);
  if (!admit("stt", visitor)) return Response.json({ ok: false, reason: "limit" }, { headers: NO_STORE });

  let file: FormDataEntryValue | null = null;
  let lang: "en" | "hi" | "ja" = "en";
  try {
    const form = await req.formData();
    file = form.get("audio");
    const l = form.get("lang");
    if (l === "hi" || l === "ja") lang = l;
  } catch {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }
  if (!(file instanceof Blob) || file.size === 0 || file.size > MAX_BYTES || !/^(audio|video)\//.test(file.type)) {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }
  const ext = /mp4|aac|m4a/.test(file.type) ? "m4a" : /ogg/.test(file.type) ? "ogg" : /wav/.test(file.type) ? "wav" : "webm";
  const out = await transcribe(file, `speech.${ext}`, lang);
  return Response.json(out, { headers: NO_STORE });
}
