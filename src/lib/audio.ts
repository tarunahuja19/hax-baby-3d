"use client";

import { useSyncExternalStore } from "react";

// Procedural blip voices (Animal Crossing / Undertale style), zero audio files.
//  - SILENT until the visitor clicks a Sound toggle (browser policy + hackathon rule)
//  - AudioContext is created/resumed ONLY inside that click
//  - every function degrades to "no sound" instead of throwing
//  - Mochi: high, soft triangle blips that bend down at the end ("mrrp")
//  - Player: lower, rounder sine blips

type Voice = "mochi" | "player";
type Listener = () => void;

let ctx: AudioContext | null = null;
let enabled = false;
const listeners = new Set<Listener>();
const active = new Set<() => void>(); // cancel fns of in-flight speech

function emit() {
  listeners.forEach((l) => l());
}

function ensureCtx(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Call from a click/keypress handler only. */
export function setSound(on: boolean) {
  enabled = on;
  if (on) {
    const c = ensureCtx();
    c?.resume().catch(() => {});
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

// ---- quest sounds: a music-box note per letter; all four make a chord ----
const NOTES: Record<string, number> = { H: 523.25, O: 659.25, M: 783.99, E: 1046.5 }; // C5 E5 G5 C6

function bell(freq: number, delay = 0, level = 1, dur = 1.3) {
  const c = enabled ? ensureCtx() : null;
  if (!c) return;
  try {
    if (c.state === "suspended") c.resume().catch(() => {});
    const t0 = c.currentTime + 0.02 + delay;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.exponentialRampToValueAtTime(0.16 * level, t0 + 0.01);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    out.connect(c.destination);
    [[freq, 1], [freq * 2.01, 0.35]].forEach(([f, g]) => {
      const o = c.createOscillator();
      const og = c.createGain();
      o.type = "sine";
      o.frequency.value = f;
      og.gain.value = g;
      o.connect(og).connect(out);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    });
  } catch {
    /* silent fallback */
  }
}

export function playLetterNote(letter: string) {
  const f = NOTES[letter];
  if (f) bell(f);
}
export function playChord() {
  Object.values(NOTES).forEach((f, i) => bell(f, i * 0.07, 0.7, 2));
}
/** Soft rubber-stamp thunk for the wax-seal door. */
export function playThunk() {
  const c = enabled ? ensureCtx() : null;
  if (!c) return;
  try {
    const t0 = c.currentTime + 0.01;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t0);
    o.frequency.exponentialRampToValueAtTime(55, t0 + 0.14);
    g.gain.setValueAtTime(0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + 0.22);
  } catch {
    /* silent fallback */
  }
}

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
      blips.push({ t, f: base * Math.pow(2, ((code % 9) - 4) / 30) }); // about ±10% pitch wobble
      t += step;
    } else if (/[,;:]/.test(ch)) t += step * 2;
    else if (/[.!?…]/.test(ch)) t += step * 4;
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
 * Speak a line as blips. Returns { done, cancel }. With sound off (or no
 * AudioContext) nothing is played but `done` still resolves after the same
 * duration, so the conversation keeps its rhythm.
 */
export function speakBlips(text: string, voice: Voice): { done: Promise<void>; cancel: () => void } {
  const { blips, total } = plan(text, voice);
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
