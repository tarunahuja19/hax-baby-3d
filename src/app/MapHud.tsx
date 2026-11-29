"use client";

import { useEffect, useRef, useState } from "react";
import { findPath, getColliders } from "../lib/colliders";
import { ISLAND_R, bake, drawMap, toWorld } from "../lib/mapdraw";
import type { MapData, View } from "../lib/mapdraw";
import { mapInfo } from "../lib/mapinfo";
import { SPOTS, getQuest, player, walkTarget } from "../lib/quest";
import type { QuestState } from "../lib/quest";
import { tr, useLang } from "../lib/i18n";
import { getSide, live } from "../lib/side";
import type { SideState } from "../lib/side";
import type { TimeOfDay } from "../lib/visits";

// The map. A round mini-map sits top left and turns with you (or keeps north up); click it, tap it or press M
// for the big map of the whole island. Both show you, the four letters, the parcel and its pads, the lamps and
// a dotted route around the houses to whatever comes next (the next letter, the delivery pad, or the door
// home). On the big map you can click anywhere to be walked there.
// Everything is drawn on a canvas in one frame loop; React only handles the buttons.

const RADII = [7.5, 11, 16]; // metres shown around you on the mini-map: close, normal, wide
const key = (k: string) => `kk-map-${k}`;
const read = (k: string): string | null => {
  try {
    return localStorage.getItem(key(k));
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(key(k), v);
  } catch {
    /* private mode */
  }
};

type Obj = { x: number; z: number; kind: "letter" | "pad" | "home"; label: string; place: string };

