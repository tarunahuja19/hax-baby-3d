"use client";

import { useSound } from "../lib/audio";
import { tr, useLang } from "../lib/i18n";

// Visible mute toggle. Sound is Off on every visit until this is clicked.
// The speaker-in-a-postage-stamp art is decorative; the label is real text
// (visible on the card, screen-reader-only in the compact assistant bar).
export default function SoundToggle({ className = "btn secondary", compact = false }: { className?: string; compact?: boolean }) {
  const [on, toggle] = useSound();
  const lang = useLang();
  const label = tr(on ? "sound.on" : "sound.off", {}, lang);
  return (
    <button
      type="button"
      className={`${className} icon-btn${compact ? " compact" : ""}`}
      aria-pressed={on}
      title={compact ? label : undefined}
      onClick={toggle}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/assets/ui/sound-${on ? "on" : "off"}.svg`} alt="" width={26} height={26} draggable={false} />
      {compact ? <span className="sr-only">{label}</span> : label}
    </button>
  );
}
