import en from "../../content/strings/en.json";

// One string table per language, keyed by line id. Only English exists so far;
// hi / ja tables slot in here and fall back to English until they are filled.
const tables: Record<string, Record<string, string>> = { en };

export function t(id: string, vars: Record<string, string> = {}, lang = "en"): string {
  const s = tables[lang]?.[id] ?? tables.en[id] ?? id;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}
