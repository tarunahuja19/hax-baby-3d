"use client";

import { useRef } from "react";
import type { MutableRefObject, PointerEvent as RPointerEvent } from "react";
import type { TouchInput } from "../lib/FirstPerson";
import { tr } from "../lib/i18n";
import type { Lang } from "../lib/i18n";

// Phone-only controls: a thumb stick (bottom left) that feeds the same movement input as WASD,
// and one big action button (bottom right) that presses F (pick up / interact).

const RADIUS = 42; // px the thumb may travel from the centre

function Joystick({ touchRef, lang }: { touchRef: MutableRefObject<TouchInput>; lang: Lang }) {
  const base = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);

  const set = (x: number, y: number) => {
    touchRef.current.moveX = x;
    touchRef.current.moveY = y;
    if (thumb.current) thumb.current.style.transform = `translate(${x * RADIUS}px, ${-y * RADIUS}px)`;
  };
  const update = (e: RPointerEvent) => {
    const r = base.current?.getBoundingClientRect();
    if (!r) return;
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    set(dx / RADIUS, -dy / RADIUS);
  };
  const end = (e: RPointerEvent) => {
    if (active.current !== e.pointerId) return;
    active.current = null;
    set(0, 0);
  };

  return (
    <div
      ref={base}
      className="pc-stick"
      role="group"
      aria-label={tr("w.stick", {}, lang)}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (active.current !== null) return;
        active.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => active.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div ref={thumb} className="pc-thumb" />
    </div>
  );
}

export default function PhoneControls({ touchRef, lang }: { touchRef: MutableRefObject<TouchInput>; lang: Lang }) {
  return (
    <div className="pc">
      <Joystick touchRef={touchRef} lang={lang} />
      <button
        type="button"
        className="pc-action"
        aria-label={tr("w.action", {}, lang)}
        onContextMenu={(e) => e.preventDefault()}
        // the quest code listens for the F key: press it, so there is only one pick-up path
        onPointerDown={() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyF", key: "f" }))}
      >
        <span aria-hidden="true">✋</span>
        <small>{tr("w.action", {}, lang)}</small>
      </button>
    </div>
  );
}
