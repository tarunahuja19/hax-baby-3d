import type { Metadata } from "next";
import WalkApp from "../WalkApp";

export const metadata: Metadata = {
  title: "The neighbourhood behind the café · Kettle & Kitten",
  robots: { index: false },
};

// The walking game. `p` is the missing address it was opened from (it seeds the neighbourhood).
export default async function WalkPage({ searchParams }: { searchParams: Promise<{ p?: string | string[] }> }) {
  const { p } = await searchParams;
  const raw = Array.isArray(p) ? p[0] : p;
  const path = raw && raw.startsWith("/") ? raw.slice(0, 300) : "/lost";
  return <WalkApp path={path} />;
}
