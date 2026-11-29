"use client";

import { useEffect, useRef, useState } from "react";
import { tr, useLang } from "../lib/i18n";
import { player } from "../lib/quest";
import { live, toggleLog, useSide } from "../lib/side";
import { warmthKey } from "../lib/sidelogic";
import type { TimeOfDay } from "../lib/visits";

// The Postmaster's round, as a small panel (top right): three optional challenges on top of H-O-M-E.
// J folds it away. While a parcel is being delivered a compass arrow and the clock show at the top.
// Everything that changes every frame (the warm/cold bar, the clock, the arrow) is written straight to
// the page, not through React, so the HUD costs nothing.

export default function SideHud({ tod }: { tod: TimeOfDay }) {
  const s = useSide();
  const lang = useLang();
  const T = (k: string, v: Record<string, string | number> = {}) => tr(k, v, lang);
  const warmBar = useRef<HTMLElement>(null);
  const warmWord = useRef<HTMLElement>(null);
  const timer = useRef<HTMLSpanElement>(null);
  const arrow = useRef<HTMLElement>(null);
  const [toast, setToast] = useState<{ n: number; text: string } | null>(null);
  const critter = T(`side.crit.${tod}`);

  // fold the panel away at the start on a small screen
  useEffect(() => {
    if (window.matchMedia("(max-width: 639px)").matches && s.open) toggleLog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // J folds and unfolds the panel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.code !== "KeyJ") return;
      if (document.documentElement.dataset.kkHelp === "1") return;
      toggleLog();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // toasts last three seconds
  useEffect(() => {
    if (!s.toast) return;
    setToast({ n: s.toast.n, text: T(s.toast.key, { ...s.toast.vars, critter }) });
    const id = setTimeout(() => setToast((t) => (t && t.n === s.toast?.n ? null : t)), 3200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.toast?.n]);

  // the frame loop for the bits that move
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (warmBar.current) warmBar.current.style.width = `${Math.round(live.warm * 100)}%`;
      if (warmWord.current) warmWord.current.textContent = T(`side.warm.${warmthKey(live.warm)}`);
      if (timer.current) timer.current.textContent = `${Math.max(0, Math.ceil(live.left))}`;
      if (arrow.current && live.target) {
        const want = Math.atan2(-(live.target.x - player.x), -(live.target.z - player.z));
        const diff = Math.atan2(Math.sin(want - player.yaw), Math.cos(want - player.yaw));
        arrow.current.style.transform = `rotate(${-diff}rad)`; // target on the left -> the arrow turns left
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  if (!s.ready) return null;
  const kFound = s.kittens.filter((k) => k.found).length;
  const kDone = kFound === s.kittens.length;
  const cDone = s.crittersCaught >= s.crittersTotal;
  const p = s.parcel;

  return (
    <div className="side-hud">
      <button type="button" className="side-title" aria-expanded={s.open} onClick={toggleLog}>
        <span aria-hidden="true">📮</span> {T("side.title")} <kbd>J</kbd>
      </button>
      {s.open && (
        <ul className="side-list">
          <li className={kDone ? "done" : ""}>
            <span className="side-ic" aria-hidden="true">🐱</span>
            <span className="side-txt">
              <b>{T("side.k.title")}</b> {kFound}/{s.kittens.length}
              {!kDone && (
                <span className="warm" aria-hidden="true">
                  <span className="warm-track"><i ref={warmBar} /></span>
                  <em ref={warmWord} />
                </span>
              )}
              {kDone && <small>{T("side.done")}</small>}
            </span>
          </li>
          <li className={cDone ? "done" : ""}>
            <span className="side-ic" aria-hidden="true">🦋</span>
            <span className="side-txt">
              <b>{T("side.c.title", { critter })}</b> {s.crittersCaught}/{s.crittersTotal}
              <small>{cDone ? T("side.done") : T("side.c.hint")}</small>
            </span>
          </li>
          <li className={p.status === "done" ? "done" : ""}>
            <span className="side-ic" aria-hidden="true">📦</span>
            <span className="side-txt">
              <b>{T("side.p.title")}</b>{" "}
              {p.status === "run" ? `${p.leg + 1}/${p.legs}` : p.status === "done" ? "✓" : ""}
              <small>
                {p.status === "done"
                  ? T("side.p.done", { best: p.best ?? 0 })
                  : p.status === "run"
                    ? T("side.p.run")
                    : p.status === "fail"
                      ? T("side.p.fail")
                      : T("side.p.hint", { s: p.seconds, legs: p.legs }) + (p.best ? ` ${T("side.p.best", { best: p.best })}` : "")}
              </small>
            </span>
          </li>
        </ul>
      )}

      {p.status === "run" && (
        <div className="parcel-hud" aria-hidden="true">
          <i className="parcel-arrow" ref={arrow}>➤</i>
          <span className="parcel-leg">{T("side.p.leg", { n: p.leg + 1, legs: p.legs })}</span>
          <b className="parcel-time"><span ref={timer} />s</b>
        </div>
      )}

      {s.master && <p className="side-master">🏆 {T("side.master")}</p>}
      <p className="side-toast" role="status" aria-live="polite" data-show={toast ? "1" : "0"} key={toast?.n ?? 0}>
        {toast?.text ?? ""}
      </p>
    </div>
  );
}
