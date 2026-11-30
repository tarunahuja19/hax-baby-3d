"use client";

import { useEffect } from "react";
import { useSound } from "../lib/audio";
import { playSample, setAmbience } from "../lib/samples";

/** The walk's recorded sounds that are not tied to one object: button clicks and the breeze. */
export default function WalkSounds() {
  const [on] = useSound();
  useEffect(() => {
    setAmbience(on);
    return () => setAmbience(false);
  }, [on]);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("button, a")) playSample("click", { volume: 0.5 });
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
  return null;
}
