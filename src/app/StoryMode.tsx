"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import routes from "../../content/routes.json";
import { catName, normalizePath } from "../lib/seed";
import { suggestRoute } from "../lib/matcher";

// Story mode: the same five beats as the 3D world, as illustrated panels.
// It is the fallback for reduced motion, Save-Data, no WebGL, lost WebGL
// context and any 3D error. The inline SVGs are PLACEHOLDERS in the café
// style (flat, 2.5px ink outline, palette only); the artifact agent's final
// art replaces them (keep the same props / ids).

const INK = "#592a35";
const PAPER = "#fff1cb";
const APRICOT = "#f8c9ba";
const WAX = "#b87579";
const CREAM = "#fbe7b8";

function Art({ n }: { n: number }) {
  const s = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 200 120" role="presentation" aria-hidden="true" className="panel-art">
      <rect x="0" y="0" width="200" height="120" fill={PAPER} />
      {n === 0 && (
        <g>
          <rect x="10" y="78" width="180" height="34" rx="6" fill={APRICOT} {...s} />
          <rect x="62" y="62" width="76" height="36" rx="4" fill={PAPER} {...s} />
          <ellipse cx="100" cy="66" rx="30" ry="16" fill={CREAM} {...s} />
          <circle cx="82" cy="58" r="11" fill={CREAM} {...s} />
          <path d="M74 50 l3-9 6 6 M90 49 l3-8 5 7" fill="none" {...s} />
          <path d="M77 60 q3 2 6 0 M88 60 q3 2 6 0" fill="none" {...s} />
          <path d="M92 28 q4-7 8 0 q4 7 8 0" fill="none" stroke={WAX} strokeWidth={2.5} />
        </g>
      )}
      {n === 1 && (
        <g>
          <ellipse cx="100" cy="92" rx="84" ry="16" fill={APRICOT} {...s} />
          <ellipse cx="100" cy="84" rx="84" ry="16" fill={CREAM} {...s} />
          <rect x="40" y="52" width="28" height="26" fill={APRICOT} {...s} />
          <path d="M36 52 l18-16 18 16z" fill={WAX} {...s} />
          <rect x="128" y="56" width="26" height="22" fill={APRICOT} {...s} />
          <path d="M124 56 l17-14 17 14z" fill={WAX} {...s} />
          <path d="M98 78 v-26" {...s} />
          <rect x="88" y="42" width="24" height="12" rx="2" fill={PAPER} {...s} />
        </g>
      )}
      {n === 2 &&
        ["H", "O", "M", "E"].map((l, i) => (
          <g key={l} transform={`translate(${14 + i * 46} ${i % 2 ? 40 : 28})`}>
            <rect width="36" height="48" rx="4" fill={APRICOT} {...s} />
            <path d="M0 4 l18 20 18-20" fill="none" {...s} />
            <text x="18" y="44" textAnchor="middle" fontSize="18" fontWeight="800" fill={INK}>
              {l}
            </text>
          </g>
        ))}
      {n === 3 && (
        <g>
          <ellipse cx="100" cy="106" rx="84" ry="10" fill={CREAM} {...s} />
          <rect x="62" y="52" width="76" height="54" fill={APRICOT} {...s} />
          <path d="M56 52 l44-34 44 34z" fill={WAX} {...s} />
          <rect x="84" y="62" width="32" height="26" rx="3" fill={PAPER} {...s} />
          <circle cx="100" cy="72" r="9" fill={CREAM} {...s} />
          <path d="M94 66 l2-6 4 4 M104 64 l3-5 3 6" fill="none" {...s} />
          <circle cx="97" cy="72" r="1.2" fill={INK} />
          <circle cx="103" cy="72" r="1.2" fill={INK} />
          <path d="M112 74 l6-8" fill="none" {...s} />
        </g>
      )}
      {n === 4 && (
        <g>
          <rect x="70" y="14" width="60" height="96" rx="30" fill={APRICOT} {...s} />
          <circle cx="100" cy="64" r="11" fill={WAX} {...s} />
          <path d="M95 64 l4 4 7-8" fill="none" stroke={PAPER} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M20 110 h160" {...s} />
        </g>
      )}
    </svg>
  );
}

export default function StoryMode({
  onClose,
  notice,
}: {
  onClose?: () => void;
  notice?: string;
}) {
  const [i, setI] = useState(0);
  const [path, setPath] = useState("/");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setPath(window.location.pathname);
  }, []);

  const name = catName(normalizePath(path));
  const hit = suggestRoute(path, routes, { skipHome: true });
  const shown = path.length > 40 ? `${path.slice(0, 37)}…` : path;

  const panels: { title: string; text: string }[] = [
    {
      title: "At the café counter",
      text: `Postmaster Mochi dozed off on a letter. Its postmark says "Addressee moved". The page you wanted (${shown}) has moved out, like a cat who found a forever home.`,
    },
    {
      title: "Out the back door",
      text: `Behind the café is a tiny paper neighbourhood built from your address. Each part of it is a street, and ${shown} ends at an empty lot.`,
    },
    {
      title: "Four runaway letters",
      text: "H is a typo: check the spelling. O is a page that moved with no forwarding note. M is a broken link: not your fault. E is a page taken down on purpose. Together: H-O-M-E.",
    },
    {
      title: `${name}'s new home`,
      text: `The empty lot pops up into a cosy house. ${name} waves from the window: "There. Now you know where I live."`,
    },
    {
      title: "Back to the café",
      text: hit
        ? `Mochi thinks you meant ${hit.route.label}. Or head home for a warm drink.`
        : "Mochi stamps your ticket home. Pick a page, or head home for a warm drink.",
    },
  ];

  const last = panels.length - 1;
  const go = (n: number) => setI(Math.min(last, Math.max(0, n)));

  useEffect(() => {
    headingRef.current?.focus();
  }, [i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === "Escape" && onClose) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, onClose]);

  return (
    <section className="story" aria-label="Story mode">
      {notice && <p className="pencil-note" role="status">{notice}</p>}
      <p className="story-count" aria-live="polite">
        Story {i + 1} of {panels.length}
      </p>
      <Art n={i} />
      <h2 tabIndex={-1} ref={headingRef}>
        {panels[i].title}
      </h2>
      <p>{panels[i].text}</p>
      <div className="actions">
        <button className="btn secondary" type="button" onClick={() => go(i - 1)} disabled={i === 0}>
          Back
        </button>
        {i < last ? (
          <button className="btn" type="button" onClick={() => go(i + 1)}>
            Next
          </button>
        ) : (
          <>
            {hit && (
              <Link className="btn secondary" href={hit.route.path}>
                {hit.route.label}
              </Link>
            )}
            <a className="btn" href="/">
              Back to the café
            </a>
          </>
        )}
        {onClose && (
          <button className="btn secondary" type="button" onClick={onClose}>
            Close story
          </button>
        )}
      </div>
      <p className="story-home">
        <a href="/">Back to the café</a> is always here if you want to leave.
      </p>
    </section>
  );
}
