"use client";

import { useEffect, useState } from "react";
import { useDialogue } from "../lib/useDialogue";
import type { Chattiness } from "../lib/engine";
import SoundToggle from "./SoundToggle";
import MicButton from "./MicButton";
import { readMemory } from "../lib/visits";

// Captions + reply buttons + "Ask Mochi" box + controls.
// Captions are always on (speaker label, solid background, readable size) and
// work with Sound Off. Voice is never required: every reply can be a button
// or typed text.
export default function DialoguePanel({ path = "/" }: { path?: string }) {
  const d = useDialogue(path);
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

  return (
    <section className="dlg" aria-label="Talk to Mochi">
      <div className="dlg-caption" aria-live="polite">
        {d.line ? (
          <>
            <strong>{d.line.speaker === "mochi" ? "Mochi" : "You"}:</strong> {d.line.text}
          </>
        ) : (
          <span>Mochi is waking up…</span>
        )}
      </div>

      {d.choices && (
        <div className="dlg-row" role="group" aria-label="Reply to Mochi">
          {d.choices.map((c) => (
            <button key={c.id} type="button" className="btn secondary" onClick={() => d.choose(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
      )}

      {d.suggestion && (
        <div className="dlg-row">
          <a className="btn" href={d.suggestion.path}>
            Go to {d.suggestion.label}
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
          Ask Mochi something
        </label>
        <input
          id="ask-mochi"
          className="dlg-input"
          value={text}
          maxLength={120}
          placeholder="Ask Mochi… (e.g. what is a 404?)"
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
        <button className="btn" type="submit">
          Ask
        </button>
      </form>

      {d.thinking && (
        <p className="dlg-note" role="status">
          Mochi is thinking…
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
          Pet Mochi (P)
        </button>
        <button type="button" className="btn secondary" onClick={d.skip} disabled={!d.speaking}>
          Skip
        </button>
        <label className="dlg-chat">
          <span>Chatty</span>
          <select value={d.chattiness} onChange={(e) => d.setChattiness(e.target.value as Chattiness)}>
            <option value="chatty">Chatty</option>
            <option value="quiet">Quiet</option>
            <option value="hush">Hush (Mochi naps)</option>
          </select>
        </label>
      </div>

      {(d.voice.stt || d.voice.chat) && (
        <div className="dlg-privacy">
          {d.voice.chat && (
            <label className="dlg-check">
              <input type="checkbox" checked={d.freeTalk} onChange={(e) => d.setFreeTalk(e.target.checked)} />
              <span>Let Mochi chat freely (AI)</span>
            </label>
          )}
          <p className="dlg-note">
            {d.voice.stt && "The mic sends your voice to Sarvam to turn it into text. "}
            {d.voice.chat && "Free chat sends your words to Google Gemini to write Mochi's reply. "}
            We don&apos;t store your audio, words or replies.
          </p>
        </div>
      )}

      {remembered && (
        <div className="dlg-privacy">
          <p className="dlg-note">
            Mochi remembers how many times you have visited, and whether you teased her. It stays in this browser only;
            no web addresses are saved.
          </p>
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              d.forget();
              setRemembered(false);
              d.setNotice("Mochi has forgotten you. Next time she'll say hello like it's the very first time.");
            }}
          >
            Forget me
          </button>
        </div>
      )}

      <details className="dlg-log">
        <summary>Transcript</summary>
        <ol>
          {d.log.map((e) => (
            <li key={e.id}>
              <strong>{e.speaker === "mochi" ? "Mochi" : "You"}:</strong> {e.text}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
