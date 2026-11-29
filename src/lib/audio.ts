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
