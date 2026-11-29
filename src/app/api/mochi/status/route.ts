import { features } from "../../../../lib/server/mochiApi";

// Which voice features are switched on (keys present). Never returns a key.
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(features(), { headers: { "Cache-Control": "no-store" } });
}
