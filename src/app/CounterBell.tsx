"use client";

import { useRef, useState } from "react";
import { playBell } from "../lib/audio";
import { tr, useLang } from "../lib/i18n";

// The brass bell on the counter. Click or press Enter/Space to ring it (the
// sound plays only when Sound is On). Positions are in the 1200 x 800 scene.
export default function CounterBell() {
  const lang = useLang();
  const [ding, setDing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const ring = () => {
    playBell();
    setDing(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDing(false), 380);
  };

  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/cafe/counter-bell.svg" alt="" hidden={ding} draggable={false}
        style={{ left: pct(812, 1200), top: pct(452, 800), width: pct(110, 1200) }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/cafe/counter-bell-ding.svg" alt="" hidden={!ding} draggable={false}
        style={{ left: pct(802, 1200), top: pct(448, 800), width: pct(130, 1200) }} />
      <button
        type="button"
        className="scene-bell"
        aria-label={tr("bell.aria", {}, lang)}
        onClick={ring}
        style={{ left: pct(806, 1200), top: pct(444, 800), width: pct(124, 1200), height: pct(112, 800) }}
      />
    </>
  );
}
