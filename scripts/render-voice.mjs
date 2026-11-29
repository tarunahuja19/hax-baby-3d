// Pre-record Mochi's scripted lines (and the visitor's reply buttons) with Sarvam Bulbul.
//
//   node scripts/render-voice.mjs            render whatever is missing or out of date
//   node scripts/render-voice.mjs --dry      list what would be rendered, spend nothing
//   node scripts/render-voice.mjs --force    re-render everything
//   node scripts/render-voice.mjs --lang=hi  only one language (en or hi)
//
// Output: public/voice/<lang>/<key>.mp3 and public/voice/manifest.json
//   manifest[lang][key] = { file, h, speaker }   h = hash of speaker + text, so scripts/selftest.mjs
//   can fail the build when a line is edited but its clip is not re-recorded.
// Japanese is not recorded: Sarvam has no Japanese voice (the page uses blips + captions).
// The key comes from SARVAM_API_KEY in .env.local (never printed).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];

const MOCHI = { speaker: "ishita", pitch: 0.25, pace: 1.05 }; // the voice you approved
const PLAYER = { speaker: "rohan", pitch: -0.1, pace: 1.05 }; // a different voice for the visitor
const LANGS = { en: "en-IN", hi: "hi-IN" };

const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const routes = read("content/routes.json");

/** Every clip to record for one language: key -> { text, voice } */
export function clipsFor(lang) {
  const strings = read(`content/strings/${lang}.json`);
  const ui = read(`content/ui/${lang}.json`);
  const out = {};
  for (const [id, text] of Object.entries(strings)) {
    if (/\{name\}/.test(text)) continue; // the cat's name comes from the URL: spoken as blips
    if (/\{label\}/.test(text)) {
      // one clip per page name ("I think you meant The Menu!")
      for (const r of routes) out[`${id}.${r.id}`] = { text: text.replace("{label}", ui[`route.${r.id}`] ?? r.label), voice: MOCHI };
      continue;
    }
    if (id.startsWith("c_")) {
      if (/^[….\s]*$/.test(text)) continue; // the "…" button is silence
      out[id] = { text, voice: PLAYER };
    } else out[id] = { text, voice: MOCHI };
  }
  return out;
}

export const hashOf = (voice, text) => crypto.createHash("sha1").update(`${voice.speaker}|${text}`).digest("hex").slice(0, 10);

// ---------------------------------------------------------------------------
// run only when executed directly, not when selftest imports clipsFor/hashOf
const direct = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
if (direct) await main();

async function main() {
  const envFile = path.join(ROOT, ".env.local");
  const env = fs.existsSync(envFile)
    ? Object.fromEntries(
        fs.readFileSync(envFile, "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.trim().startsWith("#")).map((l) => [l.split("=")[0].trim(), l.slice(l.indexOf("=") + 1).trim()]),
      )
    : {};
  const key = process.env.SARVAM_API_KEY || env.SARVAM_API_KEY;
  const dry = flag("dry");
  if (!key && !dry) {
    console.error("SARVAM_API_KEY is not set (put it in .env.local). Nothing was rendered.");
    process.exit(1);
  }

  const outDir = path.join(ROOT, "public", "voice");
  const manifestPath = path.join(outDir, "manifest.json");
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
  const langs = opt("lang") ? [opt("lang")] : Object.keys(LANGS);

  let todo = 0;
  let chars = 0;
  const jobs = [];
  for (const lang of langs) {
    if (!LANGS[lang]) throw new Error(`unknown language ${lang}`);
    manifest[lang] ??= {};
    for (const [k, { text, voice }] of Object.entries(clipsFor(lang))) {
      const safe = k.replace(/[^a-z0-9_.-]/gi, "_");
      const file = `${lang}/${safe}.mp3`;
      const h = hashOf(voice, text);
      const have = manifest[lang][k];
      const upToDate = have && have.h === h && fs.existsSync(path.join(outDir, file));
      if (upToDate && !flag("force")) continue;
      if (text.length > 200) throw new Error(`${lang}/${k} is longer than 200 characters`);
      jobs.push({ lang, k, file, h, text, voice });
      todo++;
      chars += text.length;
    }
    // forget clips whose line no longer exists
    const live = new Set(Object.keys(clipsFor(lang)));
    for (const k of Object.keys(manifest[lang])) {
      if (!live.has(k)) {
        fs.rmSync(path.join(outDir, manifest[lang][k].file), { force: true });
        delete manifest[lang][k];
      }
    }
  }
  console.log(`${todo} clip(s) to render, ${chars} characters${dry ? " (dry run: nothing spent)" : ""}`);
  if (dry) {
    for (const j of jobs) console.log(`  ${j.lang}/${j.k}  [${j.voice.speaker}]  ${j.text}`);
    return;
  }

  let done = 0;
  for (const j of jobs) {
    let audio = null;
    for (let attempt = 0; attempt < 4 && !audio; attempt++) {
      const res = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: { "api-subscription-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: j.text,
          language_code: LANGS[j.lang],
          model: "bulbul:v3",
          speaker: j.voice.speaker,
          pitch: j.voice.pitch,
          pace: j.voice.pace,
          output_audio_codec: "mp3",
          speech_sample_rate: 22050,
        }),
      });
      if (res.ok) {
        audio = (await res.json()).audios?.[0] ?? null;
        if (!audio) throw new Error(`${j.lang}/${j.k}: the answer had no audio`);
      } else if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      } else {
        throw new Error(`${j.lang}/${j.k}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
      }
    }
    if (!audio) throw new Error(`${j.lang}/${j.k}: gave up after retries`);
    fs.mkdirSync(path.dirname(path.join(outDir, j.file)), { recursive: true });
    fs.writeFileSync(path.join(outDir, j.file), Buffer.from(audio, "base64"));
    manifest[j.lang][j.k] = { file: j.file, h: j.h, speaker: j.voice.speaker };
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + "\n"); // saved as we go: a crash loses nothing
    done++;
    if (done % 10 === 0 || done === jobs.length) console.log(`  ${done}/${jobs.length}`);
    await new Promise((r) => setTimeout(r, 250));
  }
  console.log("done");
}
