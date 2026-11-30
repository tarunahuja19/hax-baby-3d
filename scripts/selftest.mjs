// Run with: node scripts/selftest.mjs   (Node 22 strips TS types natively)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizePath, catName, catFromSeed, mulberry32, seedForPrefix } from "../src/lib/seed.ts";
import { suggestRoute, levenshtein } from "../src/lib/matcher.ts";

const routes = JSON.parse(readFileSync(new URL("../content/routes.json", import.meta.url), "utf8"));

// --- seed: deterministic, safe, capped
const a = normalizePath("/adopt/Biscuit");
const b = normalizePath("/adopt/biscuit");
assert.deepEqual(a.segments, ["adopt", "biscuit"]);
assert.equal(a.seed, b.seed, "case-insensitive, same seed");
assert.notEqual(a.seed, normalizePath("/adopt/pumpkin").seed);
assert.doesNotThrow(() => normalizePath("/bad/%E0%A4%A"), "malformed % must not throw");
assert.ok(normalizePath("/" + "a/".repeat(20)).segments.length <= 6, "segments capped");
assert.ok(normalizePath("/" + "x".repeat(200)).segments[0].length <= 24, "length capped");
assert.equal(normalizePath("/a/b?x=1#h").segments.join("/"), "a/b", "query/hash dropped");
assert.equal(seedForPrefix(["deep", "lost", "a"], 2), seedForPrefix(["deep", "lost", "b"], 2), "shared prefix seed");

// --- PRNG: deterministic
const r1 = mulberry32(42), r2 = mulberry32(42);
for (let i = 0; i < 5; i++) assert.equal(r1(), r2());

// --- cat names
assert.equal(catName(normalizePath("/nope")), "Nope");
assert.equal(catName(normalizePath("/deep/missing/route")), "Route");
assert.equal(catName(normalizePath("/adopt/biscuit")), "Biscuit");
assert.equal(catName(normalizePath("/old/page.php")), "Page");
const numeric = catName(normalizePath("/post/12345"));
assert.ok(!/\d/.test(numeric), "numeric segment falls back to a seeded name");
const rude = catName(normalizePath("/fuck-you"));
assert.ok(!/fuck/i.test(rude), "rude segment never becomes a name");
assert.equal(catName(normalizePath("/")), catName(normalizePath("/")), "root is stable");

// --- matcher
assert.equal(levenshtein("macha", "matcha"), 1);
assert.equal(suggestRoute("/menu/macha", routes)?.route.id, "menu");
assert.equal(suggestRoute("/our-cat/biscuit", routes)?.route.id, "cats");
assert.equal(suggestRoute("/visitt", routes)?.route.id, "visit");
assert.equal(suggestRoute("the matcha latte", routes)?.route.id, "menu");
assert.equal(suggestRoute("/pizza/midnight", routes), null, "no false suggestion");
assert.equal(suggestRoute("/zzzz/qqqq", routes), null);

// ================= dialogue engine, intents, content =================
import { createEngine, maxPriorityFor } from "../src/lib/engine.ts";
import { detectIntent } from "../src/lib/intents.ts";

const rules = JSON.parse(readFileSync(new URL("../content/rules.json", import.meta.url), "utf8"));
const en = JSON.parse(readFileSync(new URL("../content/strings/en.json", import.meta.url), "utf8"));

// content integrity: every line id has a string, EN captions <= 60 chars, rule ids unique
const ids = new Set();
for (const r of rules) {
  assert.ok(!ids.has(r.id), `duplicate rule id ${r.id}`);
  ids.add(r.id);
  assert.ok(r.lines.length > 0, `${r.id} has no lines`);
  for (const l of [...r.lines, ...(r.follow ?? [])]) assert.ok(en[l], `missing string for ${l} (rule ${r.id})`);
}
for (const [k, v] of Object.entries(en)) assert.ok(v.length <= 60, `string ${k} is ${v.length} chars (max 60)`);

const base = { chattiness: "chatty", pets: 0, lettersFound: 0 };
const T = (n) => ({ now: n * 1000, maxPriority: 4 });

