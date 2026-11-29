"use client";

import { useSyncExternalStore } from "react";
import {
  bellDing,
  getAudio,
  musicBoxChord,
  musicBoxMelody,
  musicBoxNote,
  paperRustle,
  purr,
  resume,
  setMuted,
  stampThunk,
} from "./audio/sfx";

// Sound for the whole site. Two layers share ONE AudioContext (Jemin's sfx module):
//  - blip voices for Mochi and the player (below), zero audio files
//  - his procedural effects: music-box notes, bell, purr, paper rustle, stamp thunk
// Rules: SILENT until the visitor clicks a Sound toggle (browser policy + hackathon
// rule); the context is created/resumed ONLY inside that click; every function
// degrades to "no sound" instead of throwing.
//  - Mochi: high, soft triangle blips that bend down at the end ("mrrp")
//  - Player: lower, rounder sine blips

type Voice = "mochi" | "player";
type Listener = () => void;

let enabled = false;
const listeners = new Set<Listener>();
const active = new Set<() => void>(); // cancel fns of in-flight speech

function emit() {
  listeners.forEach((l) => l());
}

/** The shared context (only asked for while Sound is On). */
function ensureCtx(): AudioContext | null {
  try {
    return getAudio()?.ctx ?? null;
  } catch {
    return null;
  }
}

/** One voice at a time: starting any speech first stops whatever is still speaking. */
function stopAllSpeech() {
  [...active].forEach((cancel) => cancel());
}

/** Call from a click/keypress handler only. */
export function setSound(on: boolean) {
  enabled = on;
  setMuted(!on);
  if (on) {
    void resume(); // unlocks the shared engine inside the user's click
  } else {
    [...active].forEach((cancel) => cancel());
  }
  emit();
}

export const getSound = () => enabled;

/** React hook: [isOn, toggle]. Always starts Off. */
export function useSound(): [boolean, () => void] {
  const on = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => enabled,
    () => false,
  );
  return [on, () => setSound(!enabled)];
}

// ---- quest and world sounds (Jemin's sfx): all are no-ops while Sound is Off ----
const LETTER_INDEX: Record<string, number> = { H: 0, O: 1, M: 2, E: 3 };
export const playLetterNote = (letter: string) => enabled && musicBoxNote(LETTER_INDEX[letter] ?? 0);
export const playChord = () => enabled && musicBoxChord(); // all four letters
export const playMelody = () => enabled && musicBoxMelody(); // the finale lullaby
export const playThunk = () => enabled && stampThunk(); // wax-seal door
export const playBell = () => enabled && bellDing(); // café counter bell
export const playRustle = () => enabled && paperRustle(); // paper pickup
export const playPurr = (seconds = 1.6) => (enabled ? purr(seconds) : null); // petting Mochi
const CFG: Record<Voice, { base: number; wave: OscillatorType; step: number }> = {
  mochi: { base: 640, wave: "triangle", step: 0.058 },
  player: { base: 300, wave: "sine", step: 0.062 },
};

/** How long a line "takes" in seconds (same with or without sound, so captions pace evenly). */
export function speechSeconds(text: string, voice: Voice): number {
  return Math.max(1.4, plan(text, voice).total + 0.4);
}

function plan(text: string, voice: Voice) {
  const { base, step } = CFG[voice];
  const blips: { t: number; f: number }[] = [];
  let t = 0;
  for (const ch of [...text]) {
    if (/[\p{L}\p{N}]/u.test(ch)) {
      const code = ch.toLowerCase().charCodeAt(0);
      blips.push({ t, f: base * Math.pow(2, ((code % 9) - 4) / 30) }); // about Â±10% pitch wobble
      t += step;
    } else if (/[,;:]/.test(ch)) t += step * 2;
    else if (/[.!?â€¦]/.test(ch)) t += step * 4;
    else if (ch === " ") t += step * 0.6;
  }
  if (text.trim().endsWith("?")) {
    // rising question
    for (let k = 1; k <= 5 && k <= blips.length; k++) blips[blips.length - k].f *= 1 + 0.05 * (6 - k);
  }
  return { blips, total: t };
}

/**
 * Play a recorded/synthesised clip (base64). Like speakBlips it returns
 * { done, cancel } and always settles, even if playback is blocked or fails.
 * Only call it while Sound is On.
 */
