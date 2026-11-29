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
assert.deepEqual(di("zzzz qqqq"), { intent: "unknown" });
assert.deepEqual(di(""), { intent: "unknown" });

// ================= server guards: limits, caps, reply cleaning =================
import { allow, globalAllow, resetGuards, extractJson, cleanReply } from "../src/lib/server/guard.ts";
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

console.log("selftest: all assertions passed");