// most specific rule wins, with fallback to the general one
let eng = createEngine(rules, mulberry32(1));
assert.equal(eng.pick({ type: "pet" }, { ...base, pets: 1 }, T(0)).ruleId, "pet");
eng = createEngine(rules, mulberry32(1));
assert.equal(eng.pick({ type: "pet" }, { ...base, pets: 7 }, T(0)).ruleId, "pet_many", "specific rule first");
assert.equal(eng.pick({ type: "pet" }, { ...base, pets: 8 }, T(2)).ruleId, "pet", "falls back while specific rule is on cooldown");

// specificity is reported so the UI can prefer the more specific reaction
eng = createEngine(rules, mulberry32(1));
assert.equal(eng.pick({ type: "pet" }, { ...base, pets: 1 }, T(0)).specificity, 0);
assert.equal(eng.pick({ type: "pet" }, { ...base, pets: 9 }, T(2)).specificity, 1);

// cooldown on idle
eng = createEngine(rules, mulberry32(2));
assert.ok(eng.pick({ type: "idle", seconds: 40 }, base, T(0)));
assert.equal(eng.pick({ type: "idle", seconds: 45 }, base, T(10)), null, "idle on cooldown");
assert.ok(eng.pick({ type: "idle", seconds: 80 }, base, T(40)), "idle allowed after cooldown");

// no line repeats until the pool is used up
eng = createEngine(rules, mulberry32(3));
const seen = [];
for (let i = 0; i < 4; i++) seen.push(eng.pick({ type: "idle", seconds: 1 }, base, T(100 + i * 40)).lineId);
assert.equal(new Set(seen).size, 4, "4 idle lines, 4 different picks");

// chattiness filters low-priority chatter
assert.equal(maxPriorityFor("chatty"), 4);
assert.equal(maxPriorityFor("quiet"), 2);
assert.equal(maxPriorityFor("hush"), 1);
eng = createEngine(rules, mulberry32(4));
assert.equal(eng.pick({ type: "idle", seconds: 1 }, base, { now: 0, maxPriority: 2 }), null, "quiet mode: no idle chatter");
assert.ok(eng.pick({ type: "askLooking" }, base, { now: 0, maxPriority: 1 }), "hush mode: essentials still speak");

// playerAsk routes by intent
eng = createEngine(rules, mulberry32(5));
assert.equal(eng.pick({ type: "playerAsk", intent: "what404" }, base, T(0)).ruleId, "ask_404");
assert.equal(eng.pick({ type: "playerAsk", intent: "home" }, base, T(1)).action.routeId, "home");
assert.equal(eng.pick({ type: "playerAsk", intent: "nonsense" }, base, T(2)), null, "unknown intents are handled by 'unknown', not invented");

// quest: each letter has its own lesson sequence; finale and door speak too
eng = createEngine(rules, mulberry32(6));
for (const L of ["H", "O", "M", "E"]) {
  const p = eng.pick({ type: "letterFound", letter: L, lettersFound: 1 }, base, T(0));
  assert.equal(p.ruleId, `letter_${L}`);
  assert.deepEqual(p.follow, [`lesson_${L}`], `letter ${L} teaches its lesson`);
}
assert.deepEqual(eng.pick({ type: "finale" }, base, T(1)).follow, ["finale_2", "finale_3"]);
assert.ok(eng.pick({ type: "allLetters" }, base, T(2)));
assert.ok(eng.pick({ type: "doorOpen" }, base, T(3)));

