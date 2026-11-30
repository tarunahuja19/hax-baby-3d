import { catName, normalizePath } from "../../../lib/seed";
import { allow, globalAllow } from "../../../lib/server/guard";
import {
  addGuestbookNote,
  listGuestbookNotes,
  parseGuestbookInput,
} from "../../../lib/server/guestbook";
import { visitorKey } from "../../../lib/server/mochiApi";

// Shared "Guestbook of the lost" corkboard API: curated traveler notes + preset-phrase
// submissions (zero free-form text so no XSS or moderation risk exists).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  return Response.json({ ok: true, notes: listGuestbookNotes() }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }

  const parsed = parseGuestbookInput(body, (p) => catName(normalizePath(p)));
  if (!parsed) {
    return Response.json({ ok: false, reason: "bad_input" }, { status: 400, headers: NO_STORE });
  }

  const visitor = visitorKey(req);
  if (!allow(`${visitor}:guestbook`, 4, 20) || !globalAllow("guestbook", 400)) {
    return Response.json({ ok: false, reason: "limit" }, { headers: NO_STORE });
  }

  const { note, notes } = addGuestbookNote(parsed);
  return Response.json({ ok: true, note, notes }, { headers: NO_STORE });
}
