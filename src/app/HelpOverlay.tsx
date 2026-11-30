"use client";

import { useEffect, useRef, useState } from "react";
import { tr, useLang } from "../lib/i18n";

// The controls guide, shown at the very start of the walk like in a game. Any key or a click
// starts the walk; H shows it again. The game has no on-screen buttons for walking, picking up
// letters or "where next": it is all keyboard (and, on a touchscreen, one Walk button).

const ROWS: { keys: string[][]; label: string }[] = [
  { keys: [["W", "A", "S", "D"], ["↑", "←", "↓", "→"]], label: "help.move" },
  { keys: [["Q", "E"], ["drag"]], label: "help.look" },
  { keys: [["Shift"]], label: "help.sneak" },
  { keys: [["N"]], label: "help.next" },
  { keys: [["T"]], label: "help.time" },
  { keys: [["M"]], label: "help.map" },
  { keys: [["J"]], label: "help.log" },
  { keys: [["P"]], label: "help.pet" },
  { keys: [["Enter"]], label: "help.chat" },
  { keys: [["H"]], label: "help.help" },
  { keys: [["Esc"]], label: "help.close" },
];

const isField = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);

export default function HelpOverlay() {
  const lang = useLang();
  const [open, setOpen] = useState(true);
  const [touch, setTouch] = useState(false);
  const born = useRef(0);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    born.current = performance.now();
    setTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // tell the rest of the walk that the guide is up (so Escape closes the guide first, not the walk)
  useEffect(() => {
    document.documentElement.dataset.kkHelp = open ? "1" : "";
    if (open) card.current?.focus();
    return () => {
      document.documentElement.dataset.kkHelp = "";
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isField(e.target)) return;
      if (e.code === "KeyH") {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (!open) return;
      if (["Shift", "Control", "Alt", "Meta", "Tab", "CapsLock"].includes(e.key)) return;
      if (performance.now() - born.current < 350) return; // not the key that opened the walk
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  return (
    <div className="help" onPointerDown={() => performance.now() - born.current > 350 && setOpen(false)}>
      <div className="help-card" role="dialog" aria-label={tr("help.title", {}, lang)} tabIndex={-1} ref={card}>
        <h2>{tr("help.title", {}, lang)}</h2>
        <ul className="help-keys">
          {ROWS.map((r) => (
            <li key={r.label}>
              <span className="help-caps">
                {r.keys.map((group, gi) => (
                  <span key={gi} className="help-group">
                    {gi > 0 && <span className="help-or">/</span>}
                    {group.map((k) =>
                      k === "drag" ? (
                        <span key={k} className="help-drag">
                          {tr("help.lookKeys", {}, lang).split(/\s{2,}/).pop()}
                        </span>
                      ) : (
                        <kbd key={k}>{k}</kbd>
                      ),
                    )}
                  </span>
                ))}
              </span>
              <span className="help-label">{tr(r.label, {}, lang)}</span>
            </li>
          ))}
        </ul>
        <p className="help-goal">{tr("help.goal", {}, lang)}</p>
        <p className="help-goal">{tr("help.goal2", {}, lang)}</p>
        <p className="help-goal">{tr("help.goal3", {}, lang)}</p>
        {touch && <p className="help-touch">{tr("help.touch", {}, lang)}</p>}
        <p className="help-start">{tr("help.start", {}, lang)}</p>
        <p className="help-credits">{tr("help.credits", {}, lang)}</p>
      </div>
    </div>
  );
}
