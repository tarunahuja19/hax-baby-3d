"use client";

import { useSound } from "../lib/audio";
import { tr, useLang } from "../lib/i18n";

// Visible mute toggle. Sound is Off on every visit until this is clicked.
// The speaker-in-a-postage-stamp art is decorative; the label is real text.
export default function SoundToggle({ className = "btn secondary" }: { className?: string }) {
  const [on, toggle] = useSound();
  const lang = useLang();
  return (
    <button type="button" className={`${className} icon-btn`} aria-pressed={on} onClick={toggle}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/assets/ui/sound-${on ? "on" : "off"}.svg`} alt="" width={26} height={26} draggable={false} />
      {tr(on ? "sound.on" : "sound.off", {}, lang)}
    </button>
  );
}
