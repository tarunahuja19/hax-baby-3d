"use client";

import { useSyncExternalStore } from "react";
import type { Emotion, GameEvent, Letter } from "../contracts/types";
import { playChord, playLetterNote, playMelody, playRustle, playThunk } from "./audio";
import { playSample } from "./samples";

// The H-O-M-E quest as a tiny external store. The 3D scene (inside R3F's own
// React root) and the HTML layer (HUD, captions, screen-reader list) both use
// it, so nothing has to cross React roots. The scene reads it imperatively in
// useFrame; the HUD uses the useQuest() hook.
//
// Each letter sits at a spot that teaches one cause of a 404.

export type SpotId = "garden" | "moving" | "bridge" | "cushion";
export type Spot = { id: SpotId; letter: Letter; name: string; x: number; z: number };

export const SPOTS: Spot[] = [
  { id: "garden", letter: "H", name: "Typo Garden", x: -9, z: -1 },
  { id: "moving", letter: "O", name: "Moving Day", x: 9, z: -4 },
  { id: "bridge", letter: "M", name: "Snapped-String Bridge", x: -8.5, z: -8.5 },
  { id: "cushion", letter: "E", name: "The Empty Cushion", x: 8.5, z: -9 },
];

export type Stage = "quest" | "popup" | "door" | "open";
export type QuestState = {
  found: Letter[];
  near: SpotId | null;
  stage: Stage;
  lotZ: number;
  /** Bumps every time a letter is collected so the scene can fire confetti. */
  burst: { x: number; z: number; n: number } | null;
  /** How Mochi feels right now (drives which drawing of her the world shows). */
  mochi: Emotion;
  /** Night visit only: the street lamps the visitor lights for Mochi. */
  lamps: boolean[];
  lampPos: { x: number; z: number }[];
  nearLamp: number | null;
  /** The visitor went through the door: the screen is fading out to the home page. */
  leaving: boolean;
};

const fresh = (): QuestState => ({
  found: [],
  near: null,
  stage: "quest",
  lotZ: -10,
  burst: null,
  mochi: "calm",
  lamps: [],
  lampPos: [],
  nearLamp: null,
  leaving: false,
});
const SERVER_STATE = fresh();
let state = fresh();
const subs = new Set<() => void>();
const eventSubs = new Set<(e: GameEvent) => void>();
let timers: ReturnType<typeof setTimeout>[] = [];

function set(p: Partial<QuestState>) {
  state = { ...state, ...p };
  subs.forEach((f) => f());
}
const after = (ms: number, fn: () => void) => {
  timers.push(setTimeout(fn, ms));
};

export const getQuest = () => state;
const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => subs.delete(cb);
};
export const useQuest = () => useSyncExternalStore(subscribe, getQuest, () => SERVER_STATE);

/** Dialogue (and anything else) listens for what happens in the world. */
export function onQuestEvent(fn: (e: GameEvent) => void) {
  eventSubs.add(fn);
  return () => {
    eventSubs.delete(fn);
  };
}
export const emitQuest = (e: GameEvent) => eventSubs.forEach((f) => f(e));

/** Where the player is (written by the controller every frame; no re-render). */
export const player = { x: 0, z: 3, moving: false, /** tiptoeing (Shift): shy critters allow it */ sneak: false, /** which way the visitor faces (radians, 0 = looking along -z) */ yaw: 0 };
/** Auto-walk target ("Where next?"); the controller moves toward it and clears it. */
export const walkTarget: {
  current: { x: number; z: number; r: number; /** turn to look at this point on arrival */ face?: { x: number; z: number } } | null;
} = { current: null };

export function resetQuest() {
  timers.forEach(clearTimeout);
  timers = [];
  walkTarget.current = null;
  state = fresh();
  subs.forEach((f) => f());
}

