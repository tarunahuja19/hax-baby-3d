"use client";

import { useEffect } from "react";
import type { Letter } from "../contracts/types";
import { SPOTS, collect, emitQuest, lightLamp, useQuest, walkToLamp, walkToLot, walkToNext, walkToSpot } from "../lib/quest";
import { tr, useLang } from "../lib/i18n";

// HTML layer of the quest: the H-O-M-E tracker (top centre), a one-line hint, and a
// screen-reader list of places. There are NO gameplay buttons on a desktop screen: letters and
// lamps are picked up by walking up to them, "where next?" is the N key, and the little house's
// door takes you home when you walk up to it. A touchscreen gets one "Where next?" button.

const LETTERS: Letter[] = ["H", "O", "M", "E"];

export default function QuestHud() {
  const q = useQuest();
  const lang = useLang();
  const T = (k: string, vars: Record<string, string | number> = {}) => tr(k, vars, lang);
  const spotName = (id: string) => T(`spot.${id}`);

  // F = pick up right now (walking up to it does the same), N = where next (ignored while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.documentElement.dataset.kkHelp === "1") return; // the controls guide is up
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

  const last = q.found[q.found.length - 1];
  const lastSpot = SPOTS.find((s) => s.letter === last);
  const status =
    q.stage === "door"
      ? T("q.stDoor")
      : q.stage === "open"
        ? T("q.stOpen")
        : last
          ? T("q.stFound", { letter: last, spot: lastSpot ? spotName(lastSpot.id) : "", n: q.found.length })
          : T("q.stNone");

  // the one-line hint under the tracker
  const darkLamps = q.lampPos.length > 0 && q.lamps.some((on) => !on);
  const hint =
    q.stage === "popup"
      ? T("q.happening")
      : q.stage === "door" || q.stage === "open"
        ? T("hint.door")
        : q.found.length === 0
          ? T("hint.start")
          : T("hint.more", { n: q.found.length });

  return (
    <div className="quest-hud">
      <ul className="quest-tag" aria-label={T("q.letters")}>
        {LETTERS.map((L) => (
          <li key={L} className={q.found.includes(L) ? "got" : ""}>
            {q.found.includes(L) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/assets/quests/letter-${L.toLowerCase()}.svg`} alt="" width={36} height={36} draggable={false} aria-hidden="true" />
            ) : (
              <span aria-hidden="true">{L}</span>
            )}
            <span className="sr-only">{T(q.found.includes(L) ? "q.found" : "q.notFound", { letter: L })}</span>
          </li>
        ))}
      </ul>
      <p className="quest-hint" aria-hidden="true">
        {hint}
        {darkLamps && q.stage === "quest" ? ` ${T("hint.lamps")}` : ""}
      </p>

      {/* touchscreens only (CSS hides this with a mouse and keyboard): the one thing a finger has no key for */}
      {(q.stage === "quest" || q.stage === "door") && (
        <div className="quest-actions">
          <button type="button" className="btn secondary" onClick={q.stage === "door" ? walkToLot : next}>
            {q.stage === "door" ? T("q.house") : T("q.next")}
          </button>
        </div>
      )}

      {q.leaving && (
        <>
          <div className="fade-home" aria-hidden="true" />
          <p className="sr-only" role="status">
            {T("q.leaving")}
          </p>
        </>
      )}

      <p className="sr-only" role="status">
        {status}
      </p>
      <ul className="sr-only sr-only-focusable" aria-label={T("q.places")}>
        {SPOTS.filter((s) => !q.found.includes(s.letter)).map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => walkToSpot(s.id)}>
              {T("q.walkTo", { place: spotName(s.id) })}
            </button>
          </li>
        ))}
        {q.stage !== "quest" && (
          <li>
            <button type="button" onClick={walkToLot}>
              {T("q.walkLot")}
            </button>
          </li>
        )}
        {q.lamps.map((on, i) =>
          on ? null : (
            <li key={`lamp-${i}`}>
              <button type="button" onClick={() => walkToLamp(i)}>
                {T("q.walkLamp", { n: i + 1 })}
              </button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