export default function MapHud({ tod }: { tod: TimeOfDay }) {
  const lang = useLang();
  const T = (k: string, v: Record<string, string | number> = {}) => tr(k, v, lang);
  const [full, setFull] = useState(false);
  const [north, setNorth] = useState(false);
  const [zoom, setZoom] = useState(1);
  const mini = useRef<HTMLCanvasElement>(null);
  const big = useRef<HTMLCanvasElement>(null);
  const nextMini = useRef<HTMLParagraphElement>(null);
  const nextBig = useRef<HTMLParagraphElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const bigView = useRef<View | null>(null);
  // the loop reads these without re-subscribing
  const ui = useRef({ full, north, zoom, lang });
  ui.current = { full, north, zoom, lang };

  // remembered choices (default: north-up for visitors who asked for calm)
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = read("north");
    setNorth(n === null ? calm : n === "1");
    const z = Number(read("zoom"));
    if (z >= 0 && z <= 2 && read("zoom") !== null) setZoom(z);
  }, []);

  // M opens and closes the big map; Esc closes it first (before it would close the walk)
  useEffect(() => {
    document.documentElement.dataset.kkMap = full ? "1" : "";
    return () => {
      document.documentElement.dataset.kkMap = "";
    };
  }, [full]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.documentElement.dataset.kkHelp === "1") return;
      if (e.code === "KeyM") {
        e.preventDefault();
        setFull((f) => !f);
      } else if (e.key === "Escape" && ui.current.full) {
        e.preventDefault();
        setFull(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (full) closeBtn.current?.focus();
  }, [full]);

  // the frame loop
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const st = {
      bake: null as HTMLCanvasElement | null,
      key: "",
      houses: [] as { name: string; x: number; z: number }[],
      route: null as { x: number; z: number }[] | null,
      rFrom: { x: 1e9, z: 1e9 },
      rTo: null as { x: number; z: number } | null,
      rAt: 0,
      lblAt: 0,
    };
    let raf = 0;
    let last = 0;

    const objective = (q: QuestState, s: SideState): Obj | null => {
      const L = ui.current.lang;
      if (s.parcel.status === "run" && s.pads[s.parcel.leg]) {
        const p = s.pads[s.parcel.leg];
        return { x: p.x, z: p.z, kind: "pad", label: "map.nextPad", place: String(s.parcel.leg + 1) };
      }
      if (q.stage === "quest") {
        let best: (typeof SPOTS)[number] | null = null;
        let bd = Infinity;
        for (const sp of SPOTS) {
          if (q.found.includes(sp.letter)) continue;
          const d = Math.hypot(sp.x - player.x, sp.z - player.z);
          if (d < bd) {
            bd = d;
            best = sp;
          }
        }
        if (best) return { x: best.x, z: best.z, kind: "letter", label: "map.nextLetter", place: `${best.letter}|${tr(`spot.${best.id}`, {}, L)}` };
      }
      if (q.stage === "door" || q.stage === "open") return { x: 0.8, z: q.lotZ + 1.6, kind: "home", label: "map.nextHome", place: "" };
      return null;
    };

    const fit = (c: HTMLCanvasElement | null) => {
      if (!c) return null;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return null;
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
        c.width = Math.round(w * d);
        c.height = Math.round(h * d);
      }
      const ctx = c.getContext("2d");
      if (!ctx) return null;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      return { ctx, w, h };
    };

    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const u = ui.current;
      if (ms - last < (u.full ? 30 : 48)) return; // ~30 fps on the big map, ~20 on the small one
      last = ms;
      const L = u.lang;
      const q = getQuest();
      const s = getSide();
      const t = ms / 1000;

      // the picture of the island (redrawn when the walls, the lot or the light change)
      const cols = getColliders();
      const k = `${cols.length}|${q.lotZ}|${tod}`;
      if (k !== st.key && cols.length) {
        st.bake = bake(cols, q.lotZ, tod);
        st.key = k;
        st.houses = mapInfo.houses.map((h) => {
          let best: { x: number; z: number } | null = null;
          let bd = Infinity;
          for (const c of cols) {
            if (c.kind !== "box" || Math.sign(c.x) !== h.side || Math.abs(c.x) < 3) continue;
            const d = Math.abs(c.z - h.z);
            if (d < bd) {
              bd = d;
              best = c;
            }
          }
          return { name: h.name, x: best ? best.x : h.side * 5, z: best ? best.z : h.z };
        });
      }

      // what comes next, and the way there
      const obj = objective(q, s);
      if (!obj) {
        st.route = null;
        st.rTo = null;
      } else {
        const near = Math.hypot(obj.x - player.x, obj.z - player.z) < 1.6;
        const changed = !st.rTo || st.rTo.x !== obj.x || st.rTo.z !== obj.z;
        const moved = Math.hypot(player.x - st.rFrom.x, player.z - st.rFrom.z) > 1.4 && ms - st.rAt > 350;
        if (near) st.route = null;
        else if (changed || moved) {
          st.route = findPath(player.x, player.z, obj.x, obj.z).points;
          st.rFrom = { x: player.x, z: player.z };
          st.rTo = { x: obj.x, z: obj.z };
          st.rAt = ms;
        }
      }
      const dist = obj ? Math.round(Math.hypot(obj.x - player.x, obj.z - player.z)) : 0;
      if (ms - st.lblAt > 250) {
        st.lblAt = ms;
        let text = tr("map.nextNone", {}, L);
        if (obj) {
          const [letter, place] = obj.place.split("|");
          text = tr(obj.label, { letter: letter ?? "", place: place ?? letter ?? "", n: obj.place, m: dist }, L);
        }
        for (const el of [nextMini.current, nextBig.current]) if (el && el.textContent !== text) el.textContent = text;
      }

      const words = { cafe: tr("map.cafe", {}, L), start: tr("map.start", {}, L), lot: tr("map.lot", {}, L), home: tr("map.home", {}, L) };
      const data: MapData = {
        tod,
        player: { x: player.x, z: player.z, yaw: player.yaw },
        stage: q.stage,
        lotZ: q.lotZ,
        letters: SPOTS.map((sp) => ({ letter: sp.letter, x: sp.x, z: sp.z, found: q.found.includes(sp.letter), name: tr(`spot.${sp.id}`, {}, L) })),
        lamps: q.lampPos.map((p, i) => ({ x: p.x, z: p.z, lit: !!q.lamps[i] })),
        critters: live.critters,
        kittensFound: s.kittens.filter((c) => c.found),
        parcel: s.ready ? { status: s.parcel.status, leg: s.parcel.leg } : null,
        crate: s.crate,
        pads: s.pads,
        route: st.route,
        objective: obj ? { x: obj.x, z: obj.z, kind: obj.kind } : null,
        houses: st.houses,
        t,
        reduced: calm,
        full: false,
        font: getComputedStyle(document.body).fontFamily,
        words,
      };

      // the small round map
      const m = fit(mini.current);
      if (m) {
        const r = RADII[u.zoom];
        const v: View = { cx: player.x, cz: player.z, scale: m.w / 2 / r, rot: u.north ? 0 : player.yaw, W: m.w, H: m.h };
        drawMap(m.ctx, st.bake, v, data, true);
      }
      // the big map
      if (u.full) {
        const b = fit(big.current);
        if (b) {
          const v: View = { cx: 0, cz: 0, scale: (b.w / 2 - 16) / (ISLAND_R + 1), rot: 0, W: b.w, H: b.h };
          bigView.current = v;
          drawMap(b.ctx, st.bake, v, { ...data, full: true }, false);
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tod]);

  const walkThere = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = big.current;
    const v = bigView.current;
    if (!c || !v) return;
    const r = c.getBoundingClientRect();
    const w = toWorld(v, ((e.clientX - r.left) / r.width) * v.W, ((e.clientY - r.top) / r.height) * v.H);
    const d = Math.hypot(w.x, w.z);
    const lim = ISLAND_R - 0.8;
    walkTarget.current = { x: d > lim ? (w.x / d) * lim : w.x, z: d > lim ? (w.z / d) * lim : w.z, r: 1.0 };
    setFull(false);
  };

  const toggleNorth = () => {
    setNorth((n) => {
      write("north", n ? "0" : "1");
      return !n;
    });
  };
  const cycleZoom = () => {
    setZoom((z) => {
      const n = (z + 1) % RADII.length;
      write("zoom", String(n));
      return n;
    });
  };

  return (
    <>
      <div className="minimap">
        <button type="button" className="minimap-frame" onClick={() => setFull(true)} aria-label={T("map.open")}>
          <canvas ref={mini} aria-hidden="true" />
        </button>
        <div className="minimap-tools">
          <button type="button" onClick={toggleNorth} aria-pressed={!north} aria-label={T(north ? "map.rotOff" : "map.rotOn")} title={T(north ? "map.rotOff" : "map.rotOn")}>
            {north ? "N↑" : "⟳"}
          </button>
          <button type="button" onClick={cycleZoom} aria-label={T("map.zoom")} title={T("map.zoom")}>
            {zoom === 0 ? "＋" : zoom === 2 ? "－" : "◎"}
          </button>
          <button type="button" onClick={() => setFull(true)} aria-label={T("map.open")} title={T("map.open")}>
            M
          </button>
        </div>
        <p className="minimap-next" ref={nextMini} aria-hidden="true" />
      </div>

      {full && (
        <div className="map-full" onClick={(e) => e.target === e.currentTarget && setFull(false)}>
          <div className="map-card" role="dialog" aria-modal="true" aria-label={T("map.title")}>
            <div className="map-top">
              <h2>{T("map.title")}</h2>
              <p className="map-next" ref={nextBig} />
              <button type="button" className="btn secondary" ref={closeBtn} onClick={() => setFull(false)}>
                {T("map.close")} <kbd>M</kbd>
              </button>
            </div>
            <canvas ref={big} className="map-canvas" onClick={walkThere} aria-label={T("map.click")} />
            <ul className="map-legend">
              <li><i className="lg lg-you" />{T("map.leg.you")}</li>
              <li><i className="lg lg-letter" />{T("map.leg.letter")}</li>
              <li><i className="lg lg-route" />{T("map.leg.route")}</li>
              <li><i className="lg lg-crate" />{T("map.leg.parcel")}</li>
              <li><i className="lg lg-pad" />{T("map.leg.pad")}</li>
              <li><i className="lg lg-crit" />{T("map.leg.critter")}</li>
              <li><i className="lg lg-lamp" />{T("map.leg.lamp")}</li>
            </ul>
            <p className="map-tip">{T("map.click")}</p>
          </div>
        </div>
      )}
    </>
  );
}