/** Confetti at a spot in the world (used for the big prizes). */
export function celebrate(x: number, z: number) {
  set({ burst: { x, z, n: (state.burst?.n ?? 0) + 1 } });
}
export function setLotZ(z: number) {
  if (Math.abs(state.lotZ - z) > 0.001) set({ lotZ: z });
}
export function setMochiEmotion(e: Emotion) {
  if (state.mochi !== e) set({ mochi: e });
}
/** The scene tells the store where the street lamps stand (night visits). */
export function setLamps(pos: { x: number; z: number }[]) {
  const same =
    pos.length === state.lampPos.length && pos.every((p, i) => p.x === state.lampPos[i].x && p.z === state.lampPos[i].z);
  if (!same) set({ lampPos: pos, lamps: pos.map(() => false), nearLamp: null });
}
export function setNearLamp(i: number | null) {
  if (state.nearLamp !== i) set({ nearLamp: i });
}
/** Light one lamp for sleepy Mochi: a music-box note per lamp, and she reacts. */
export function lightLamp(i: number) {
  if (i < 0 || i >= state.lamps.length || state.lamps[i]) return;
  const lamps = state.lamps.map((on, k) => on || k === i);
  const lit = lamps.filter(Boolean).length;
  set({ lamps, nearLamp: null });
  playLetterNote("HOME"[Math.min(lit, 4) - 1]);
  emitQuest({ type: "lampLit", lit, total: lamps.length, allLit: lit === lamps.length });
}
export function walkToLamp(i: number) {
  const p = state.lampPos[i];
  if (p) walkTarget.current = { x: p.x, z: p.z, r: 1.8 };
}

export function setNear(id: SpotId | null) {
  if (state.near !== id) set({ near: id });
}

export function collect(id: SpotId) {
  const spot = SPOTS.find((s) => s.id === id);
  if (!spot || state.found.includes(spot.letter) || state.stage !== "quest") return;
  const found = [...state.found, spot.letter];
  set({ found, near: null, burst: { x: spot.x, z: spot.z, n: (state.burst?.n ?? 0) + 1 } });
  playRustle(); // the paper envelope
  playLetterNote(spot.letter);
  playSample("chime", { volume: 0.45, rate: 1 + found.length * 0.06 });
  emitQuest({ type: "letterFound", letter: spot.letter, lettersFound: found.length });
  if (found.length === SPOTS.length) {
    after(900, () => {
      playChord(); // all four notes together
      emitQuest({ type: "allLetters" });
      set({ stage: "popup" });
      after(1800, () => {
        playMelody(); // the little house is up: lullaby
        emitQuest({ type: "finale" });
        set({ stage: "door" });
        playSample("meow", { volume: 0.6 });
        walkToLot(); // the ending: Mochi takes you straight to the new house's door
      });
    });
  } else {
    // a short game: Mochi leads on to the next letter by herself (any key or drag takes over)
    after(1400, () => {
      if (state.stage === "quest" && !walkTarget.current) walkToNext();
    });
  }
}

export function openDoor() {
  if (state.stage !== "door") return;
  set({ stage: "open" });
  playThunk();
  emitQuest({ type: "doorOpen" });
}

/**
 * Walk through the door: the screen fades to the café's cream and the real home page loads.
 * (With reduced motion there is no fade, just a very short pause.)
 */
export function goHome(reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) {
  if (state.leaving) return;
  set({ leaving: true });
  // the walk usually runs in a frame on the error page: take the whole window home
  setTimeout(() => {
    try {
      (window.top ?? window).location.assign("/");
    } catch {
      window.location.assign("/");
    }
  }, reduced ? 120 : 900);
}

/** "Where next?": walk to the nearest unfound spot, or to the empty lot at the end. */
export function walkToNext() {
  if (state.stage !== "quest") {
    walkToLot();
    return;
  }
  const left = SPOTS.filter((s) => !state.found.includes(s.letter));
  if (!left.length) return;
  left.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
  walkTarget.current = { x: left[0].x, z: left[0].z, r: 1.7 };
}
export function walkToSpot(id: SpotId) {
  const s = SPOTS.find((x) => x.id === id);
  if (s) walkTarget.current = { x: s.x, z: s.z, r: 1.7 };
}
export function walkToLot() {
  // stand in front of the facade, far enough back that the door, window and
  // cat are all in view, and turn to face the house
  const ready = state.stage === "door" || state.stage === "open";
  walkTarget.current = ready
    ? { x: 0.8, z: state.lotZ + 3.3, r: 0.7, face: { x: 0.8, z: state.lotZ } } // at the door: stepping up to it takes you home
    : { x: 0, z: state.lotZ + 5.5, r: 0.7, face: { x: 0, z: state.lotZ } };
}