// visits: sunset on the 2nd visit, night on the 3rd, a returning visitor is remembered
eng = createEngine(rules, mulberry32(7));
assert.equal(eng.pick({ type: "arrive" }, { ...base, visit: 1 }, T(0)).ruleId, "arrive", "first visit: the normal greeting");
assert.equal(eng.pick({ type: "arrive" }, { ...base, visit: 2 }, T(1)).ruleId, "arrive_v2", "second visit: Mochi remembers you");
const v3 = eng.pick({ type: "arrive" }, { ...base, visit: 3 }, T(2));
assert.equal(v3.ruleId, "arrive_v3");
assert.deepEqual(v3.follow, ["v3_b"], "night: she asks for the lamps to be lit");
assert.equal(eng.pick({ type: "arrive" }, { ...base, visit: 9 }, T(3)).ruleId, "arrive_v3", "visit 9 is still a night regular");
assert.equal(eng.pick({ type: "arrive" }, { ...base, visit: 3, teased_mochi: true }, T(4)).ruleId, "arrive_v3_teased", "she remembers being teased");
assert.equal(eng.pick({ type: "playerAsk", intent: "tease" }, base, T(5)).remember.teased_mochi, true, "teasing is remembered");
eng = createEngine(rules, mulberry32(8));
assert.equal(eng.pick({ type: "lampLit", lit: 1, total: 3, allLit: false }, base, T(0)).ruleId, "lamp_first");
assert.equal(eng.pick({ type: "lampLit", lit: 2, total: 3, allLit: false }, base, T(1)).ruleId, "lamp_more");
assert.equal(eng.pick({ type: "lampLit", lit: 3, total: 3, allLit: true }, base, T(2)).ruleId, "lamp_all");

import { todFor, todOverride, visitOverride, sanitizeMemory } from "../src/lib/visits.ts";
assert.deepEqual([1, 2, 3, 4, 99].map(todFor), ["day", "sunset", "night", "night", "night"]);
assert.equal(visitOverride("?visit=2"), 2);
assert.equal(visitOverride("?visit=3&x=1"), 3);
assert.equal(visitOverride("?visit=4"), null, "only 1 to 3 can be previewed");
assert.equal(visitOverride("?visit=abc"), null);
assert.equal(visitOverride(""), null);
const clean = sanitizeMemory({ visits: 2, flags: { teased_mochi: true, "bad key!": 1, x: { evil: 1 }, long: "y".repeat(50) }, lettersEver: ["H", "Z", 5, "O"], extra: "ignored" });
assert.deepEqual(clean, { visits: 2, flags: { teased_mochi: true }, lettersEver: ["H", "O"] }, "only safe values survive");
assert.deepEqual(sanitizeMemory("nonsense"), { visits: 0, flags: {}, lettersEver: [] });
assert.equal(sanitizeMemory({ visits: -4 }).visits, 0);
assert.equal(sanitizeMemory({ visits: 1.5 }).visits, 0, "non-integers are rejected");
assert.equal(sanitizeMemory({ visits: 5000 }).visits, 999, "huge counts are capped");

