import { useEffect, useSyncExternalStore } from "react";
import en from "../../content/ui/en.json";
import hi from "../../content/ui/hi.json";
import ja from "../../content/ui/ja.json";

// Three languages for the 404 experience: English, हिन्दी, 日本語.
//  - the server (and a visitor without JavaScript) always gets English
//  - the choice is saved on this device (localStorage key kk.lang)
//  - ?lang=hi or ?lang=ja on any missing URL previews a language without saving it
//  - Mochi's own lines live in content/strings/<lang>.json (see lib/strings.ts)

export type Lang = "en" | "hi" | "ja";
export const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: "en", label: "EN", name: "English" },
  { id: "hi", label: "हिन्दी", name: "हिन्दी" },
  { id: "ja", label: "日本語", name: "日本語" },
];

const UI: Record<Lang, Record<string, string>> = { en, hi, ja };
const KEY = "kk.lang";

let lang: Lang = "en";
let started = false;
const listeners = new Set<() => void>();

export const isLang = (v: unknown): v is Lang => v === "en" || v === "hi" || v === "ja";
export const getLang = () => lang;
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

function apply(l: Lang) {
  lang = l;
  try {
    document.documentElement.lang = l; // screen readers and fonts follow the language
  } catch {
    /* not in a browser */
  }
  listeners.forEach((f) => f());
}

/** The visitor picked a language: apply it and remember it on this device. */
export function setLang(l: Lang) {
  apply(l);
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* private mode: it just lasts for this page */
  }
}

export function langOverride(search: string): Lang | null {
  const v = new URLSearchParams(search).get("lang");
  return isLang(v) ? v : null;
}

/** Read ?lang= or the saved choice, once per page load. */
export function initLang() {
  if (started || typeof window === "undefined") return;
  started = true;
  const preview = langOverride(window.location.search);
  if (preview) return apply(preview); // a preview is never saved
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) apply(saved);
  } catch {
    /* ignore */
  }
}

/** Interface text by key, with {placeholders}. Falls back to English, then to the key. */
export function tr(key: string, vars: Record<string, string | number> = {}, l: Lang = lang): string {
  const s = UI[l]?.[key] ?? UI.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

/** React: the current language (English on the server and on the first client render, so markup agrees). */
export function useLang(): Lang {
  const l = useSyncExternalStore(subscribe, getLang, () => "en" as Lang);
  useEffect(() => {
    initLang();
  }, []);
  return l;
}
