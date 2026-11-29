"use client";

import { useSyncExternalStore } from "react";
import { getAudio } from "./sfx";

// Background music, made in code (Web Audio, no files, nothing to license):
//   day    - a bright, bouncy music-box tune in C major with a light shaker
//   sunset - slower and warmer, in F major, with a dreamy echo
//   night  - a sparse minor lullaby with a soft pad, a long echo and a few crickets
// It shares Jemin's AudioContext (lib/audio/sfx), so it is silent until the visitor
// turns Sound On, obeys the mute, and sits under Mochi's voice (duckMusic).

export type Mood = "day" | "sunset" | "night";

// ---------------------------------------------------------------- notes
const BASE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (name: string) => {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) return 440;
  const midi = 12 * (Number(m[3]) + 1) + BASE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
};

type Track = {
  bpm: number;
  level: number; // loudness of the whole track
  chords: string[][]; // pad notes, one chord per bar
  bass: string[]; // one root per bar
  melody: (string | null)[][]; // eight steps (eighth notes) per bar
  bassOnThree?: boolean; // a second bass note on beat three
  shaker?: boolean;
  crickets?: boolean;
  echo?: { time: number; feedback: number; wet: number };
  tine: number; // melody volume
  pad: number; // pad volume
  bassVol: number;
};

const TRACKS: Record<Mood, Track> = {
  day: {
    bpm: 100,
    level: 0.5,
    chords: [
      ["C3", "E3", "G3"],
      ["A2", "C3", "E3"],
      ["F2", "A2", "C3"],
      ["G2", "B2", "D3"],
      ["C3", "E3", "G3"],
      ["A2", "C3", "E3"],
      ["F2", "A2", "C3"],
      ["G2", "B2", "D3"],
    ],
    bass: ["C2", "A1", "F2", "G2", "C2", "A1", "F2", "G2"],
    bassOnThree: true,
    melody: [
      ["E5", null, "G5", null, "A5", "G5", "E5", null],
      ["C6", null, "A5", null, "G5", null, "E5", null],
      ["A5", null, "G5", "E5", null, "D5", "E5", null],
      ["G5", null, "E5", null, "D5", null, null, null],
      ["G5", null, "A5", "G5", "E5", null, "G5", null],
      ["A5", null, "C6", null, "A5", "G5", null, "E5"],
      ["D5", null, "E5", "G5", "A5", null, "G5", null],
      ["E5", null, "D5", null, "C5", null, null, null],
    ],
    shaker: true,
    tine: 0.2,
    pad: 0.035,
    bassVol: 0.16,
  },
  sunset: {
    bpm: 72,
    level: 0.46,
    chords: [
      ["F3", "A3", "C4", "E4"],
      ["D3", "F3", "A3", "C4"],
      ["Bb2", "D3", "F3", "A3"],
      ["C3", "E3", "G3", "Bb3"],
      ["F3", "A3", "C4", "E4"],
      ["D3", "F3", "A3", "C4"],
      ["Bb2", "D3", "F3", "A3"],
      ["C3", "E3", "G3", "Bb3"],
    ],
    bass: ["F2", "D2", "Bb1", "C2", "F2", "D2", "Bb1", "C2"],
    melody: [
      ["A5", null, null, null, "C6", null, "A5", null],
      ["D6", null, "C6", null, "A5", null, null, null],
      ["G5", null, "A5", null, "C6", null, null, null],
      ["A5", null, "G5", null, "F5", null, null, null],
      ["C6", null, "A5", null, "F5", null, "A5", null],
      ["F5", null, "A5", null, "D6", null, "C6", null],
      ["A5", null, "G5", null, "A5", null, "C6", null],
      ["G5", null, null, null, "F5", null, null, null],
    ],
    echo: { time: 0.625, feedback: 0.38, wet: 0.35 },
    tine: 0.18,
    pad: 0.045,
    bassVol: 0.14,
  },
  night: {
    bpm: 56,
    level: 0.4,
    chords: [
      ["A2", "E3", "A3", "C4"],
      ["F2", "C3", "F3", "A3"],
      ["C3", "G3", "C4", "E4"],
      ["G2", "D3", "G3", "B3"],
    ],
    bass: ["A1", "F1", "C2", "G1"],
    melody: [
      ["E6", null, null, "C6", null, null, "A5", null],
      ["A5", null, null, "C6", null, null, null, null],
      ["E6", null, null, "D6", null, null, "C6", null],
      ["D6", null, null, "B5", null, null, null, null],
    ],
    crickets: true,
    echo: { time: 0.75, feedback: 0.45, wet: 0.45 },
    tine: 0.16,
    pad: 0.05,
    bassVol: 0.12,
  },
};

