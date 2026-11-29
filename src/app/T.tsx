"use client";

import { tr, useLang } from "../lib/i18n";

// Translated text for server-rendered pages: the server (and a visitor with no
// JavaScript) gets English; after load it follows the chosen language.
export default function T({ k, vars }: { k: string; vars?: Record<string, string | number> }) {
  const lang = useLang();
  return <>{tr(k, vars, lang)}</>;
}
