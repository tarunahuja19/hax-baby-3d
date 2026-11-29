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

// Mochi, the cat assistant: a small floating widget over the full-screen world.
//  - the caption is a translucent bubble next to her face (always on, works with Sound Off)
//  - one row: typed question, mic, sound, settings
//  - tapping her face hides everything but the caption
//  - the rest (pet, skip, chattiness, language, free chat + privacy, memory, transcript) lives in Settings
// Voice is never required: every reply can be a button or typed text.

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
  const [open, setOpen] = useState(true); // controls visible (false = just her face and the caption)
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

  // tell the world's buttons how tall the widget is, so they sit above it on a phone
  useEffect(() => {
    const el = root.current;
    const host = el?.parentElement;
    if (!el || !host || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => host.style.setProperty("--dlg-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // P = pet Mochi (ignored while typing or with modifier keys)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.code === "KeyP" && !e.ctrlKey && !e.metaKey && !e.altKey) pet();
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
            <LangSwitcher compact />
          </div>

          <label className="dlg-check">
            <input type="checkbox" checked={music} onChange={(e) => setMusic(e.target.checked)} />
            <span>{L("dlg.music")}</span>
          </label>

          {(d.voice.stt || d.voice.chat) && (
            <div className="dlg-privacy">
              {d.voice.chat && (
                <label className="dlg-check">
                  <input type="checkbox" checked={d.freeTalk} onChange={(e) => d.setFreeTalk(e.target.checked)} />
                  <span>{L("dlg.free")}</span>
                </label>
              )}
              <p className="dlg-note">
                {d.voice.stt && `${L("dlg.privMic")} `}
                {d.voice.chat && `${L("dlg.privChat")} `}
                {L("dlg.privNoStore")}
              </p>
            </div>
          )}

          {remembered && (
            <div className="dlg-privacy">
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
            </div>
          )}

          <details className="dlg-log">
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

      <div className="dlg-top">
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
          <img src={`/assets/characters/mochi/${face}.svg`} alt="" width={52} height={52} draggable={false} />
        </button>
        <div className="dlg-caption" aria-live="polite">
          {d.line ? (
            <>
              <strong>{who(d.line.speaker)}:</strong> {d.line.text}
            </>
          ) : (
            <span>{L("dlg.waking")}</span>
          )}
        </div>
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
              autoComplete="off"
            />
            {d.voice.stt && <MicButton compact onText={(text) => d.ask(text, { fromMic: true })} onNote={d.setNotice} />}
            <SoundToggle compact />
            <button
              type="button"
              className={`btn secondary dlg-gear${settings ? " on" : ""}`}
              aria-expanded={settings}
              aria-label={L("dlg.settings")}
              title={L("dlg.settings")}
              onClick={() => setSettings((s) => !s)}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3.2" />
                <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8" />
              </svg>
            </button>
            <button className="btn dlg-send" type="submit" aria-label={L("dlg.ask")} title={L("dlg.ask")}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12h15M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
        </>
      )}
    </section>
  );
}
