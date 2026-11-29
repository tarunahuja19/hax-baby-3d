import type { Lang } from "./i18n";

// Pre-recorded voice lines (scripts/render-voice.mjs -> public/voice).
// The manifest is a tiny JSON file, fetched the first time a line is about to be
// spoken with Sound On; each clip is fetched only when its line is spoken.
// Anything missing (a line with the cat's name in it, Japanese, offline) simply
// has no clip, and the caller falls back to the blip voice.

type Manifest = Record<string, Record<string, { file: string; h: string }>>;

let manifest: Promise<Manifest | null> | null = null;

function loadManifest(): Promise<Manifest | null> {
  manifest ??= fetch("/voice/manifest.json")
    .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : null))
    .catch(() => null)
    .then((m) => {
      if (!m) manifest = null; // try again next time (it may have been offline)
      return m;
    });
  return manifest;
}

/** URL of the pre-recorded clip for this line in this language, or null if there is none. */
export async function clipUrl(lang: Lang, key: string): Promise<string | null> {
  const m = await loadManifest();
  const file = m?.[lang]?.[key]?.file;
  return file ? `/voice/${file}` : null;
}
