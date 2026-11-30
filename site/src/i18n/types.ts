import type { messages } from './locales/en.ts';

/** English is the source of truth: a key exists if and only if it exists in en.ts. */
export type MessageKey = keyof typeof messages;

export interface Locale {
  /** Short code stored in localStorage, e.g. "en", "hi". */
  readonly code: string;
  /** Name of the language in that language, shown on the toggle button. */
  readonly label: string;
  /** Value for <html lang>. */
  readonly htmlLang: string;
  /** Every key in en.ts must be present; the compiler enforces it. */
  readonly messages: Readonly<Record<MessageKey, string>>;
}
