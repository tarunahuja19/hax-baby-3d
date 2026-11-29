"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import routes from "../../content/routes.json";
import { composeCatFromSeed } from "../lib/catkit/composeCat";
import { catName, normalizePath } from "../lib/seed";
import { suggestRoute } from "../lib/matcher";
import { useVisit } from "../lib/visits";
import CafeScene from "./CafeScene";
import StampLink from "./StampLink";

// Story mode: the same five beats as the 3D world, as illustrated panels.
// It is the fallback for reduced motion, Save-Data, no WebGL, lost WebGL
// context and any 3D error. All art is Jemin's pencil-style set (public/assets);
// it is decorative (alt=""), and every word is real HTML.

const A = "/assets";

function Img({ src, className, style }: { src: string; className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${A}/${src}`} alt="" className={className} style={style} draggable={false} />;
}

/** A row of world cutouts standing on one baseline: heights are in world units (see world/index.md). */
const STREET: { src: string; w: number; h: number }[] = [
  { src: "world/tree-pine.svg", w: 1.85, h: 3.2 },
  { src: "world/house-a.svg", w: 2, h: 4 },
  { src: "world/house-b.svg", w: 3.2, h: 2.5 },
  { src: "world/tree-blossom.svg", w: 2.25, h: 3 },
  { src: "world/empty-lot.svg", w: 5.33, h: 3 },
];
const STREET_W = STREET.reduce((s, c) => s + c.w, 0);

function Art({ n, seedPath }: { n: number; seedPath: string }) {
  // the cat for this URL (same URL, same cat); built from enums only, so the markup is safe
  const catSvg = useMemo(() => composeCatFromSeed(seedPath), [seedPath]);
  const { tod } = useVisit();

  if (n === 0) return <CafeScene tod={tod} interactive={false} />;

  if (n === 1) {
    return (
      <div className="panel-frame street" style={{ aspectRatio: `${STREET_W} / 4` }}>
        {STREET.map((c) => (
          <Img key={c.src} src={c.src} style={{ height: `${(c.h / 4) * 100}%` }} />
        ))}
      </div>
    );
  }

  if (n === 2) {
    return (
      <div className="panel-frame letters">
        {["h", "o", "m", "e"].map((l, i) => (
          <Img key={l} src={`quests/letter-${l}.svg`} style={{ transform: `rotate(${[-6, 4, -3, 6][i]}deg)` }} />
        ))}
      </div>
    );
  }

  if (n === 3) {
    // postcard from the adopted cat: the generated cat sits in the postcard's slot
    // (slot x150 y52 w150 h150 of a 360 x 240 card; see finale/index.md)
    return (
      <div className="panel-frame postcard">
        <Img src="finale/postcard-front.svg" />
        <div
          className="postcard-cat"
          style={{ left: `${(150 / 360) * 100}%`, top: `${(52 / 240) * 100}%`, width: `${(150 / 360) * 100}%` }}
          dangerouslySetInnerHTML={{ __html: catSvg }}
        />
      </div>
    );
  }

  return (
    <div className="panel-frame door">
      <Img src="finale/wax-seal-door.svg" />
    </div>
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
      text: `The empty lot pops up into a cosy house. ${name} sends a postcard: "There. Now you know where I live."`,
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
      <Art n={i} seedPath={path} />
      <h2 tabIndex={-1} ref={headingRef}>
        {panels[i].title}
      </h2>
      <p>{panels[i].text}</p>
      {i === last && (
        <nav className="stamps" aria-label="Pages on this site">
          <StampLink href="/" id="home" label="The Café" />
          <StampLink href="/menu" id="menu" label="The Menu" />
          <StampLink href="/cats" id="cats" label="Our Cats" />
          <StampLink href="/visit" id="visit" label="Visit Us" />
        </nav>
      )}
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
              <Link className="btn secondary" href={hit.route.path} prefetch={false}>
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
