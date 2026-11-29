/**
 * Kettle & Kitten - procedural sound effects.
 *
 * 100% Web Audio synthesis: no audio files, no dependencies.
 *
 * Rules this module follows:
 *  - Silent by default. Nothing is created at import time and no AudioContext
 *    exists until `resume()` is called, which MUST happen inside a user click
 *    (or other user gesture). Until then every sound function is a no-op.
 *  - SSR-safe: every browser access is guarded by `typeof window`.
 *  - When muted, sound functions return immediately and schedule nothing.
 *
 * Usage:
 *   button.onclick = () => { void resume(); bellDing(); };
 */

export interface SfxOptions {
  /** Stereo position, -1 (left) .. 1 (right). Default 0 (centre). */
  pan?: number;
  /** Per-call gain multiplier, 0..2. Default 1. */
  volume?: number;
}

export interface StopHandle {
  /** Fade out and stop early. Safe to call more than once. */
  stop(): void;
}

export interface AudioEngine {
  ctx: AudioContext;
  /** Master gain (volume / mute). Everything ends up here. */
  master: GainNode;
  /** Send bus into the shared short reverb. */
  reverbIn: GainNode;
  /** Cached 2 s white-noise loop buffer. */
  white: AudioBuffer;
  /** Cached 4 s brown-noise loop buffer. */
  brown: AudioBuffer;
}

const DEFAULT_VOLUME = 0.5;

let engine: AudioEngine | null = null;
let unlocked = false;
let muted = false;
let volume = DEFAULT_VOLUME;

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

function makeNoiseBuffer(ctx: AudioContext, seconds: number, brown: boolean): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  if (!brown) {
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  // Leaky-integrated white noise = brown-ish noise (stationary, rumbly).
  let last = 0;
  let peak = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.985 + (Math.random() * 2 - 1) * 0.1;
    d[i] = last;
    const a = Math.abs(last);
    if (a > peak) peak = a;
  }
  const g = peak > 0 ? 1 / peak : 1;
  for (let i = 0; i < len; i++) d[i] *= g;
  return buf;
}

/** Short, warm, generated noise impulse (about 1.3 s, darkened tail). */
function makeImpulse(ctx: AudioContext): AudioBuffer {
  const seconds = 1.3;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const decay = Math.pow(1 - t, 3.2);
      // one-pole lowpass whose cutoff falls over time -> soft, dark tail
      const k = 0.55 - 0.4 * t;
      lp += k * ((Math.random() * 2 - 1) - lp);
      d[i] = lp * decay;
    }
  }
  return buf;
}

/**
 * Lazily create the single AudioContext + master chain.
 * Returns null on the server or when Web Audio is unavailable.
 *
 * Prefer calling `resume()` from a click; calling this directly will create
 * the context but sounds stay silent until `resume()` has run.
 */
export function getAudio(): AudioEngine | null {
  if (engine) return engine;
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const AC = w.AudioContext ?? w.webkitAudioContext;
  if (!AC) return null;

  let ctx: AudioContext;
  try {
    ctx = new AC({ latencyHint: 'interactive' });
  } catch {
    return null;
  }

  const master = ctx.createGain();
  master.gain.value = muted ? 0 : volume;

  // Gentle safety limiter so stacked sounds never clip.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 14;
  comp.ratio.value = 4;
  comp.attack.value = 0.006;
  comp.release.value = 0.22;
  master.connect(comp);
  comp.connect(ctx.destination);

  // Shared reverb-ish send: short noise impulse, kept quiet.
  const reverbIn = ctx.createGain();
  reverbIn.gain.value = 1;
  const conv = ctx.createConvolver();
  conv.buffer = makeImpulse(ctx);
  const reverbOut = ctx.createGain();
  reverbOut.gain.value = 3; // ConvolverNode normalizes the impulse quietly; make it up here
  reverbIn.connect(conv);
  conv.connect(reverbOut);
  reverbOut.connect(master);

  engine = {
    ctx,
    master,
    reverbIn,
    white: makeNoiseBuffer(ctx, 2, false),
    brown: makeNoiseBuffer(ctx, 4, true),
  };
  return engine;
}