// catFromSeed: deterministic, valid
const c1 = catFromSeed(normalizePath("/adopt/biscuit"));
const c2 = catFromSeed(normalizePath("/adopt/biscuit"));
assert.deepEqual(c1, c2, "same URL, same cat");
assert.match(c1.fur, /^#[0-9a-f]{6}$/i);
assert.equal(c1.name, "Biscuit");
const looks = new Set(["/a/one", "/b/two", "/c/three", "/d/four", "/e/five", "/f/six"].map((p) => JSON.stringify({ ...catFromSeed(normalizePath(p)), name: "" })));
assert.ok(looks.size >= 4, "different URLs give different-looking cats");

// intents
const suggest = (t) => suggestRoute(t, routes, { skipHome: true })?.route ?? null;
const di = (t) => detectIntent(t, suggest);
assert.equal(di("what is a 404?").intent, "what404");
assert.equal(di("take me home").intent, "home");
assert.equal(di("who are you").intent, "who");
assert.equal(di("were you asleep?").intent, "tease");
assert.equal(di("Sure you weren't asleep on the job?").intent, "tease", "the reply-button line still teases");
assert.equal(di("are you sleeping").intent, "tease");
assert.notEqual(di("where can my cat sleep nearby").intent, "tease", "talking about cats sleeping is not a tease");
assert.deepEqual(di("is there somewhere nearby to rest"), { intent: "unknown" }, "generic words do not guess a page");
assert.equal(di("where can my cat sleep nearby").intent, "route", "a cat question points at Our Cats");
assert.deepEqual(di("can I bring my own blanket for my kitten?"), { intent: "route", routeId: "cats" }, "kitten still finds Our Cats");
assert.equal(di("thanks!").intent, "thanks");
assert.equal(di("hello").intent, "hello");
assert.equal(di("where is the next letter").intent, "next");
assert.deepEqual(di("the matcha latte"), { intent: "route", routeId: "menu" });
// typed Hindi and Japanese
assert.equal(di("नमस्ते").intent, "hello");
assert.equal(di("404 क्या है").intent, "what404");
assert.equal(di("धन्यवाद").intent, "thanks");
assert.equal(di("तुम कौन हो").intent, "who");
assert.equal(di("मुझे घर जाना है").intent, "home");
assert.equal(di("चलो").intent, "lead");
assert.equal(di("こんにちは").intent, "hello");
assert.equal(di("ありがとう").intent, "thanks");
assert.equal(di("またね").intent, "goodbye");
assert.equal(di("つぎはどこ？").intent, "next");
assert.equal(di("エラーってなに").intent, "what404");
assert.deepEqual(di("मेन्यू दिखाओ"), { intent: "route", routeId: "menu" }, "Hindi page name found despite combining marks");
assert.deepEqual(di("बिल्लियाँ कहाँ हैं"), { intent: "route", routeId: "cats" });
assert.deepEqual(di("メニューをみせて"), { intent: "route", routeId: "menu" }, "Japanese page name found without spaces");
assert.deepEqual(di("ねこにあいたい"), { intent: "route", routeId: "cats" });
assert.deepEqual(di("営業時間は？"), { intent: "route", routeId: "visit" });
assert.deepEqual(di("你好吗"), { intent: "unknown" }, "other languages are handled gracefully");
assert.deepEqual(di("zzzz qqqq"), { intent: "unknown" });
assert.deepEqual(di(""), { intent: "unknown" });

// ================= translations: EN / हिन्दी / 日本語 =================
{
  const LANGS = ["en", "hi", "ja"];
  const load = (dir) => Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(new URL(`../content/${dir}/${l}.json`, import.meta.url), "utf8"))]));
  const ph = (s) => (s.match(/\{(\w+)\}/g) ?? []).sort().join(",");
  const MAX = { hi: 75, ja: 42 }; // caption length limits for Mochi's lines (en is checked above)
  const EMPTY_OK = new Set(["path.post"]);

  for (const [name, tables] of [["strings", load("strings")], ["ui", load("ui")]]) {
    const enKeys = Object.keys(tables.en).sort();
    for (const l of ["hi", "ja"]) {
      assert.deepEqual(Object.keys(tables[l]).sort(), enKeys, `${name}/${l}.json has exactly the same keys as en.json`);
      for (const k of enKeys) {
        const v = tables[l][k];
        assert.equal(typeof v, "string", `${name}/${l}/${k} is a string`);
        if (!EMPTY_OK.has(k)) assert.ok(v.trim().length > 0, `${name}/${l}/${k} is not empty`);
        assert.equal(ph(v), ph(tables.en[k]), `${name}/${l}/${k} keeps the same {placeholders} as English`);
        if (name === "strings") assert.ok(v.length <= MAX[l], `${l} line ${k} is ${v.length} chars (max ${MAX[l]})`);
      }
    }
    // translations must actually be translated, not copies of the English text
    for (const l of ["hi", "ja"]) {
      const same = enKeys.filter((k) => tables[l][k] === tables.en[k] && tables.en[k].length > 6 && !/^[\W\d]*$/.test(tables.en[k]));
      assert.deepEqual(same, [], `${name}/${l} has untranslated entries: ${same.join(", ")}`);
    }
  }
  // the right script is used (not all Latin text)
  const hiLines = load("strings").hi, jaLines = load("strings").ja;
  assert.ok(Object.values(hiLines).filter((s) => /[ऀ-ॿ]/.test(s)).length >= 50, "Hindi lines are in Devanagari");
  assert.ok(Object.values(jaLines).filter((s) => /[぀-ヿ一-鿿]/.test(s)).length >= 50, "Japanese lines use kana/kanji");
}

// ================= server guards: limits, caps, reply cleaning =================
import { allow, globalAllow, resetGuards, extractJson, cleanReply, scriptOk } from "../src/lib/server/guard.ts";
import { isRude } from "../src/lib/seed.ts";

