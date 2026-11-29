"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import routes from "../../content/routes.json";
import { tr, useLang } from "../lib/i18n";
import { catName, normalizePath } from "../lib/seed";
import { suggestRoute } from "../lib/matcher";

// Tiny client island for the 404 card. The server markup is the no-JS
// fallback; after mount we personalise it with the path the visitor asked
// for. We read window.location (not usePathname) so the statically
// prerendered 404 never hydrates with a mismatching path.
export default function PathNote() {
  const lang = useLang();
  const [path, setPath] = useState<string | null>(null);

  useEffect(() => {
    setPath(window.location.pathname);
  }, []);

  if (!path) {
    return <p>{tr("path.fallback", {}, lang)}</p>;
  }

  const info = normalizePath(path);
  const shown = path.length > 60 ? `${path.slice(0, 57)}…` : path;
  const hit = suggestRoute(path, routes, { skipHome: true });
  const pre = tr("path.dymPre", {}, lang);
  const post = tr("path.dymPost", {}, lang);

  return (
    <p aria-live="polite">
      {tr("path.pre", {}, lang)} <strong>{shown}</strong>
      {tr("path.post", {}, lang)}{" "}
      {hit ? (
        <>
          {pre}
          {pre && lang !== "ja" ? " " : ""}
          <Link href={hit.route.path} prefetch={false}>
            {tr(`route.${hit.route.id}`, {}, lang)}
          </Link>
          {/* a word after the link needs a space (Hindi); punctuation must not get one (English "?", Japanese "かな？") */}
          {/^[\p{L}\p{N}]/u.test(post) ? " " : ""}
          {post}
        </>
      ) : (
        <>{tr("path.adopted", { name: catName(info) }, lang)}</>
      )}
    </p>
  );
}
