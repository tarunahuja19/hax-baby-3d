"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import routes from "../../content/routes.json";
import { catName, normalizePath } from "../lib/seed";
import { suggestRoute } from "../lib/matcher";

// Tiny client island for the 404 card. The server markup is the no-JS
// fallback; after mount we personalise it with the path the visitor asked
// for. We read window.location (not usePathname) so the statically
// prerendered 404 never hydrates with a mismatching path.
export default function PathNote() {
  const [path, setPath] = useState<string | null>(null);

  useEffect(() => {
    setPath(window.location.pathname);
  }, []);

  if (!path) {
    return <p>The page you wanted isn&apos;t here anymore.</p>;
  }

  const info = normalizePath(path);
  const shown = path.length > 60 ? `${path.slice(0, 57)}…` : path;
  const hit = suggestRoute(path, routes, { skipHome: true });

  return (
    <p aria-live="polite">
      You asked for <strong>{shown}</strong>.{" "}
      {hit ? (
        <>
          Did you mean{" "}
          <Link href={hit.route.path} prefetch={false}>
            {hit.route.label}
          </Link>
          ?
        </>
      ) : (
        <>{catName(info)} was adopted! The page you wanted isn&apos;t here anymore.</>
      )}
    </p>
  );
}