resetGuards();
// per-visitor: 3 a minute, then blocked; a new minute window frees it up
assert.ok(allow("ip1:chat", 3, 100, 0));
assert.ok(allow("ip1:chat", 3, 100, 1000));
assert.ok(allow("ip1:chat", 3, 100, 2000));
assert.equal(allow("ip1:chat", 3, 100, 3000), false, "4th call in a minute is blocked");
assert.ok(allow("ip1:chat", 3, 100, 70_000), "allowed again after a minute");
assert.ok(allow("ip2:chat", 3, 100, 3000), "other visitors are unaffected");
// per-day
resetGuards();
for (let i = 0; i < 5; i++) assert.ok(allow("ip3:x", 99, 5, i * 100_000));
assert.equal(allow("ip3:x", 99, 5, 600_000), false, "daily limit");
// global cap
resetGuards();
assert.ok(globalAllow("chat", 2, 1_000_000));
assert.ok(globalAllow("chat", 2, 1_000_000));
assert.equal(globalAllow("chat", 2, 1_000_000), false, "global daily cap");
assert.ok(globalAllow("chat", 2, 1_000_000 + 2 * 86_400_000), "cap resets next day");

// replies must be in the requested script
assert.ok(scriptOk("Mrrp! Hello there, welcome to the café.", "en"), "plain English (even with an accent) is fine for English");
assert.equal(scriptOk("म्रप! नमस्ते, कैफ़े में स्वागत है।", "en"), false, "a Hindi reply is rejected for a visitor who chose English");
assert.equal(scriptOk("こんにちは！メニューをみてね。", "en"), false, "a Japanese reply is rejected for a visitor who chose English");
assert.ok(scriptOk("म्रप! नमस्ते, कैफ़े में स्वागत है।", "hi"), "Hindi in Devanagari");
assert.ok(scriptOk("んにゃ、こんにちは！メニューをみてね。", "ja"), "Japanese in kana/kanji");
assert.ok(scriptOk("तुम्हें 404 क्यों दिखा? ठीक है।", "hi"), "digits are fine");
assert.equal(scriptOk("क्या तुम हमारे cats पेज पर चलना चाहोगे?", "hi"), false, "English word mixed into Hindi is rejected");
assert.equal(scriptOk("いっしょに「cats」をのぞいてみる？", "ja"), false, "English word mixed into Japanese is rejected");
assert.equal(scriptOk("あ、মrrp、こんにちは", "ja"), false, "a stray Bengali letter is rejected");
assert.equal(scriptOk("Mrrp! Hello", "hi"), false, "an English reply to a Hindi visitor is rejected");
assert.equal(scriptOk("नमस्ते", "ja"), false, "Hindi text is not Japanese");

// JSON extraction tolerates fences and chatter
assert.deepEqual(extractJson('```json\n{"text":"hi"}\n```'), { text: "hi" });
assert.equal(extractJson("no json here"), null);
assert.equal(extractJson("{broken"), null);

const allowed = { emotions: ["calm", "happy"], routeIds: ["home", "menu"] };
const ok = cleanReply('{"text":"Try the menu!","emotion":"happy","route":"menu"}', allowed, isRude);
assert.deepEqual(ok, { text: "Try the menu!", emotion: "happy", routeId: "menu" });
assert.equal(cleanReply('{"text":"hi","emotion":"EVIL","route":"https://evil.example"}', allowed, isRude).routeId, null, "unknown route dropped");
assert.equal(cleanReply('{"text":"hi","emotion":"EVIL"}', allowed, isRude).emotion, "calm", "unknown emotion dropped");
assert.equal(cleanReply("plain words, no json", allowed, isRude).text, "plain words, no json", "plain text is accepted");
assert.equal(cleanReply('{"text":"<b>hello</b> **there**"}', allowed, isRude).text, "hello there", "markup stripped");
assert.equal(cleanReply('{"text":"fuck this"}', allowed, isRude), null, "rude output rejected");
assert.equal(cleanReply('{"text":""}', allowed, isRude), null, "empty rejected");
const long = cleanReply(JSON.stringify({ text: "A sentence that goes on. ".repeat(20) }), allowed, isRude);
assert.ok(long.text.length <= 141, "long replies are shortened");

