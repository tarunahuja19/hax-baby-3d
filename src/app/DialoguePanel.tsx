"use client";

import { useEffect, useState } from "react";
import { useDialogue } from "../lib/useDialogue";
import type { Chattiness } from "../lib/engine";
import { tr, useLang } from "../lib/i18n";
import { t } from "../lib/strings";
import { readMemory } from "../lib/visits";
import SoundToggle from "./SoundToggle";
import MicButton from "./MicButton";
import LangSwitcher from "./LangSwitcher";

// Captions + reply buttons + "Ask Mochi" box + controls.
// Captions are always on (speaker label, solid background, readable size) and
// work with Sound Off. Voice is never required: every reply can be a button
// or typed text. All labels follow the chosen language (EN / हिन्दी / 日本語).
export default function DialoguePanel({ path = "/" }: { path?: string }) {
  const d = useDialogue(path);
  const lang = useLang();
  const L = (k: string, vars: Record<string, string | number> = {}) => tr(k, vars, lang);
  const [text, setText] = useState("");
  const { start, pet } = d;
  // does this device hold a memory of the visitor? (re-checked as the visit gets counted)
  const [remembered, setRemembered] = useState(false);
  useEffect(() => setRemembered(readMemory().visits > 0), [d.log.length]);

  useEffect(() => {
    start();
  }, [start]);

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

  return (
    <section className="dlg" aria-label={L("dlg.aria")}>
      <div className="dlg-caption" aria-live="polite">
        {d.line ? (
          <>
            <strong>{who(d.line.speaker)}:</strong> {d.line.text}
          </>
        ) : (
          <span>{L("dlg.waking")}</span>
        )}
      </div>

      {d.choices && (
        <div className="dlg-row" role="group" aria-label={L("dlg.reply")}>
          {d.choices.map((c) => (
            <button key={c.id} type="button" className="btn secondary" onClick={() => d.choose(c.id)}>
              {t(`c_${c.id}`, {}, lang)}
            </button>
          ))}
        </div>
      )}

      {d.suggestion && (
        <div className="dlg-row">
          <a className="btn" href={d.suggestion.path}>
            {L("dlg.go", { label: L(`route.${d.suggestion.id}`) })}
          </a>
        </div>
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
        <button className="btn" type="submit">
          {L("dlg.ask")}
        </button>
      </form>

      {d.thinking && (
        <p className="dlg-note" role="status">
          {L("dlg.thinking")}
        </p>
      )}
      {d.notice && (
        <p className="dlg-note" role="status">
          {d.notice}
        </p>
      )}

      <div className="dlg-row">
        <SoundToggle />
        {d.voice.stt && <MicButton onText={d.ask} onNote={d.setNotice} />}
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
    </section>
  );
}