// ---------------------------------------------------------------- preference
// "Background music" switch (default on). Music still needs Sound On.
const PREF_KEY = "kk.music";
let pref = true;
let prefLoaded = false;
const prefListeners = new Set<() => void>();

function loadPref() {
  if (prefLoaded || typeof window === "undefined") return;
  prefLoaded = true;
  try {
    pref = localStorage.getItem(PREF_KEY) !== "0";
  } catch {
    /* private mode: default on for this page */
  }
}

export function setMusicPref(on: boolean) {
  loadPref();
  pref = on;
  try {
    localStorage.setItem(PREF_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  prefListeners.forEach((l) => l());
}

export function useMusicPref(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(
    (cb) => {
      prefListeners.add(cb);
      return () => prefListeners.delete(cb);
    },
    () => {
      loadPref();
      return pref;
    },
    () => true,
  );
  return [on, setMusicPref];
}

// ---------------------------------------------------------------- player
type Running = {
  mood: Mood;
  bus: GainNode;
  timer: ReturnType<typeof setInterval>;
  disconnect: () => void;
};

let running: Running | null = null;
let ducked = false;

const FLOOR = 0.0001;

function levelFor(mood: Mood) {
  return TRACKS[mood].level * (ducked ? 0.3 : 1);
}

/** Lower the music while Mochi (or the visitor) is speaking. */
export function duckMusic(on: boolean) {
  ducked = on;
  const e = getAudio();
  if (running && e) running.bus.gain.setTargetAtTime(levelFor(running.mood), e.ctx.currentTime, 0.2);
}

export function stopMusic(fade = 1.2) {
  const r = running;
  const e = getAudio();
  running = null;
  if (!r) return;
  clearInterval(r.timer);
  if (e) {
    const t = e.ctx.currentTime;
    r.bus.gain.cancelScheduledValues(t);
    r.bus.gain.setValueAtTime(r.bus.gain.value, t);
    r.bus.gain.linearRampToValueAtTime(0, t + fade);
  }
  setTimeout(r.disconnect, (fade + 0.3) * 1000);
}

/** Start (or keep playing) the music for this time of day. Only call while Sound is On. */
export function startMusic(mood: Mood) {
  loadPref();
  if (!pref) return;
  if (running?.mood === mood) return;
  if (running) stopMusic(0.3);
  const e = getAudio();
  if (!e) return;
  const c = e.ctx;
  const tr = TRACKS[mood];

  // bus: everything -> bus -> master (plus a little shared reverb)
  const bus = c.createGain();
  bus.gain.value = FLOOR;
  bus.connect(e.master);
  const send = c.createGain();
  send.gain.value = 0.22;
  bus.connect(send);
  send.connect(e.reverbIn);
  const nodes: AudioNode[] = [bus, send];

  // the melody goes through an echo when the track has one
  const melodyIn = c.createGain();
  melodyIn.connect(bus);
  nodes.push(melodyIn);
  if (tr.echo) {
    const delay = c.createDelay(2);
    delay.delayTime.value = tr.echo.time;
    const fb = c.createGain();
    fb.gain.value = tr.echo.feedback;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    const wet = c.createGain();
    wet.gain.value = tr.echo.wet;
    melodyIn.connect(delay);
    delay.connect(lp);
    lp.connect(fb);
    fb.connect(delay);
    lp.connect(wet);
    wet.connect(bus);
    nodes.push(delay, fb, lp, wet);
  }

  const stepDur = 60 / tr.bpm / 2; // an eighth note
  const bars = tr.chords.length;
  let step = 0;
  let next = c.currentTime + 0.15;

  const osc = (type: OscillatorType, freq: number, t: number, dur: number) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.start(t);
    o.stop(t + dur);
    return o;
  };

  // a music-box tine: a sine with two quiet overtones that die away quickly
  const tine = (freq: number, t: number, vol: number) => {
    for (const p of [
      { m: 1, a: 1, d: 1.5 },
      { m: 3, a: 0.2, d: 0.6 },
      { m: 4, a: 0.09, d: 0.35 },
    ]) {
      const o = osc("sine", freq * p.m, t, p.d + 0.1);
      o.detune.value = (Math.random() - 0.5) * 12;
      const g = c.createGain();
      g.gain.setValueAtTime(FLOOR, t);
      g.gain.linearRampToValueAtTime(vol * p.a, t + 0.004);
      g.gain.exponentialRampToValueAtTime(FLOOR, t + p.d);
      o.connect(g);
      g.connect(melodyIn);
    }
  };

  // a soft pad: two slightly detuned triangles per note under a low-pass filter
  const pad = (notes: string[], t: number, dur: number) => {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1000;
    const g = c.createGain();
    g.gain.setValueAtTime(FLOOR, t);
    g.gain.linearRampToValueAtTime(tr.pad, t + Math.min(0.9, dur * 0.25));
    g.gain.setValueAtTime(tr.pad, t + dur - 0.9);
    g.gain.linearRampToValueAtTime(FLOOR, t + dur + 0.5);
    lp.connect(g);
    g.connect(bus);
    for (const n of notes) {
      for (const det of [-6, 6]) {
        const o = osc("triangle", hz(n), t, dur + 0.6);
        o.detune.value = det;
        o.connect(lp);
      }
    }
  };

  const bassNote = (name: string, t: number) => {
    const o = osc("sine", hz(name), t, 1.4);
    const g = c.createGain();
    g.gain.setValueAtTime(FLOOR, t);
    g.gain.linearRampToValueAtTime(tr.bassVol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(FLOOR, t + 1.2);
    o.connect(g);
    g.connect(bus);
  };

  const shaker = (t: number) => {
    const n = c.createBufferSource();
    n.buffer = e.white;
    n.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 7000;
    bp.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(FLOOR, t);
    g.gain.linearRampToValueAtTime(0.03, t + 0.004);
    g.gain.exponentialRampToValueAtTime(FLOOR, t + 0.07);
    n.connect(bp);
    bp.connect(g);
    g.connect(bus);
    n.start(t, Math.random());
    n.stop(t + 0.09);
  };

  // a cricket chirp: a few very short, high pulses
  const cricket = (t: number) => {
    const pulses = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < pulses; i++) {
      const at = t + i * 0.055;
      const o = osc("sine", 4200 + Math.random() * 200, at, 0.05);
      const g = c.createGain();
      g.gain.setValueAtTime(FLOOR, at);
      g.gain.linearRampToValueAtTime(0.012, at + 0.01);
      g.gain.exponentialRampToValueAtTime(FLOOR, at + 0.04);
      o.connect(g);
      g.connect(bus);
    }
  };

  const schedule = (n: number, t: number) => {
    const bar = Math.floor(n / 8) % bars;
    const i = n % 8;
    const jitter = (Math.random() - 0.5) * 0.012; // a little human feel
    if (i === 0) {
      pad(tr.chords[bar], t, stepDur * 8);
      bassNote(tr.bass[bar], t);
    }
    if (i === 4 && tr.bassOnThree) bassNote(tr.bass[bar], t);
    const note = tr.melody[bar % tr.melody.length][i];
    if (note && Math.random() < 0.94) tine(hz(note), t + jitter, tr.tine * (0.85 + Math.random() * 0.3));
    if (tr.shaker && i % 2 === 1) shaker(t);
    if (tr.crickets && Math.random() < 0.07) cricket(t + Math.random() * stepDur);
  };

  const timer = setInterval(() => {
    // keep about half a second scheduled ahead (a hidden tab can run this late, so catch up in bounds)
    if (next < c.currentTime - 1) next = c.currentTime + 0.1;
    while (next < c.currentTime + 0.5) {
      schedule(step, next);
      next += stepDur;
      step++;
    }
  }, 120);

  running = {
    mood,
    bus,
    timer,
    disconnect: () => nodes.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        /* already gone */
      }
    }),
  };
  bus.gain.setValueAtTime(FLOOR, c.currentTime);
  bus.gain.linearRampToValueAtTime(levelFor(mood), c.currentTime + 3); // a slow fade in
}
