"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import StoryMode from "./StoryMode";
import DialoguePanel from "./DialoguePanel";
import MusicPlayer from "./MusicPlayer";
import QuestHud from "./QuestHud";
import SideHud from "./SideHud";
import WalkSounds from "./WalkSounds";
import MapHud from "./MapHud";
import HelpOverlay from "./HelpOverlay";
import { getQuest, onQuestEvent, resetQuest } from "../lib/quest";
import { getSide } from "../lib/side";
import { COUNT_AFTER_MS, markVisit, useVisit } from "../lib/visits";
import type { TimeOfDay } from "../lib/visits";
import { tr, useLang } from "../lib/i18n";
import type { SceneProps } from "../world/Scene";
import type { TouchInput } from "../lib/FirstPerson";

// The 3D neighbourhood behind the café (our walking game). It lives at /walk and normally runs
// inside a full-screen frame opened by the error page's "Enter cat café" button. Closing it tells
// the page around it (postMessage) to remove the frame; opened on its own it goes back or home.

const Scene = dynamic<SceneProps>(() => import("../world/Scene"), {
  ssr: false,
  loading: () => <p className="overlay-msg">{tr("card.loading")}</p>,
});

const TIMES: TimeOfDay[] = ["day", "sunset", "night"];

type Mode = "world" | "story";

class Boundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Leave the walk: ask the page around us to close the frame, or go back / home when opened alone. */
function leave() {
  try {
    if (window.parent !== window) {
      window.parent.postMessage({ kk: "close" }, window.location.origin);
      return;
    }
  } catch {
    /* fall through */
  }
  if (history.length > 1 && document.referrer) history.back();
  else window.location.assign("/");
}

