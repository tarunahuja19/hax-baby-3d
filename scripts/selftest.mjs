// Run with: node scripts/selftest.mjs   (Node 22 strips TS types natively)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizePath, catName, mulberry32, seedForPrefix } from "../src/lib/seed.ts";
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

console.log("selftest: all assertions passed");
