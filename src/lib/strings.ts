import en from "../../content/strings/en.json";
import hi from "../../content/strings/hi.json";
import ja from "../../content/strings/ja.json";
import { getLang } from "./i18n";
import type { Lang } from "./i18n";

// Mochi's lines, one table per language, keyed by line id. The rules engine only
// ever deals in ids, so adding or changing a language never touches the rules.
const tables: Record<Lang, Record<string, string>> = { en, hi, ja };

/** A line of Mochi's dialogue in the visitor's language (English if a key is missing). */
export function t(id: string, vars: Record<string, string> = {}, lang: Lang = getLang()): string {
  const s = tables[lang]?.[id] ?? tables.en[id] ?? id;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}
