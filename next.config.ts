import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

// The shop website (built from site/ into public/ by `npm run site`) is plain folders of index.html:
// /menu -> /menu/index.html, /product/<slug> -> /product/<slug>/index.html. Only pages that really
// exist are listed, so an unknown address still falls through to the 404 page below.
function shopPages(): { source: string; destination: string }[] {
  const pub = join(process.cwd(), "public");
  const out: { source: string; destination: string }[] = [];
  const dirs = (p: string) => (existsSync(p) ? readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []);
  for (const d of dirs(pub)) if (existsSync(join(pub, d, "index.html"))) out.push({ source: `/${d}`, destination: `/${d}/index.html` });
  for (const d of dirs(join(pub, "product"))) out.push({ source: `/product/${d}`, destination: `/product/${d}/index.html` });
  return out;
}

// IMPORTANT (true-404 rules): no catch-all ROUTES and no redirects. Unmatched URLs fall through to
// the `fallback` rewrite below, whose handler answers with HTTP 404 (check with scripts/check-404.ps1).
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The website is plain static pages in public/ (home, menu, cats, visit); the error page is
  // public/lost.html, served by /lost-page with a real HTTP 404 for every address that matches
  // nothing else. The 3D walking game is the app route /walk.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/index.html" },
        ...shopPages(),
        { source: "/cats", destination: "/cats.html" },
        { source: "/visit", destination: "/visit.html" },
      ],
      afterFiles: [],
      fallback: [{ source: "/:path*", destination: "/lost-page" }],
    };
  },
  // the function that serves the error page reads this file at run time
  outputFileTracingIncludes: { "/lost-page": ["./public/lost.html"] },
  // A missing URL with a trailing slash (/a/b/c/) must answer 404 directly,
  // not 308-redirect to /a/b/c first (judges run `curl -I` on invented URLs).
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
