"use client";

import { useEffect } from "react";
import { useSound } from "../lib/audio";
import { startMusic, stopMusic, useMusicPref } from "../lib/audio/music";
import type { TimeOfDay } from "../lib/visits";

// Background music for the world and Story mode. It plays only while Sound is On
// and the "Background music" switch is on, follows the time of day, and stops when
// the overlay closes or the tab is hidden.
export default function MusicPlayer({ tod }: { tod: TimeOfDay }) {
  const [sound] = useSound();
  const [wanted] = useMusicPref();

  useEffect(() => {
    if (!sound || !wanted) {
      stopMusic();
      return;
    }
    const sync = () => (document.visibilityState === "visible" ? startMusic(tod) : stopMusic(0.4));
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      stopMusic();
    };
  }, [sound, wanted, tod]);

  return null;
}
