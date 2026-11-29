"use client";

import { useSound } from "../lib/audio";

// Visible mute toggle. Sound is Off on every visit until this is clicked.
export default function SoundToggle({ className = "btn secondary" }: { className?: string }) {
  const [on, toggle] = useSound();
  return (
    <button type="button" className={className} aria-pressed={on} onClick={toggle}>
      Sound: {on ? "On" : "Off"}
    </button>
  );
}
