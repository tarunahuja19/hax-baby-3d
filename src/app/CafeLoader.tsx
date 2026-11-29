"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import StoryMode from "./StoryMode";
import DialoguePanel from "./DialoguePanel";
import QuestHud from "./QuestHud";
import { onQuestEvent, resetQuest } from "../lib/quest";
import { COUNT_AFTER_MS, markVisit, useVisit } from "../lib/visits";
import SoundToggle from "./SoundToggle";
import type { SceneProps } from "../world/Scene";
import type { TouchInput } from "../lib/FirstPerson";

// Keep this file SMALL: the root not-found ships it with every route.
// The three.js scene is a separate chunk that loads only when the visitor
// clicks "Step out back" (never on page load), so the card paints first.
const Scene = dynamic<SceneProps>(() => import("../world/Scene"), {
  ssr: false,
  loading: () => <p className="overlay-msg">Waking Mochi up…</p>,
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
    setNotice("The 3D world couldn't start on this device, so here is the story instead.");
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
            Step out back →
          </button>
        )}
        <button type="button" className={storyFirst ? "btn" : "btn secondary"} onClick={openStory}>
          Story mode
        </button>
        <SoundToggle />
      </div>
      {!caps.webgl && <p>This device can&apos;t show the 3D neighbourhood, so Story mode is the way to go.</p>}
      {caps.calm && caps.webgl && (
        <p>Reduced motion or data saving is on, so Story mode is the main way in. The 3D walk is optional.</p>
      )}

      {mode !== "card" && (
        <div className="overlay" role="region" aria-label={mode === "world" ? "The paper neighbourhood behind the café" : "Story mode"}>
          <div className="overlay-bar">
            <a className="btn" href="/">
              Back to the café
            </a>
            <button type="button" className="btn secondary" onClick={close}>
              Close
            </button>
            {mode === "world" && (
              <button type="button" className="btn secondary" onClick={() => setMode("story")}>
                Story mode
              </button>
            )}
          </div>

          {mode === "story" && (
            <div className="overlay-scroll">
              <StoryMode onClose={close} notice={notice} />
            </div>
          )}

          {mode === "world" && (
            <>
              <p className="sr-only" role="status">
                You are in the paper neighbourhood behind the café. Use W A S D to walk, Q and E to turn, drag to look
                around, F to pick up a letter, N for where next, P to pet Mochi, and Escape to go back. Find the four
                letters H, O, M and E. Story mode is available for a read-along version.
              </p>
              <div className="overlay-canvas" tabIndex={0} aria-label="3D neighbourhood. W A S D to walk, Q and E to turn, Escape to close.">
                <Boundary onError={failToStory}>
                  <Scene path={path} reducedMotion={caps.calm} touchRef={touchRef} onFail={failToStory} tod={tod} />
                </Boundary>
                <QuestHud />
                <div className="overlay-hud">
                  <button
                    type="button"
                    className="btn hud-walk"
                    aria-label="Hold to walk forward"
                    onPointerDown={() => (touchRef.current.forward = true)}
                    onPointerUp={() => (touchRef.current.forward = false)}
                    onPointerLeave={() => (touchRef.current.forward = false)}
                    onPointerCancel={() => (touchRef.current.forward = false)}
                  >
                    Hold to walk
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
