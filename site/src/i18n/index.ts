import { formatMessage, type MessageVars } from './format.ts';
import type { Locale, MessageKey } from './types.ts';

/**
 * Adding a language = adding one file in ./locales that exports `locale`.
 * `import.meta.glob` picks it up at build time, and the toggle renders a button for it.
 */
const modules = import.meta.glob<{ locale: Locale }>('./locales/*.ts', { eager: true });

const DEFAULT_CODE = 'en';
const STORAGE_KEY = 'mochi.lang';

export const locales: readonly Locale[] = Object.values(modules)
  .map((module) => module.locale)
  .sort((a, b) =>
    a.code === DEFAULT_CODE ? -1 : b.code === DEFAULT_CODE ? 1 : a.code.localeCompare(b.code),
  );

const fallback = locales.find((l) => l.code === DEFAULT_CODE);
if (!fallback) throw new Error(`Missing default locale "${DEFAULT_CODE}" in src/i18n/locales`);

let current: Locale = fallback;
const listeners = new Set<() => void>();

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage blocked (private mode, disabled cookies): fall back silently
  }
}

function writeStored(code: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Not persisting is acceptable; the choice still applies to this page view.
  }
}

function findLocale(code: string | null | undefined): Locale | undefined {
  if (!code) return undefined;
  const base = code.toLowerCase().split('-')[0];
  return locales.find((l) => l.code === base);
}

/** Saved choice first, then the browser's language list, then English. */
function pickInitialLocale(): Locale {
  const stored = findLocale(readStored());
  if (stored) return stored;
  for (const lang of navigator.languages) {
    const match = findLocale(lang);
    if (match) return match;
  }
  return fallback ?? current;
}

export function getLocale(): Locale {
  return current;
}

/** Translate a key in the current language, falling back to English. */
export function t(key: MessageKey, vars?: MessageVars): string {
  const template = current.messages[key] ?? fallback?.messages[key] ?? key;
  return formatMessage(template, vars);
}

export function onLocaleChange(listener: () => void): void {
  listeners.add(listener);
}

function isMessageKey(key: string): key is MessageKey {
  return fallback !== undefined && key in fallback.messages;
}

/** Translate a key that is only known at run time (e.g. from a data attribute). */
export function translateKey(key: string | undefined): string | undefined {
  return key !== undefined && isMessageKey(key) ? t(key) : undefined;
}

/**
 * Applies translations to the DOM.
 *   data-i18n="key"                       replaces the element's text
 *   data-i18n-suffix=" text"              appended after the translated text (e.g. a price)
 *   data-i18n-attr="attr:key;attr2:key2"  sets attributes
 * The English text is already in the HTML (filled in at build time), so pages work without JS.
 */
export function applyTranslations(root: ParentNode = document): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const text = translateKey(el.dataset['i18n']);
    if (text !== undefined) el.textContent = text + (el.dataset['i18nSuffix'] ?? '');
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    for (const pair of (el.dataset['i18nAttr'] ?? '').split(';')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      const text = translateKey(key);
      if (attr && text !== undefined) el.setAttribute(attr, text);
    }
  }
}

function renderToggle(container: HTMLElement): void {
  container.replaceChildren(
    ...locales.map((locale) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = locale.label;
      button.lang = locale.htmlLang;
      button.dataset['locale'] = locale.code;
      button.addEventListener('click', () => setLocale(locale.code));
      return button;
    }),
  );
}

function syncToggles(): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-lang-toggle] button')) {
    button.setAttribute('aria-pressed', String(button.dataset['locale'] === current.code));
  }
}

export function setLocale(code: string): void {
  const next = findLocale(code);
  if (!next) return;
  current = next;
  writeStored(next.code);
  document.documentElement.lang = next.htmlLang;
  applyTranslations();
  syncToggles();
  for (const listener of listeners) listener();
}

/** Call once per page: restores the saved language and reveals the language toggle. */
export function initI18n(): void {
  for (const container of document.querySelectorAll<HTMLElement>('[data-lang-toggle]')) {
    renderToggle(container);
    container.hidden = false;
  }
  current = pickInitialLocale();
  document.documentElement.lang = current.htmlLang;
  if (current.code !== DEFAULT_CODE) applyTranslations();
  syncToggles();
}
