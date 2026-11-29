"use client";

import { useEffect, useRef, useState } from "react";
import { useDialogue } from "../lib/useDialogue";
import type { Chattiness } from "../lib/engine";
import { tr, useLang } from "../lib/i18n";
import { t } from "../lib/strings";
import { useQuest } from "../lib/quest";
import { readMemory } from "../lib/visits";
import SoundToggle from "./SoundToggle";
import MicButton from "./MicButton";
import LangSwitcher from "./LangSwitcher";
import { duckMusic, useMusicPref } from "../lib/audio/music";

// Mochi, the cat assistant: a tidy panel on the left of the full-screen world.
//   header   her face (it follows her mood; tap it to hide everything below), her name, and
//            three small icons: microphone, sound, settings
//   body     what she says (a translucent bubble), quick replies, and the typing box
//   settings grouped: Mochi (pet, skip, chattiness) · Language · Sound · Chat (AI) · Privacy & memory
// Voice is never required: every reply can be a button or typed text. Press Enter to start typing.

const FACE: Record<string, string> = {
  calm: "mochi-sitting",
  happy: "mochi-purring",
  curious: "mochi-curious",
  embarrassed: "mochi-embarrassed",
  sleepy: "mochi-sleepy-night",
  proud: "mochi-proud",
};