// pre-recorded voice: every clip must match the current text of its line (edit a line -> re-run render-voice)
import { existsSync } from "node:fs";
import { clipsFor, hashOf } from "./render-voice.mjs";
{
  const manifest = JSON.parse(readFileSync(new URL("../public/voice/manifest.json", import.meta.url), "utf8"));
  for (const lang of ["en", "hi"]) {
    const want = clipsFor(lang);
    assert.ok(Object.keys(want).length > 40, `${lang}: expected a full set of clips`);
    for (const [key, { text, voice }] of Object.entries(want)) {
      const have = manifest[lang]?.[key];
      assert.ok(have, `${lang}/${key} has no clip: run  node scripts/render-voice.mjs`);
      assert.equal(have.h, hashOf(voice, text), `${lang}/${key}: the line changed since it was recorded: run  node scripts/render-voice.mjs`);
      assert.ok(existsSync(new URL(`../public/voice/${have.file}`, import.meta.url)), `${lang}/${key}: file ${have.file} is missing`);
    }
    for (const key of Object.keys(manifest[lang] ?? {})) assert.ok(want[key], `${lang}/${key} is a clip for a line that no longer exists`);
  }
  assert.ok(clipsFor("en")["route_1.menu"] && clipsFor("en")["route_1.menu"].text.includes("The Menu"), "page-name lines get one clip per page");
  assert.ok(!clipsFor("en")["finale_2"], "lines with the cat's name (from the URL) are not recorded");
  assert.ok(!clipsFor("en")["c_silent"], "the silent reply button has no clip");
  assert.notEqual(clipsFor("en")["c_warm"].voice.speaker, clipsFor("en")["arrive_1"].voice.speaker, "the visitor has a different voice from Mochi");
}

// collisions: solid things push the visitor out and she slides along them
import { setColliders, resolve } from "../src/lib/colliders.ts";
{
  setColliders([{ kind: "box", x: 5, z: 0, hw: 1, hd: 2 }, { kind: "circle", x: -5, z: 0, r: 0.5 }]);
  const a = resolve(3.7, 0, 0.45); // pushing into the box's left wall
  assert.ok(Math.abs(a.x - (4 - 0.45)) < 1e-6 && a.z === 0, "a box wall stops the visitor");
  const b = resolve(3.7, 1.5, 0.45); // sliding along it keeps the along-wall movement
  assert.ok(Math.abs(b.x - 3.55) < 1e-6 && b.z === 1.5, "she slides along the wall");
  const c = resolve(5, 0, 0.45); // standing inside the box: pushed out by the shortest way
  assert.ok(c.x === 3.55 || c.x === 6.45 || Math.abs(c.z) >= 2.45, "inside a box she is pushed out");
  const d = resolve(-4.2, 0, 0.45); // a circle
  assert.ok(Math.abs(Math.hypot(d.x + 5, d.z) - 0.95) < 1e-6, "a tree trunk keeps her 0.95 away");
  assert.deepEqual(resolve(0, 0, 0.45), { x: 0, z: 0 }, "open ground is untouched");
  setColliders([]);
}

// path finding: "Where next?" walks around a wall instead of into it
import { findPath } from "../src/lib/colliders.ts";
{
  setColliders([{ kind: "box", x: 0, z: 0, hw: 0.5, hd: 4 }]);
  const route = findPath(-5, 0, 5, 0);
  assert.ok(route.points.length >= 2, "a route with a corner");
  assert.ok(route.points.some((p) => Math.abs(p.z) >= 4), "it goes round the end of the wall");
  const last = route.points[route.points.length - 1];
  assert.ok(Math.hypot(last.x - 5, last.z) < 0.6, "and ends at the goal");
  setColliders([{ kind: "circle", x: 8, z: 0, r: 1.5 }]);
  const inside = findPath(0, 0, 8, 0); // a goal inside something solid: end beside it
  assert.ok(inside.reach > 1.5 && inside.reach < 2.6, "the route stops beside a solid goal");
  setColliders([]);
}

