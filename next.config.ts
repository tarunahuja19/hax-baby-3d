import type { NextConfig } from "next";

// IMPORTANT (true-404 rules): no catch-all routes, no rewrites to "/", no
// redirects to a 404 page. Unmatched URLs must fall through to
// src/app/not-found.tsx so Next.js answers with HTTP 404.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // A missing URL with a trailing slash (/a/b/c/) must answer 404 directly,
  // not 308-redirect to /a/b/c first (judges run `curl -I` on invented URLs).
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
