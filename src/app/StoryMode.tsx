"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import routes from "../../content/routes.json";
import { composeCatFromSeed } from "../lib/catkit/composeCat";
import { catName, normalizePath } from "../lib/seed";
import { suggestRoute } from "../lib/matcher";
import { useVisit } from "../lib/visits";
import CafeScene from "./CafeScene";
import StampNav from "./StampNav";
import { tr, useLang } from "../lib/i18n";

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

  const lang = useLang();
  const name = catName(normalizePath(path));
  const hit = suggestRoute(path, routes, { skipHome: true });
  const shown = path.length > 40 ? `${path.slice(0, 37)}…` : path;
  const label = hit ? tr(`route.${hit.route.id}`, {}, lang) : "";
  const v = { shown, name, label };

  const panels: { title: string; text: string }[] = [0, 1, 2, 3, 4].map((n) => ({
    title: tr(`s.h${n}`, v, lang),
    text: tr(n < 4 ? `s.t${n}` : hit ? "s.t4hit" : "s.t4plain", v, lang),
  }));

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
    <section className="story" aria-label={tr("s.aria", {}, lang)}>
      {notice && <p className="pencil-note" role="status">{notice}</p>}
      <p className="story-count" aria-live="polite">
        {tr("s.count", { n: i + 1, total: panels.length }, lang)}
      </p>
      <Art n={i} seedPath={path} />
      <h2 tabIndex={-1} ref={headingRef}>
        {panels[i].title}
      </h2>
      <p>{panels[i].text}</p>
      {i === last && (
        <StampNav
          items={[
            { href: "/", id: "home", label: "route.cafe" },
            { href: "/menu", id: "menu", label: "route.menu" },
            { href: "/cats", id: "cats", label: "route.cats" },
            { href: "/visit", id: "visit", label: "route.visit" },
          ]}
        />
      )}
      <div className="actions">
        <button className="btn secondary" type="button" onClick={() => go(i - 1)} disabled={i === 0}>
          {tr("s.back", {}, lang)}
        </button>
        {i < last ? (
          <button className="btn" type="button" onClick={() => go(i + 1)}>
            {tr("s.next", {}, lang)}
          </button>
        ) : (
          <>
            {hit && (
              <Link className="btn secondary" href={hit.route.path} prefetch={false}>
                {label}
              </Link>
            )}
            <a className="btn" href="/">
              {tr("card.back", {}, lang)}
            </a>
          </>
        )}
        {onClose && (
          <button className="btn secondary" type="button" onClick={onClose}>
            {tr("s.closeStory", {}, lang)}
          </button>
        )}
      </div>
      <p className="story-home">
        <a href="/">{tr("card.back", {}, lang)}</a>
        {tr("s.homePost", {}, lang)}
      </p>
    </section>
  );
}
