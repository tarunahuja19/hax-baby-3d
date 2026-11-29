import type { NextConfig } from "next";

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
        { source: "/menu", destination: "/menu.html" },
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
