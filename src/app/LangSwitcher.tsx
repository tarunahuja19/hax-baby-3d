"use client";

import { useEffect, useState } from "react";
import { LANGS, setLang, tr, useLang } from "../lib/i18n";

// Three postage-stamp buttons (Jemin's ui/lang-stamp.svg) with real text on them.
// Hidden until the page has loaded, so a visitor without JavaScript never sees
// buttons that cannot work.
export default function LangSwitcher({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;

  return (
    <div className={`lang-switch${compact ? " compact" : ""}`} role="group" aria-label={tr("lang.label", {}, lang)}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          className="lang-stamp"
          aria-pressed={lang === l.id}
          aria-label={l.name}
          onClick={() => setLang(l.id)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/ui/lang-stamp.svg" alt="" draggable={false} />
          <span aria-hidden="true">{l.label}</span>
        </button>
      ))}
    </div>
  );
}