export default function DialoguePanel({ path = "/" }: { path?: string }) {
  const d = useDialogue(path);
  const lang = useLang();
  const mood = useQuest().mochi;
  const L = (k: string, vars: Record<string, string | number> = {}) => tr(k, vars, lang);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(true); // body visible (false = just her face, name and the caption)
  const [settings, setSettings] = useState(false);
  const root = useRef<HTMLElement>(null);
  const { start, pet } = d;
  const [music, setMusic] = useMusicPref();
  // the music dips while anyone is speaking
  useEffect(() => {
    duckMusic(d.speaking);
    return () => duckMusic(false);
  }, [d.speaking]);
  // does this device hold a memory of the visitor? (re-checked as the visit gets counted)
  const [remembered, setRemembered] = useState(false);
  useEffect(() => setRemembered(readMemory().visits > 0), [d.log.length]);

  useEffect(() => {
    start();
  }, [start]);

  // tell the world how tall the panel is (touch buttons sit above it on a phone)
  useEffect(() => {
    const el = root.current;
    const host = el?.parentElement;
    if (!el || !host || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => host.style.setProperty("--dlg-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // P = pet Mochi, Enter = start typing to her (ignored while typing, with modifier keys, or with the guide up)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.documentElement.dataset.kkHelp === "1") return;
      if (e.code === "KeyP") pet();
      if (e.code === "Enter") {
        e.preventDefault();
        setOpen(true);
        requestAnimationFrame(() => document.getElementById("ask-mochi")?.focus());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pet]);

  const who = (s: "mochi" | "player") => L(s === "mochi" ? "dlg.mochi" : "dlg.you");
  const face = FACE[mood] ?? FACE.calm;

  return (
    <section
      ref={root}
      className={`dlg${open ? "" : " min"}${d.speaking ? " talking" : ""}`}
      aria-label={L("dlg.aria")}
      onKeyDown={(e) => {
        // Escape closes the settings first, not the whole walk
        if (e.key === "Escape" && settings) {
          e.stopPropagation();
          setSettings(false);
        }
      }}
    >
      {settings && (
        <div className="dlg-settings" role="group" aria-label={L("dlg.settingsTitle")}>
          <div className="dlg-sec">
            <h3>{L("dlg.secMochi")}</h3>
            <div className="dlg-row">
              <button type="button" className="btn secondary" onClick={d.pet}>
                {L("dlg.pet")}
              </button>
              <button type="button" className="btn secondary" onClick={d.skip} disabled={!d.speaking}>
                {L("dlg.skip")}
              </button>
              <label className="dlg-chat">
                <span>{L("dlg.chatLabel")}</span>
                <select value={d.chattiness} onChange={(e) => d.setChattiness(e.target.value as Chattiness)}>
                  <option value="chatty">{L("dlg.chatty")}</option>
                  <option value="quiet">{L("dlg.quiet")}</option>
                  <option value="hush">{L("dlg.hush")}</option>
                </select>
              </label>
            </div>
          </div>

          <div className="dlg-sec">
            <h3>{L("dlg.secLang")}</h3>
            <LangSwitcher compact />
          </div>

          <div className="dlg-sec">
            <h3>{L("dlg.secSound")}</h3>
            <label className="dlg-check">
              <input type="checkbox" checked={music} onChange={(e) => setMusic(e.target.checked)} />
              <span>{L("dlg.music")}</span>
            </label>
          </div>

          {d.voice.chat && (
            <div className="dlg-sec">
              <h3>{L("dlg.secChat")}</h3>
              <label className="dlg-check">
                <input type="checkbox" checked={d.freeTalk} onChange={(e) => d.setFreeTalk(e.target.checked)} />
                <span>{L("dlg.free")}</span>
              </label>
            </div>
          )}

          <details className="dlg-sec dlg-fold">
            <summary>{L("dlg.privacy")}</summary>
            {(d.voice.stt || d.voice.chat) && (
              <p className="dlg-note">
                {d.voice.stt && `${L("dlg.privMic")} `}
                {d.voice.chat && `${L("dlg.privChat")} `}
                {L("dlg.privNoStore")}
              </p>
            )}
            {remembered && (
              <>
                <p className="dlg-note">{L("dlg.remember")}</p>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => {
                    d.forget();
                    setRemembered(false);
                    d.setNotice(L("dlg.forgotten"));
                  }}
                >
                  {L("dlg.forget")}
                </button>
              </>
            )}
          </details>

          <details className="dlg-sec dlg-fold dlg-log">
            <summary>{L("dlg.transcript")}</summary>
            <ol>
              {d.log.map((e) => (
                <li key={e.id}>
                  <strong>{who(e.speaker)}:</strong> {e.text}
                </li>
              ))}
            </ol>
          </details>
        </div>
      )}

      <div className="dlg-head">
        <button
          type="button"
          className="dlg-face"
          aria-expanded={open}
          aria-label={`${L("dlg.title")}. ${L(open ? "dlg.hide" : "dlg.show")}`}
          title={L("dlg.title")}
          onClick={() => {
            setOpen((o) => !o);
            setSettings(false);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/assets/characters/mochi/${face}.svg`} alt="" width={44} height={44} draggable={false} />
        </button>
        <div className="dlg-name">
          <strong>{L("dlg.mochi")}</strong>
          <span>{L("dlg.subtitle")}</span>
        </div>
        <div className="dlg-tools">
          {d.voice.stt && <MicButton compact onText={(text) => d.ask(text, { fromMic: true })} onNote={d.setNotice} />}
          <SoundToggle compact />
          <button
            type="button"
            className={`btn secondary dlg-gear${settings ? " on" : ""}`}
            aria-expanded={settings}
            aria-label={L("dlg.settings")}
            title={L("dlg.settings")}
            onClick={() => {
              setSettings((s) => !s);
              setOpen(true);
            }}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8" />
            </svg>
          </button>
        </div>
      </div>

      <div className="dlg-caption" aria-live="polite">
        {d.line ? (
          <>
            <strong>{who(d.line.speaker)}:</strong> {d.line.text}
          </>
        ) : (
          <span>{L("dlg.waking")}</span>
        )}
      </div>

      {open && (
        <>
          {(d.choices || d.suggestion) && (
            <div className="dlg-row dlg-chips" role="group" aria-label={L("dlg.reply")}>
              {d.choices?.map((c) => (
                <button key={c.id} type="button" className="btn secondary" onClick={() => d.choose(c.id)}>
                  {t(`c_${c.id}`, {}, lang)}
                </button>
              ))}
              {d.suggestion && (
                <a className="btn" href={d.suggestion.path}>
                  {L("dlg.go", { label: L(`route.${d.suggestion.id}`) })}
                </a>
              )}
            </div>
          )}

          {(d.thinking || d.notice) && (
            <p className="dlg-note dlg-status" role="status">
              {d.thinking ? L("dlg.thinking") : d.notice}
            </p>
          )}

          <form
            className="dlg-form"
            onSubmit={(e) => {
              e.preventDefault();
              d.ask(text);
              setText("");
            }}
          >
            <label className="sr-only" htmlFor="ask-mochi">
              {L("dlg.askLabel")}
            </label>
            <input
              id="ask-mochi"
              className="dlg-input"
              value={text}
              maxLength={120}
              placeholder={L("dlg.placeholder")}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation(); // do not close the whole walk
                  (e.target as HTMLInputElement).blur(); // back to walking
                }
              }}
              autoComplete="off"
            />
            <button className="btn dlg-send" type="submit" aria-label={L("dlg.ask")} title={L("dlg.ask")}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12h15M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
        </>
      )}
    </section>
  );
}
