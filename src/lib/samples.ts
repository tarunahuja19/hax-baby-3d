"use client";

// Short recorded sound effects (public/sfx/*.mp3, CC0 / public domain, see README credits). They play
// through the same AudioContext and master gain as the procedural sounds, so the Sound toggle mutes
// them too, and they are silent until the visitor turns Sound on. Reduced motion: no ambience and no
// butterfly flutter (the sounds that only go with movement on screen).

import { getSound } from "./audio";
import { getAudio } from "./audio/sfx";

export type Sample = "step-1" | "step-2" | "step-3" | "meow" | "purr" | "click" | "chime" | "flutter" | "ambience";

const cache = new Map<Sample, Promise<AudioBuffer | null>>();
const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function load(name: Sample): Promise<AudioBuffer | null> {
  let p = cache.get(name);
  if (!p) {
    const ctx = getAudio()?.ctx;
    if (!ctx) return Promise.resolve(null);
    p = fetch(`/sfx/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => ctx.decodeAudioData(b))
      .catch(() => null);
    cache.set(name, p);
  }
  return p;
}

/** Plays a sample once (no-op while Sound is off). */
export function playSample(name: Sample, opts: { volume?: number; rate?: number; pan?: number } = {}) {
  if (!getSound()) return;
  if (reduced() && (name === "flutter" || name === "ambience")) return;
  const eng = getAudio();
  if (!eng) return;
  void load(name).then((buf) => {
    if (!buf || !getSound()) return;
    const src = eng.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = opts.rate ?? 1;
    const g = eng.ctx.createGain();
    g.gain.value = opts.volume ?? 1;
    const pan = eng.ctx.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, opts.pan ?? 0));
    src.connect(g).connect(pan).connect(eng.master);
    src.start();
  });
}

let step = 0;
/** One footstep, a different recording each time, slightly varied. */
export function playStep(soft = false) {
  step = (step + 1 + Math.floor(Math.random() * 2)) % 3;
  playSample(`step-${step + 1}` as Sample, { volume: soft ? 0.18 : 0.32, rate: 0.92 + Math.random() * 0.16 });
}

// ---- a quiet loop of breeze and birds while the walk is open and Sound is on ----
let amb: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
export function setAmbience(on: boolean) {
  const eng = getAudio();
  if (!on || !getSound() || reduced() || !eng) {
    if (amb) {
      const a = amb;
      amb = null;
      a.gain.gain.setTargetAtTime(0, a.src.context.currentTime, 0.4);
      setTimeout(() => a.src.stop(), 2000);
    }
    return;
  }
  if (amb) return;
  void load("ambience").then((buf) => {
    if (!buf || amb || !getSound()) return;
    const src = eng.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = eng.ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.12, eng.ctx.currentTime, 1);
    src.connect(gain).connect(eng.master);
    src.start();
    amb = { src, gain };
  });
}
