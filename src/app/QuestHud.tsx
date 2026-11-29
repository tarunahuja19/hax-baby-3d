"use client";

import { useEffect, useRef, useState } from "react";
import type { Letter } from "../contracts/types";
import { SPOTS, collect, emitQuest, lightLamp, openDoor, useQuest, walkToLamp, walkToLot, walkToNext, walkToSpot } from "../lib/quest";

// HTML layer of the quest: letter tracker, pick-up prompt, "Where next?",
// a screen-reader list of places, and the wax-seal door. Everything the 3D
// scene does can be done from here with the keyboard or one tap.

const LETTERS: Letter[] = ["H", "O", "M", "E"];

function Door() {
  const q = useQuest();
  const [p, setP] = useState(0);
  const raf = useRef<number | null>(null);
  const t0 = useRef(0);
  const link = useRef<HTMLAnchorElement>(null);

  const stop = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    setP(0);
  };
  const begin = () => {
    if (q.stage !== "door" || raf.current) return;
    t0.current = performance.now();
    const tick = () => {
      const v = Math.min(1, (performance.now() - t0.current) / 1200);
      setP(v);
      if (v >= 1) {
        raf.current = null;
        openDoor();
      } else raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
  }, []);
  useEffect(() => {
    if (q.stage === "open") link.current?.focus();
  }, [q.stage]);

  if (q.stage === "open") {
    return (
      <div className="quest-door">
        <a ref={link} className="btn" href="/">
          Walk through the door → Back to the café
        </a>
      </div>
    );
  }
  if (q.stage !== "door") return null;
  return (
    <div className="quest-door">
      <button
        type="button"
        className="btn seal"
        style={{ ["--p" as string]: `${Math.round(p * 100)}%` }}
        onPointerDown={begin}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        // keyboard / assistive tech: a normal press opens it (no hold needed)
        onClick={(e) => e.detail === 0 && openDoor()}
      >
        Hold the wax seal to open the door
      </button>
    </div>
  );
}

export default function QuestHud() {
  const q = useQuest();

  // F = pick up, N = where next (ignored while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyF") {
        if (q.near) collect(q.near);
        else if (q.nearLamp !== null) lightLamp(q.nearLamp); // night visit
      }
      if (e.code === "KeyN") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.near, q.nearLamp, q.stage]);

  const next = () => {
    walkToNext();
    emitQuest({ type: "playerAsk", intent: "lead" }); // Mochi: "Follow my tail!"
  };

  const nearSpot = SPOTS.find((s) => s.id === q.near);
  const last = q.found[q.found.length - 1];
  const lastSpot = SPOTS.find((s) => s.letter === last);
  const status =
    q.stage === "door"
      ? "All four letters found. The empty lot has become a house. Hold the wax seal to open the door."
      : q.stage === "open"
        ? "The door is open. Use the link to go back to the café."
        : last
          ? `Found the ${last} at ${lastSpot?.name}. ${q.found.length} of 4 letters.`
          : "No letters found yet.";

  return (
    <div className="quest-hud">
      <ul className="quest-tag" aria-label="Letters found">
        {LETTERS.map((L) => (
          <li key={L} className={q.found.includes(L) ? "got" : ""}>
            {q.found.includes(L) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/assets/quests/letter-${L.toLowerCase()}.svg`} alt="" width={36} height={36} draggable={false} aria-hidden="true" />
            ) : (
              <span aria-hidden="true">_</span>
            )}
            <span className="sr-only">{q.found.includes(L) ? `${L} found` : `${L} not found yet`}</span>
          </li>
        ))}
      </ul>

      <div className="quest-actions">
        {nearSpot && (
          <button type="button" className="btn" onClick={() => collect(nearSpot.id)}>
            Pick up the {nearSpot.letter} · {nearSpot.name} (F)
          </button>
        )}
        {!nearSpot && q.nearLamp !== null && (
          <button type="button" className="btn" onClick={() => lightLamp(q.nearLamp as number)}>
            Light the lamp for Mochi (F)
          </button>
        )}
        {q.stage === "quest" && (
          <button type="button" className="btn secondary" onClick={next}>
            Where next? (N)
          </button>
        )}
        {(q.stage === "popup" || q.stage === "door") && (
          <button type="button" className="btn secondary" onClick={walkToLot}>
            Walk to the little house
          </button>
        )}
        {q.stage === "popup" && <p className="quest-note">Something is happening at the empty lot…</p>}
      </div>

      <Door />

      <p className="sr-only" role="status">
        {status}
      </p>
      <ul className="sr-only sr-only-focusable" aria-label="Places to explore">
        {SPOTS.filter((s) => !q.found.includes(s.letter)).map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => walkToSpot(s.id)}>
              Walk to {s.name}
            </button>
          </li>
        ))}
        {q.stage !== "quest" && (
          <li>
            <button type="button" onClick={walkToLot}>
              Walk to the empty lot
            </button>
          </li>
        )}
        {q.lamps.map((on, i) =>
          on ? null : (
            <li key={`lamp-${i}`}>
              <button type="button" onClick={() => walkToLamp(i)}>
                Walk to street lamp {i + 1} (to light it for Mochi)
              </button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