export function playClip(base64: string, mime: string): { done: Promise<void>; cancel: () => void } {
  let finish: () => void = () => {};
  const done = new Promise<void>((res) => (finish = res));
  let url = "";
  let audio: HTMLAudioElement | null = null;
  let safety: ReturnType<typeof setTimeout> | undefined;
  stopAllSpeech();

  const cancel = () => {
    if (safety) clearTimeout(safety);
    try {
      audio?.pause();
    } catch {
      /* ignore */
    }
    if (url) URL.revokeObjectURL(url);
    url = "";
    active.delete(cancel);
    finish();
  };

  try {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    audio = new Audio(url);
    audio.volume = 0.9;
    audio.onended = cancel;
    audio.onerror = cancel;
    active.add(cancel);
    safety = setTimeout(cancel, 20_000); // never hang the conversation
    audio.play().catch(cancel); // autoplay blocked or decode error: captions carry on
  } catch {
    cancel();
  }
  return { done, cancel };
}

/**
 * Play a pre-recorded clip from a URL. Like playClip it returns { done, cancel }; if the
 * file cannot be loaded or played, `onFail` runs instead (the caller falls back to blips)
 * and `done` is left pending. Only call it while Sound is On.
 */
export function playUrl(url: string, onFail: () => void): { done: Promise<void>; cancel: () => void } {
  let finish: () => void = () => {};
  const done = new Promise<void>((res) => (finish = res));
  let audio: HTMLAudioElement | null = null;
  let safety: ReturnType<typeof setTimeout> | undefined;
  let settled = false;
  stopAllSpeech();

  const stop = () => {
    settled = true;
    if (safety) clearTimeout(safety);
    try {
      audio?.pause();
    } catch {
      /* ignore */
    }
    active.delete(cancel);
  };
  const cancel = () => {
    if (settled) return;
    stop();
    finish();
  };
  const fail = () => {
    if (settled) return;
    stop();
    onFail();
  };

  try {
    audio = new Audio(url);
    audio.volume = 0.9;
    audio.onended = cancel;
    audio.onerror = fail;
    active.add(cancel);
    safety = setTimeout(cancel, 20_000); // never hang the conversation
    audio.play().catch(fail);
  } catch {
    fail();
  }
  return { done, cancel };
}

/**
 * Speak a line as blips. Returns { done, cancel }. With sound off (or no
 * AudioContext) nothing is played but `done` still resolves after the same
 * duration, so the conversation keeps its rhythm.
 */
export function speakBlips(text: string, voice: Voice): { done: Promise<void>; cancel: () => void } {
  const { blips, total } = plan(text, voice);
  stopAllSpeech();
  const c = enabled ? ensureCtx() : null;
  const nodes: OscillatorNode[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let finish: () => void = () => {};
  const done = new Promise<void>((res) => (finish = res));

  const cancel = () => {
    if (timer) clearTimeout(timer);
    nodes.forEach((o) => {
      try {
        o.stop();
      } catch {
        /* already stopped */
      }
    });
    active.delete(cancel);
    finish();
  };

  if (c) {
    try {
      if (c.state === "suspended") c.resume().catch(() => {});
      const out = c.createGain();
      out.gain.value = 0.13; // quiet by design
      out.connect(c.destination);
      const t0 = c.currentTime + 0.03;
      blips.forEach((b, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        const last = i === blips.length - 1;
        const len = last && voice === "mochi" ? 0.16 : 0.045;
        o.type = CFG[voice].wave;
        o.frequency.setValueAtTime(b.f, t0 + b.t);
        if (last && voice === "mochi") o.frequency.exponentialRampToValueAtTime(b.f * 0.68, t0 + b.t + len); // "mrrp" bend
        g.gain.setValueAtTime(0.0001, t0 + b.t);
        g.gain.exponentialRampToValueAtTime(1, t0 + b.t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + b.t + len);
        o.connect(g).connect(out);
        o.start(t0 + b.t);
        o.stop(t0 + b.t + len + 0.02);
        nodes.push(o);
      });
    } catch {
      /* no sound, captions still work */
    }
  }

  active.add(cancel);
  timer = setTimeout(() => {
    active.delete(cancel);
    finish();
  }, Math.max(1400, (total + 0.4) * 1000));

  return { done, cancel };
}
