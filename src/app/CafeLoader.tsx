"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import StoryMode from "./StoryMode";
import DialoguePanel from "./DialoguePanel";
import MusicPlayer from "./MusicPlayer";
import QuestHud from "./QuestHud";
import { onQuestEvent, resetQuest } from "../lib/quest";
import { COUNT_AFTER_MS, markVisit, useVisit } from "../lib/visits";
import { tr, useLang } from "../lib/i18n";
import T from "./T";
import SoundToggle from "./SoundToggle";
import type { SceneProps } from "../world/Scene";
import type { TouchInput } from "../lib/FirstPerson";

// Keep this file SMALL: the root not-found ships it with every route.
// The three.js scene is a separate chunk that loads only when the visitor
// clicks "Step out back" (never on page load), so the card paints first.
const Scene = dynamic<SceneProps>(() => import("../world/Scene"), {
  ssr: false,
  loading: () => (
    <p className="overlay-msg">
      <T k="card.loading" />
    </p>
  ),
});

type Mode = "card" | "world" | "story";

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

export default function CafeLoader() {
  const { tod } = useVisit();
  const lang = useLang();
  const [mode, setMode] = useState<Mode>("card");
  const [caps, setCaps] = useState<{ webgl: boolean; calm: boolean } | null>(null);
  const [path, setPath] = useState("/");
  const [notice, setNotice] = useState<string | undefined>();
  const opener = useRef<HTMLButtonElement | null>(null);
  const touchRef = useRef<TouchInput>({ forward: false });

  useEffect(() => {
    setPath(window.location.pathname);
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    const calm =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!nav.connection?.saveData;
    setCaps({ webgl: hasWebGL(), calm });
  }, []);

  // A visit counts after 30 s on the page or when the door is opened, so a quick
  // reload does not skip ahead to the next time of day.
  useEffect(() => {
    const t = setTimeout(markVisit, COUNT_AFTER_MS);
    const off = onQuestEvent((e) => e.type === "doorOpen" && markVisit());
    return () => {
      clearTimeout(t);
      off();
    };
  }, []);

  const close = useCallback(() => {
    setMode("card");
    setNotice(undefined);
    requestAnimationFrame(() => opener.current?.focus());
  }, []);

  const modeRef = useRef<Mode>("card");
  modeRef.current = mode;

  const failToStory = useCallback(() => {
    if (modeRef.current !== "world") return; // only a live 3D session can "fail"
    setNotice(tr("w.fail"));
    setMode("story");
  }, []);

  // lock page scroll and allow Esc while an overlay is open
  useEffect(() => {
    if (mode === "card") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mode, close]);

  if (!caps) return null; // no-JS / pre-hydration: the static links above still work

  const open3D = (e: React.MouseEvent<HTMLButtonElement>) => {
    opener.current = e.currentTarget;
    setNotice(undefined);
    resetQuest(); // a fresh quest every time the walk opens
    setMode("world");
  };
  const openStory = (e: React.MouseEvent<HTMLButtonElement>) => {
    opener.current = e.currentTarget;
    setNotice(undefined);
    setMode("story");
  };

  const storyFirst = caps.calm || !caps.webgl;

  return (
    <>
      <div className="actions">
        {!caps.webgl ? null : (
          <button type="button" className={storyFirst ? "btn secondary" : "btn"} onClick={open3D}>
            {tr("card.step", {}, lang)}
          </button>
        )}
        <button type="button" className={storyFirst ? "btn" : "btn secondary"} onClick={openStory}>
          {tr("card.story", {}, lang)}
        </button>
        <SoundToggle />
      </div>
      {!caps.webgl && <p>{tr("card.noWebgl", {}, lang)}</p>}
      {caps.calm && caps.webgl && <p>{tr("card.calm", {}, lang)}</p>}

      {mode !== "card" && (
        <div className={`overlay${mode === "world" ? " world" : ""}`} role="region" aria-label={mode === "world" ? tr("w.region", {}, lang) : tr("s.aria", {}, lang)}>
          <div className="overlay-bar">
            <a className="btn" href="/">
              {tr("card.back", {}, lang)}
            </a>
            <button type="button" className="btn secondary" onClick={close}>
              {tr("ui.close", {}, lang)}
            </button>
            {mode === "world" && (
              <button type="button" className="btn secondary" onClick={() => setMode("story")}>
                {tr("ui.storyBtn", {}, lang)}
              </button>
            )}
          </div>

          <MusicPlayer tod={tod} />

          {mode === "story" && (
            <div className="overlay-scroll">
              <StoryMode onClose={close} notice={notice} />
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
      )}
    </>
  );
}
