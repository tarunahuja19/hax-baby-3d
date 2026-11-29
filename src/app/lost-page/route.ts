import { readFile } from "node:fs/promises";
import path from "node:path";

// The error page. next.config.ts rewrites every address that matches no page, API route or file to
// this handler, which answers with the café-counter "lost letter" page and a REAL HTTP 404 (the
// address in the browser stays the one the visitor typed, so the page can read it).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const html = await readFile(path.join(process.cwd(), "public", "lost.html"), "utf8");
  return new Response(html, {
    status: 404,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