/**
 * Create (if needed) and resume the AudioContext, and unlock all sounds.
 * Call this synchronously from a click / tap / key handler.
 * Resolves true when audio is running.
 */
export async function resume(): Promise<boolean> {
  const e = getAudio();
  if (!e) return false;
  unlocked = true;
  try {
    if (e.ctx.state !== 'running') await e.ctx.resume();
  } catch {
    /* autoplay policy refused; stay silent */
  }
  return e.ctx.state === 'running';
}

export function setMuted(value: boolean): void {
  muted = value;
  if (engine) {
    engine.master.gain.setTargetAtTime(muted ? 0 : volume, engine.ctx.currentTime, 0.03);
  }
}

export function isMuted(): boolean {
  return muted;
}

/** Master volume, 0..1 (default 0.5). */
export function setVolume(value: number): void {
  volume = clamp(value, 0, 1);
  if (engine && !muted) {
    engine.master.gain.setTargetAtTime(volume, engine.ctx.currentTime, 0.03);
  }
}

export function getVolume(): number {
  return volume;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const FLOOR = 0.0001;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function rand(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

/** Engine if sound is currently allowed, else null. */
function ready(): AudioEngine | null {
  if (muted || !unlocked) return null;
  return getAudio();
}

/**
 * Per-sound output: gain (volume) -> optional panner -> master,
 * plus a reverb send. Nodes are disconnected after `lifetime` seconds.
 */
function makeVoice(e: AudioEngine, opts: SfxOptions | undefined, wet: number, lifetime: number): GainNode {
  const c = e.ctx;
  const nodes: AudioNode[] = [];
  const input = c.createGain();
  input.gain.value = clamp(opts?.volume ?? 1, 0, 2);
  nodes.push(input);

  let tail: AudioNode = input;
  const pan = opts?.pan ?? 0;
  if (pan !== 0 && typeof c.createStereoPanner === 'function') {
    const p = c.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    input.connect(p);
    tail = p;
    nodes.push(p);
  }
  tail.connect(e.master);

  if (wet > 0) {
    const send = c.createGain();
    send.gain.value = wet;
    tail.connect(send);
    send.connect(e.reverbIn);
    nodes.push(send);
  }

  setTimeout(() => {
    for (const n of nodes) {
      try {
        n.disconnect();
      } catch {
        /* already gone */
      }
    }
  }, (lifetime + 0.3) * 1000);

  return input;
}

/** Fast attack, exponential decay envelope on a gain param. */
function envelope(param: AudioParam, t0: number, attack: number, peak: number, decay: number): void {
  param.setValueAtTime(FLOOR, t0);
  param.linearRampToValueAtTime(Math.max(peak, FLOOR * 2), t0 + attack);
  param.exponentialRampToValueAtTime(FLOOR, t0 + attack + decay);
}

function noiseSource(e: AudioEngine, kind: 'white' | 'brown', t0: number, dur: number): AudioBufferSourceNode {
  const src = e.ctx.createBufferSource();
  src.buffer = kind === 'white' ? e.white : e.brown;
  src.loop = true;
  src.start(t0, Math.random() * (src.buffer.duration - 0.05));
  src.stop(t0 + dur);
  return src;
}

function osc(c: AudioContext, type: OscillatorType, freq: number, t0: number, dur: number): OscillatorNode {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.start(t0);
  o.stop(t0 + dur);
  return o;
}

function filter(c: AudioContext, type: BiquadFilterType, freq: number, q = 0.707): BiquadFilterNode {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

/* ------------------------------------------------------------------ */
/* a. Purr                                                             */
/* ------------------------------------------------------------------ */

/**
 * Cat purr: ~25 Hz amplitude-modulated low brown noise, a soft ~50 Hz tone
 * (plus a quiet 100 Hz overtone so small speakers can still hear it), and a
 * breathing cycle of 0.9 s inhale / 0.9 s exhale with a slight pitch change.
 */
export function purr(durationSec = 2.5, opts?: SfxOptions): StopHandle {
  const e = ready();
  if (!e) return { stop() {} };
  const c = e.ctx;
  const dur = Math.max(0.6, durationSec);
  const t0 = c.currentTime + 0.02;
  const end = t0 + dur;
  const out = makeVoice(e, opts, 0.06, dur + 1);

  const breath = c.createGain(); // inhale / exhale loudness + fades
  breath.gain.value = 0;
  breath.connect(out);

  const am = c.createGain(); // the ~25 Hz purr pulse
  am.gain.value = 0.55;
  am.connect(breath);

  const lfo = osc(c, 'sine', 25, t0, dur + 0.05);
  const depth = c.createGain();
  depth.gain.value = 0.45; // gain swings 0.10 .. 1.00
  lfo.connect(depth);
  depth.connect(am.gain);

  const body = noiseSource(e, 'brown', t0, dur + 0.05);
  const bodyHp = filter(c, 'highpass', 35, 0.707); // drop inaudible sub-bass
  const bodyLp = filter(c, 'lowpass', 170, 0.7);
  const bodyGain = c.createGain();
  bodyGain.gain.value = 3.2;
  body.connect(bodyHp);
  bodyHp.connect(bodyLp);
  bodyLp.connect(bodyGain);
  bodyGain.connect(am);

  const air = noiseSource(e, 'white', t0, dur + 0.05);
  const airBp = filter(c, 'bandpass', 300, 0.6);
  const airGain = c.createGain();
  airGain.gain.value = 0.08;
  air.connect(airBp);
  airBp.connect(airGain);
  airGain.connect(am);

  const tone = osc(c, 'sine', 50, t0, dur + 0.05);
  const toneGain = c.createGain();
  toneGain.gain.value = 0.25;
  tone.connect(toneGain);
  toneGain.connect(am);

  const tone2 = osc(c, 'sine', 100, t0, dur + 0.05);
  const tone2Gain = c.createGain();
  tone2Gain.gain.value = 0.14;
  tone2.connect(tone2Gain);
  tone2Gain.connect(am);

  // Breathing: inhale 0.9 s (louder, pitch up), exhale 0.9 s (softer, pitch down).
  const HALF = 0.9;
  const fadeOutStart = end - 0.5;
  const LOW = 0.45;
  const HIGH = 1.0;
  breath.gain.setValueAtTime(0, t0);
  breath.gain.linearRampToValueAtTime(LOW, t0 + 0.25);
  lfo.frequency.setValueAtTime(24, t0);
  tone.frequency.setValueAtTime(48, t0);
  tone2.frequency.setValueAtTime(96, t0);
  let t = t0 + 0.25;
  let inhale = true;
  while (t + HALF < fadeOutStart) {
    t += HALF;
    breath.gain.linearRampToValueAtTime(inhale ? HIGH : LOW, t);
    lfo.frequency.linearRampToValueAtTime(inhale ? 27 : 24, t);
    tone.frequency.linearRampToValueAtTime(inhale ? 53 : 48, t);
    tone2.frequency.linearRampToValueAtTime(inhale ? 106 : 96, t);
    inhale = !inhale;
  }
  breath.gain.linearRampToValueAtTime(0, end);

  let stopped = false;
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      const now = c.currentTime;
      breath.gain.cancelScheduledValues(now);
      breath.gain.setValueAtTime(breath.gain.value, now);
      breath.gain.linearRampToValueAtTime(0, now + 0.25);
      for (const s of [lfo, body, air, tone, tone2]) {
        try {
          s.stop(now + 0.3);
        } catch {
          /* already ended */
        }
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* b. Paper rustle                                                     */
/* ------------------------------------------------------------------ */

/** 3-6 randomized crinkles over ~250 ms, highpassed at 1.5 kHz. */
export function paperRustle(opts?: SfxOptions): void {
  const e = ready();
  if (!e) return;
  const c = e.ctx;
  const t0 = c.currentTime + 0.01;
  const out = makeVoice(e, opts, 0.1, 0.6);
  const n = 3 + Math.floor(Math.random() * 4); // 3..6
  for (let i = 0; i < n; i++) {
    const start = t0 + (i / n) * 0.2 + rand(0, 0.035);
    const len = rand(0.02, 0.06);
    const src = noiseSource(e, 'white', start, len + 0.05);
    const hp = filter(c, 'highpass', 1500, 0.707);
    const bp = filter(c, 'bandpass', rand(2500, 7000), rand(0.8, 1.8));
    const g = c.createGain();
    envelope(g.gain, start, 0.002, rand(0.35, 0.8), len);
    src.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(out);
  }
}

/* ------------------------------------------------------------------ */
/* c. Stamp thunk                                                      */
/* ------------------------------------------------------------------ */

/** Soft rubber-stamp thump: sine 140 -> 55 Hz plus a lowpassed noise click, ~180 ms. */
export function stampThunk(opts?: SfxOptions): void {
  const e = ready();
  if (!e) return;
  const c = e.ctx;
  const t0 = c.currentTime + 0.01;
  const out = makeVoice(e, opts, 0.08, 0.5);

  const body = osc(c, 'sine', 140, t0, 0.25);
  body.frequency.setValueAtTime(140, t0);
  body.frequency.exponentialRampToValueAtTime(55, t0 + 0.12);
  const bodyGain = c.createGain();
  envelope(bodyGain.gain, t0, 0.004, 0.95, 0.18);
  body.connect(bodyGain);
  bodyGain.connect(out);

  const click = noiseSource(e, 'white', t0, 0.08);
  const lp = filter(c, 'lowpass', 900, 0.707);
  const clickGain = c.createGain();
  envelope(clickGain.gain, t0, 0.001, 0.35, 0.03);
  click.connect(lp);
  lp.connect(clickGain);
  clickGain.connect(out);
}

/* ------------------------------------------------------------------ */
/* d. Bell ding                                                        */
/* ------------------------------------------------------------------ */

const BELL_BASE = 1850;
const BELL_RATIOS = [1, 2.76, 5.4, 8.93];
const BELL_AMPS = [0.5, 0.28, 0.14, 0.06];
const BELL_DECAYS = [1.5, 1.2, 0.8, 0.45];

/** Cafe counter service bell: inharmonic partials with a faint detune shimmer. */
export function bellDing(opts?: SfxOptions): void {
  const e = ready();
  if (!e) return;
  const c = e.ctx;
  const t0 = c.currentTime + 0.01;
  const out = makeVoice(e, opts, 0.2, 2.2);

  BELL_RATIOS.forEach((ratio, i) => {
    // two slightly detuned oscillators per partial -> slow beating shimmer
    for (const cents of [-4, 4]) {
      const o = osc(c, 'sine', BELL_BASE * ratio, t0, BELL_DECAYS[i] + 0.1);
      o.detune.value = cents + rand(-1.5, 1.5);
      const g = c.createGain();
      envelope(g.gain, t0, 0.002, BELL_AMPS[i] * 0.5, BELL_DECAYS[i]);
      o.connect(g);
      g.connect(out);
    }
  });

  // tiny metallic strike transient
  const tick = noiseSource(e, 'white', t0, 0.03);
  const hp = filter(c, 'highpass', 5000, 0.707);
  const tg = c.createGain();
  envelope(tg.gain, t0, 0.001, 0.12, 0.008);
  tick.connect(hp);
  hp.connect(tg);
  tg.connect(out);
}

/* ------------------------------------------------------------------ */
/* e. Music box                                                        */
/* ------------------------------------------------------------------ */

/** H, O, M, E -> C6 E6 G6 B6 (a warm Cmaj7). */
const MB_NOTES = [1046.5, 1318.51, 1567.98, 1975.53];
const MB_LOW = 523.25; // C5

/** Pentatonic helpers (C major): C5 D5 E5 G5 A5 C6. */
const P = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5 };
const MB_LULLABY = [P.E5, P.G5, P.A5, P.G5, P.E5, P.G5, P.D5, P.C5];

/** One music-box tine: sine + quieter 3rd and 4th partials, fast attack, ~1.2 s decay. */
function tine(e: AudioEngine, out: AudioNode, freq: number, t: number, vol: number): void {
  const c = e.ctx;
  const partials = [
    { mul: 1, amp: 1, decay: 1.2 },
    { mul: 3, amp: 0.22, decay: 0.6 },
    { mul: 4, amp: 0.1, decay: 0.35 },
  ];
  const wobble = rand(-7, 7); // cents, per note
  for (const p of partials) {
    const o = osc(c, 'sine', freq * p.mul, t, p.decay + 0.1);
    o.detune.setValueAtTime(wobble + 9, t); // tiny "ping" settle
    o.detune.linearRampToValueAtTime(wobble, t + 0.06);
    const g = c.createGain();
    envelope(g.gain, t, 0.002, vol * p.amp, p.decay);
    o.connect(g);
    g.connect(out);
  }
}

/** Single tine. index 0..3 = H,O,M,E (C6 E6 G6 B6); larger indexes wrap up an octave. */
export function musicBoxNote(index: number, opts?: SfxOptions): void {
  const e = ready();
  if (!e) return;
  const i = Math.max(0, Math.floor(index));
  const octave = Math.floor(i / MB_NOTES.length);
  const freq = MB_NOTES[i % MB_NOTES.length] * Math.pow(2, Math.min(octave, 1));
  const out = makeVoice(e, opts, 0.28, 1.6);
  tine(e, out, freq, e.ctx.currentTime + 0.01, 0.4);
}

/** Arpeggiate H-O-M-E, then one low C5 to settle. */
export function musicBoxChord(opts?: SfxOptions): void {
  const e = ready();
  if (!e) return;
  const t0 = e.ctx.currentTime + 0.01;
  const out = makeVoice(e, opts, 0.3, 2.6);
  MB_NOTES.forEach((f, i) => tine(e, out, f, t0 + i * 0.14, 0.34));
  tine(e, out, MB_LOW, t0 + 0.14 * 3 + 0.3, 0.42);
}

/** Short 8-note pentatonic lullaby phrase for the finale. */
export function musicBoxMelody(opts?: SfxOptions): void {
  const e = ready();
  if (!e) return;
  const t0 = e.ctx.currentTime + 0.01;
  const out = makeVoice(e, opts, 0.3, 4.2);
  const step = 0.34;
  MB_LULLABY.forEach((f, i) => {
    const last = i === MB_LULLABY.length - 1;
    tine(e, out, f, t0 + i * step, last ? 0.42 : 0.34);
  });
}

/* ------------------------------------------------------------------ */
/* f. Dialogue blip                                                    */
/* ------------------------------------------------------------------ */

const LETTER = /[\p{L}\p{N}]/u;
const VOWEL = /[aeiouAEIOU]/;

/**
 * Mochi's typing blip, ~45 ms. Silent for spaces and punctuation, except that
 * '?' sounds as a rising blip. Pitch is a per-letter offset plus +-10% jitter.
 */
export function blip(char: string, pitchBase = 520, opts?: SfxOptions): void {
  const ch = char.charAt(0);
  if (!ch) return;
  const question = ch === '?';
  if (!question && !LETTER.test(ch)) return;
  const e = ready();
  if (!e) return;
  const c = e.ctx;
  const t0 = c.currentTime + 0.005;
  const dur = question ? 0.07 : 0.045;
  const out = makeVoice(e, opts, 0.05, dur + 0.2);

  const code = ch.codePointAt(0) ?? 0;
  const f = pitchBase * (1 + ((code % 9) - 4) * 0.025) * rand(0.9, 1.1);
  const o = osc(c, VOWEL.test(ch) ? 'triangle' : 'square', f, t0, dur + 0.02);
  if (question) {
    o.frequency.setValueAtTime(f, t0);
    o.frequency.exponentialRampToValueAtTime(f * 1.5, t0 + dur);
  }
  const lp = filter(c, 'lowpass', 3200, 0.707);
  const g = c.createGain();
  g.gain.setValueAtTime(FLOOR, t0);
  g.gain.linearRampToValueAtTime(0.13, t0 + 0.004);
  g.gain.setValueAtTime(0.13, t0 + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(FLOOR, t0 + dur);
  o.connect(lp);
  lp.connect(g);
  g.connect(out);
}
