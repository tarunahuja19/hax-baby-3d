"use client";

import { useSyncExternalStore } from "react";
import { playBell, playChord, playLetterNote, playMelody, playRustle, playThunk } from "./audio";
import { celebrate } from "./quest";
import { playSample } from "./samples";
import type { Pt } from "./sidelogic";

// The Postmaster's round: three optional challenges in the 3D walk, on top of H-O-M-E.
//   1. Hide & seek   - three kittens are tucked away around the island; a warm/cold meter helps
//   2. Shy critters  - six butterflies (two rigged models) that run from a rushing visitor:
//                      tiptoe (Shift) or stand still and they come to you
//   3. Parcel dash   - a timed delivery to three far-apart pads; the clock is fair but not generous
// Like the letter quest it is a tiny external store: the 3D scene writes it, the HUD reads it.

export type ParcelStatus = "idle" | "run" | "done" | "fail";
export type SideState = {
  ready: boolean;
  kittens: (Pt & { fur: string; found: boolean })[];
  crittersCaught: number;
  crittersTotal: number;
  parcel: { status: ParcelStatus; leg: number; legs: number; seconds: number; best: number | null };
  /** where the parcel waits and where it goes (for the map) */
  crate: Pt | null;
  pads: Pt[];
  master: boolean;
  open: boolean; // the log panel is expanded
  toast: { n: number; key: string; vars: Record<string, string | number> } | null;
};

const fresh = (): SideState => ({
  ready: false,
  kittens: [],
  crittersCaught: 0,
  crittersTotal: 6,
  parcel: { status: "idle", leg: 0, legs: 3, seconds: 0, best: readBest() },
  crate: null,
  pads: [],
  master: false,
  open: false, // optional extras: folded away so the main path stays clear
  toast: null,
});

function readBest(): number | null {
  try {
    const v = Number(localStorage.getItem("kk-parcel-best"));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

const SERVER_STATE: SideState = { ...fresh(), crate: null, pads: [], parcel: { status: "idle", leg: 0, legs: 3, seconds: 0, best: null } };
let state = fresh();
const subs = new Set<() => void>();
const set = (p: Partial<SideState>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f());
};
const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => subs.delete(cb);
};
export const getSide = () => state;
export const useSide = () => useSyncExternalStore(subscribe, getSide, () => SERVER_STATE);

/** Things the HUD reads every frame without re-rendering (timer, warmth, where to point the arrow). */
export const live = {
  warm: 0,
  left: 0,
  target: null as Pt | null,
  held: false,
  /** the shy critters that are still free (for the map's radar) */
  critters: [] as Pt[],
};

let toastN = 0;
function toast(key: string, vars: Record<string, string | number> = {}) {
  set({ toast: { n: ++toastN, key, vars } });
}

export function resetSide() {
  const open = state.open; // the panel stays folded or open
  state = { ...fresh(), open };
  live.warm = 0;
  live.left = 0;
  live.target = null;
  live.held = false;
  live.critters.length = 0;
  subs.forEach((f) => f());
}

export function registerSide(kittens: (Pt & { fur: string })[], parcelSeconds: number, crate: Pt, pads: Pt[]) {
  set({ ready: true, kittens: kittens.map((k) => ({ ...k, found: false })), crate, pads, parcel: { ...state.parcel, seconds: parcelSeconds } });
}

export const toggleLog = () => set({ open: !state.open });

// ---- 1. kittens ------------------------------------------------------------------------------------------
export function findKitten(i: number) {
  if (!state.kittens[i] || state.kittens[i].found) return;
  const kittens = state.kittens.map((k, j) => (j === i ? { ...k, found: true } : k));
  const n = kittens.filter((k) => k.found).length;
  set({ kittens });
  playLetterNote("HOME"[(n - 1) % 4]);
  toast(n === kittens.length ? "side.t.kittenAll" : "side.t.kitten", { n });
  check();
}

// ---- 2. critters -----------------------------------------------------------------------------------------
export function catchCritter() {
  if (state.crittersCaught >= state.crittersTotal) return;
  const n = state.crittersCaught + 1;
  set({ crittersCaught: n });
  playBell();
  playSample("chime", { volume: 0.3, rate: 1.2 });
  toast(n === state.crittersTotal ? "side.t.critterAll" : "side.t.critter", { n, total: state.crittersTotal });
  check();
}

// ---- 3. parcel dash --------------------------------------------------------------------------------------
export function startParcel() {
  if (state.parcel.status === "run" || state.parcel.status === "done") return;
  live.left = state.parcel.seconds;
  live.held = true;
  set({ parcel: { ...state.parcel, status: "run", leg: 0 } });
  playRustle();
  toast("side.t.start", { s: state.parcel.seconds });
}
export function deliverLeg() {
  if (state.parcel.status !== "run") return;
  const leg = state.parcel.leg + 1;
  if (leg >= state.parcel.legs) {
    const took = Math.round((state.parcel.seconds - live.left) * 10) / 10;
    const best = state.parcel.best === null || took < state.parcel.best ? took : state.parcel.best;
    try {
      localStorage.setItem("kk-parcel-best", String(best));
    } catch {
      /* private mode */
    }
    live.held = false;
    set({ parcel: { ...state.parcel, status: "done", leg, best } });
    playChord();
    toast("side.t.parcelDone", { s: took });
    check();
  } else {
    set({ parcel: { ...state.parcel, leg } });
    playLetterNote("HOME"[leg % 4]);
    toast("side.t.leg", { leg, legs: state.parcel.legs });
  }
}
export function tickParcel(dt: number) {
  if (state.parcel.status !== "run") return;
  live.left -= dt;
  if (live.left <= 0) {
    live.left = 0;
    live.held = false;
    set({ parcel: { ...state.parcel, status: "fail", leg: 0 } });
    playThunk();
    toast("side.t.fail");
    setTimeout(() => state.parcel.status === "fail" && set({ parcel: { ...state.parcel, status: "idle" } }), 2500); // the parcel is back: try again
  }
}

// ---- the prize -------------------------------------------------------------------------------------------
function check() {
  const done = state.kittens.length > 0 && state.kittens.every((k) => k.found) && state.crittersCaught >= state.crittersTotal && state.parcel.status === "done";
  if (done && !state.master) {
    set({ master: true });
    setTimeout(() => {
      playMelody();
      toast("side.t.master");
      celebrate(0, 3);
    }, 1200);
  }
}