export default function WalkApp({ path }: { path: string }) {
  const { tod: visitTod } = useVisit();
  const [picked, setPicked] = useState<TimeOfDay | null>(null); // the time of day chosen inside the game
  const tod = picked ?? visitTod;
  const todRef = useRef(tod);
  todRef.current = tod;
  const lang = useLang();
  const [mode, setMode] = useState<Mode>("world");
  const [caps, setCaps] = useState<{ webgl: boolean; calm: boolean } | null>(null);
  const [notice, setNotice] = useState<string | undefined>();
  const touchRef = useRef<TouchInput>({ forward: false });

  useEffect(() => {
    // links inside the walk (home, menu, the door) must leave the frame, not load inside it
    const base = document.createElement("base");
    base.target = "_top";
    document.head.appendChild(base);
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!nav.connection?.saveData;
    const webgl = hasWebGL();
    setCaps({ webgl, calm });
    resetQuest(); // a fresh quest every time the walk opens
    if (!webgl || calm) setMode("story"); // read-along first for reduced motion, Save-Data or no WebGL
    return () => base.remove();
  }, []);

  // A visit counts after 30 s here or when the door is opened.
  useEffect(() => {
    const t = setTimeout(markVisit, COUNT_AFTER_MS);
    const off = onQuestEvent((e) => e.type === "doorOpen" && markVisit());
    return () => {
      clearTimeout(t);
      off();
    };
  }, []);

  // The page around us keeps its "unfolding the island" picture up until there is something to see.
  useEffect(() => {
    const tell = () => {
      // two frames later the first picture has really been drawn
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          try {
            if (window.parent !== window) window.parent.postMessage({ kk: "ready" }, window.location.origin);
          } catch {
            /* opened on its own */
          }
        }),
      );
    };
    if (caps && mode === "story") tell();
    window.addEventListener("kk:world-ready", tell);
    return () => window.removeEventListener("kk:world-ready", tell);
  }, [caps, mode]);

  // Remember how far this visitor got, so the error page can show it (on this device only).
  useEffect(() => {
    const save = () => {
      const q = getQuest();
      const s = getSide();
      const kittens = s.kittens.filter((k) => k.found).length;
      if (!q.found.length && !kittens && !s.crittersCaught && !s.parcel.best) return;
      try {
        const old = JSON.parse(localStorage.getItem("kk-island") ?? "{}") as { letters?: string[]; kittens?: number; critters?: number };
        localStorage.setItem(
          "kk-island",
          JSON.stringify({
            letters: [...new Set([...(old.letters ?? []), ...q.found])],
            kittens: Math.max(old.kittens ?? 0, kittens),
            critters: Math.max(old.critters ?? 0, s.crittersCaught),
            parcel: s.parcel.best,
          }),
        );
      } catch {
        /* private mode */
      }
    };
    const t = setInterval(save, 3000);
    window.addEventListener("pagehide", save);
    return () => {
      save();
      clearInterval(t);
      window.removeEventListener("pagehide", save);
    };
  }, []);

  const modeRef = useRef<Mode>("world");
  modeRef.current = mode;
  const failToStory = useCallback(() => {
    if (modeRef.current !== "world") return;
    setNotice(tr("w.fail"));
    setMode("story");
  }, []);

  // T: morning -> sunset -> night
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.code !== "KeyT" || e.ctrlKey || e.metaKey || e.altKey || (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.documentElement.dataset.kkHelp === "1") return;
      setPicked(TIMES[(TIMES.indexOf(todRef.current) + 1) % 3]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.documentElement.dataset.kkHelp === "1") return; // Escape first closes the controls guide
      if (document.documentElement.dataset.kkMap === "1") return; // ...then the big map
      leave();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!caps) return <p className="overlay-msg">{tr("card.loading")}</p>;

  return (
    <div className={`overlay${mode === "world" ? " world" : ""}`} role="region" aria-label={mode === "world" ? tr("w.region", {}, lang) : tr("s.aria", {}, lang)}>
      <div className="overlay-bar">
        <button type="button" className="btn secondary" onClick={leave}>
          {tr("ui.close", {}, lang)}
        </button>
        {mode === "world" && (
          <div className="time-pick" role="group" aria-label={tr("time.aria", {}, lang)}>
            {TIMES.map((t) => (
              <button key={t} type="button" className="btn secondary" aria-pressed={tod === t} data-time={t} onClick={() => setPicked(t)} title={tr("help.time", {}, lang)}>
                <span aria-hidden="true">{t === "day" ? "☀️" : t === "sunset" ? "🌇" : "🌙"}</span> {tr("time." + t, {}, lang)}
              </button>
            ))}
          </div>
        )}
        {mode === "world" && (
          <button type="button" className="btn secondary" onClick={() => setMode("story")}>
            {tr("ui.storyBtn", {}, lang)}
          </button>
        )}
      </div>

      <MusicPlayer tod={tod} />
      {mode === "world" && <HelpOverlay />}

      {mode === "story" && (
        <div className="overlay-scroll">
          <StoryMode onClose={leave} notice={notice} />
        </div>
      )}

      {mode === "world" && (
        <>
          <p className="sr-only" role="status">
            {tr("w.status", {}, lang)}
          </p>
          <div className="overlay-canvas" tabIndex={0} aria-label={tr("w.canvas", {}, lang)}>
            <Boundary onError={failToStory}>
              <Scene path={path} reducedMotion={caps.calm} touchRef={touchRef} onFail={failToStory} tod={tod} />
            </Boundary>
            <QuestHud />
            <SideHud tod={tod} />
            <WalkSounds />
            <MapHud tod={tod} />
            <div className="overlay-hud">
              <button
                type="button"
                className="btn hud-walk"
                aria-label={tr("w.holdAria", {}, lang)}
                onPointerDown={() => (touchRef.current.forward = true)}
                onPointerUp={() => (touchRef.current.forward = false)}
                onPointerLeave={() => (touchRef.current.forward = false)}
                onPointerCancel={() => (touchRef.current.forward = false)}
              >
                {tr("w.holdWalk", {}, lang)}
              </button>
            </div>
          </div>
          <DialoguePanel path={path} />
        </>
      )}
    </div>
  );
}