// --- the Postmaster's round: placement is fair, deterministic and always possible
{
  const { buildSideLayout, clearance, parcelSeconds, routeLength, warmth, warmthKey } = await import("../src/lib/sidelogic.ts");
  const walls = [
    { kind: "box", x: 4, z: -3, hw: 2, hd: 1.5 },
    { kind: "box", x: -5, z: -6, hw: 1.5, hd: 2.5 },
    { kind: "circle", x: -2, z: -9, r: 1.2 },
    { kind: "circle", x: 7, z: 5, r: 1 },
    { kind: "box", x: 0, z: -11, hw: 1.9, hd: 1.6 },
  ];
  const avoid = [{ x: 0, z: 3 }, { x: -9, z: -1 }, { x: 9, z: -4 }];
  for (let seed = 1; seed <= 40; seed++) {
    const L = buildSideLayout(mulberry32(seed), walls, avoid, 14);
    const again = buildSideLayout(mulberry32(seed), walls, avoid, 14);
    assert.deepEqual(L, again, "same seed, same layout");
    assert.equal(L.kittens.length, 3, "three kittens");
    assert.equal(L.critters.length, 6, "six critters");
    assert.equal(L.pads.length, 3, "three pads");
    for (const p of [...L.kittens, L.crate, ...L.pads]) {
      assert.ok(clearance(p.x, p.z, walls) >= 1.0, "reachable: not inside or touching a wall");
      assert.ok(Math.hypot(p.x, p.z) < 14, "inside the island");
    }
    for (const p of L.pads) assert.ok(Math.hypot(p.x - L.crate.x, p.z - L.crate.z) >= 7, "pads are far from the parcel");
    assert.ok(Math.hypot(L.crate.x, L.crate.z - 3) > 3.4, "the parcel does not start at the visitor's feet");
  }
  assert.ok(parcelSeconds(60) > 60 / 3.2, "the clock allows more than the bare walking time");
  assert.ok(parcelSeconds(60) < 60 / 3.2 * 2 + 10, "but is still a challenge");
  assert.equal(routeLength([{ x: 3, z: 4 }], { x: 0, z: 0 }), 5);
  assert.ok(warmth(1.5) > 0.99 && warmth(30) === 0 && warmth(5) > warmth(9), "warmer when closer");
  assert.equal(warmthKey(1), "burning");
  assert.equal(warmthKey(0), "ice");
}

assert.equal(todOverride("?p=/x&tod=sunset"), "sunset", "the time picked on the error page");
assert.equal(todOverride("?tod=noon"), null);

// --- guestbook: curated seeds, preset-phrase validation, bounded ring buffer
{
  const { parseGuestbookInput, listGuestbookNotes, addGuestbookNote, resetGuestbook } = await import("../src/lib/server/guestbook.ts");
  resetGuestbook();
  assert.equal(listGuestbookNotes().length, 4, "curated pre-seeded traveler notes present");
  assert.equal(parseGuestbookInput({ p: "evil", path: "/x" }, () => "X"), null, "rejects non-preset phrase");
  assert.equal(parseGuestbookInput({ p: "<script>" }, () => "X"), null, "rejects XSS payload");
  assert.equal(parseGuestbookInput(null, () => "X"), null);
  const parsed = parseGuestbookInput(
    { p: "p3", c: 7, x: 999, y: -5, r: 99, path: "/adopt/biscuit" },
    (p) => catName(normalizePath(p)),
  );
  assert.deepEqual(parsed, { p: "p3", c: 1, x: 76, y: 4, r: 6, cat: "Biscuit" }, "clamps coordinates and resolves safe cat name");
  const safeFromRude = parseGuestbookInput(
    { p: "p1", path: "/fuck-you" },
    (p) => catName(normalizePath(p)),
  );
  assert.ok(!/fuck/i.test(safeFromRude.cat), "rude URL never reaches guestbook");
  for (let i = 0; i < 12; i++) addGuestbookNote({ p: "p1", c: i % 6, x: 10, y: 10, r: 0, cat: "Cat" + i }, 1000 + i);
  const after = listGuestbookNotes();
  assert.equal(after.length, 12, "guestbook list stays bounded");
  assert.equal(after[after.length - 1].cat, "Cat11", "newest note is retained");
  resetGuestbook();
}

console.log("selftest: all assertions passed");
