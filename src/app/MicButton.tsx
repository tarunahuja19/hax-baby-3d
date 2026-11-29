"use client";

import { useEffect, useRef, useState } from "react";
import { getLang, tr, useLang } from "../lib/i18n";
import { transcribe } from "../lib/voiceApi";

// Push-to-talk. The microphone is requested ONLY when this button is pressed
// (never on page load), recording stops after 8 s or on a second press, and
// every failure ends with a plain message and focus on the typing box.
// Voice is never required: typing always works.

type State = "idle" | "recording" | "working";
const MAX_MS = 8000;
const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

/** Which message (an i18n key) explains this microphone error. */
function micMessage(e: unknown): string {
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "mic.blocked";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "mic.none";
  if (name === "NotReadableError" || name === "AbortError") return "mic.busy";
  return "mic.unavailable";
}

export default function MicButton({
  onText,
  onNote,
  compact = false,
}: {
  onText: (text: string) => void;
  onNote: (msg: string) => void;
  compact?: boolean;
}) {
  const lang = useLang();
  const [state, setState] = useState<State>("idle");
  const [supported, setSupported] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    setSupported(!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined");
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      if (rec.current && rec.current.state !== "inactive") rec.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const typeInstead = () => document.getElementById("ask-mochi")?.focus();

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
  };

  const start = async () => {
    onNote("");
    let s: MediaStream;
    try {
      s = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      onNote(tr(micMessage(e)));
      typeInstead();
      return;
    }
    if (!alive.current) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    stream.current = s;
    const mimeType = MIME_TYPES.find((t) => MediaRecorder.isTypeSupported?.(t));
    let r: MediaRecorder;
    try {
      r = new MediaRecorder(s, mimeType ? { mimeType } : undefined);
    } catch {
      s.getTracks().forEach((t) => t.stop());
      onNote(tr("mic.unsupported"));
      typeInstead();
      return;
    }
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    r.onstop = async () => {
      s.getTracks().forEach((t) => t.stop()); // the mic light goes off immediately
      stream.current = null;
      if (!alive.current) return;
      const blob = new Blob(chunks, { type: r.mimeType || mimeType || "audio/webm" });
      if (blob.size < 1500) {
        setState("idle");
        onNote(tr("mic.silent"));
        typeInstead();
        return;
      }
      setState("working");
      const text = await transcribe(blob, getLang());
      if (!alive.current) return;
      setState("idle");
      if (text) onText(text);
      else {
        onNote(tr("mic.unclear"));
        typeInstead();
      }
    };
    rec.current = r;
    r.start();
    setState("recording");
    timer.current = setTimeout(stop, MAX_MS);
  };

  if (!supported) return null;
  const micLabel = tr(state === "recording" ? "mic.stop" : state === "working" ? "mic.working" : "mic.talk", {}, lang);

  return (
    <>
      <button
        type="button"
        className={`${state === "recording" ? "btn mic-on" : "btn secondary"} icon-btn${compact ? " compact" : ""}`}
        aria-pressed={state === "recording"}
        disabled={state === "working"}
        title={compact ? micLabel : undefined}
        onClick={() => (state === "recording" ? stop() : start())}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/assets/ui/mic-button${state === "recording" ? "-active" : ""}.svg`} alt="" width={26} height={26} draggable={false} />
        {compact ? <span className="sr-only">{micLabel}</span> : micLabel}
      </button>
      <span className="sr-only" role="status">
        {state === "recording" ? tr("mic.srRec", {}, lang) : state === "working" ? tr("mic.srWork", {}, lang) : ""}
      </span>
    </>
  );
}
