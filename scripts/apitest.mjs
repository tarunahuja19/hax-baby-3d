// API test for the voice routes. Two modes:
//   node scripts/apitest.mjs none   -> server started WITHOUT keys (graceful fallback)
//   node scripts/apitest.mjs mock   -> server started with keys pointing at scripts/mock-upstream.mjs
// BASE (default http://localhost:3000) and MOCK (default http://localhost:4010).
import assert from "node:assert/strict";

const mode = process.argv[2] || "none";
const BASE = process.env.BASE || "http://localhost:3000";
const MOCK = process.env.MOCK || "http://localhost:4010";

const post = (path, body, init = {}) =>
  fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json", ...(init.headers ?? {}) }, body: JSON.stringify(body) });
const chat = async (text, history) => (await post("/api/mochi/chat", { text, history })).json();
const last = async (n) => (await fetch(`${MOCK}/__last/${n}`)).json();
const audioForm = (bytes, type = "audio/webm") => {
  const f = new FormData();
  f.append("audio", new Blob([bytes], { type }), "x.webm");
  return f;
};

const s = await (await fetch(BASE + "/api/mochi/status")).json();

if (mode === "none") {
  assert.deepEqual(s, { stt: false, tts: false, chat: false }, "no keys: every feature reports off");
  for (const [path, body] of [["/api/mochi/chat", { text: "hi" }], ["/api/mochi/tts", { text: "hi" }]]) {
    const r = await post(path, body);
    assert.equal(r.status, 200, `${path} degrades with HTTP 200 (no console errors)`);
    assert.deepEqual(await r.json(), { ok: false, reason: "not_configured" });
  }
  const r = await fetch(BASE + "/api/mochi/stt", { method: "POST", body: audioForm(new Uint8Array([1, 2, 3])) });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: false, reason: "not_configured" });
  assert.equal((await post("/api/mochi/chat", { nope: 1 })).status, 400, "bad input is rejected");
  console.log("apitest(none): all assertions passed");
} else {
  assert.deepEqual(s, { stt: true, tts: true, chat: true }, "keys present: features on");
  assert.ok(!JSON.stringify(s).includes("test-"), "status never leaks a key");

  // ---- chat: normal reply, request shape matches the docs
  let g;
  let r = await chat("what is a 404?", [{ role: "you", text: "hello" }, { role: "mochi", text: "Mrrp! Hello." }]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.reply, { text: "Mrrp! Try The Menu, it is lovely.", emotion: "happy", routeId: "menu" }, "code-fenced JSON is parsed");
  g = await last("gemini");
  assert.equal(g.model, "gemini-3.5-flash-lite", "stable flash-lite model by default");
  assert.deepEqual(g.contentsRoles, ["user", "model", "user"], "history alternates user/model");
  assert.equal(g.lastUser, "what is a 404?");
  assert.ok(!g.systemInstruction.includes("what is a 404?"), "visitor words never enter the system prompt");
  assert.ok(g.systemInstruction.includes("MOVED OUT") && g.systemInstruction.includes('"menu"'), "system prompt has the story rule and real routes");
  assert.equal(g.safety.length, 4);
  assert.ok(g.safety.every((x) => x.threshold === "BLOCK_LOW_AND_ABOVE"), "strictest safety settings");
  assert.ok(g.maxOutputTokens >= 300, "headroom for thinking tokens");
  assert.equal(g.hasTemperature, false, "no temperature sent (ignored/forbidden on newer models)");

  // ---- hostile or broken model replies
  r = await chat("blockprompt please");
  assert.deepEqual(r, { ok: false, reason: "blocked" }, "blocked prompt -> scripted fallback");
  r = await chat("blockreply please");
  assert.deepEqual(r, { ok: false, reason: "blocked" }, "SAFETY finishReason -> scripted fallback");
  r = await chat("badjson please");
  assert.equal(r.reply.text, "Mrrp! Try the menu, it is nice.", "plain-text reply still accepted");
  r = await chat("evilroute please");
  assert.equal(r.reply.routeId, null, "invented/external route is dropped");
  assert.equal(r.reply.emotion, "calm", "invalid emotion becomes calm");
  r = await chat("markup please");
  assert.equal(r.reply.text, "Hi there, mrrp!", "markup stripped from the reply");

  // ---- language: the system prompt asks for Hindi / Japanese; English is the default
  const post2 = (lang) => post("/api/mochi/chat", { text: "hello there", history: [], lang }).then((r) => r.json());
  assert.equal((await post2("hi")).ok, true);
  g = await last("gemini");
  assert.ok(g.systemInstruction.includes("Hindi in Devanagari") && g.systemInstruction.includes("तुम"), "Hindi reply requested in Devanagari with casual तुम");
  assert.ok(g.systemInstruction.includes('"emotion" and "route" exactly as given'), "ids stay in English so validation keeps working");
  assert.equal((await post2("ja")).ok, true);
  g = await last("gemini");
  assert.ok(g.systemInstruction.includes("Japanese") && g.systemInstruction.includes("hiragana"), "Japanese reply requested, mostly hiragana");
  assert.equal((await post2("fr")).ok, true);
  g = await last("gemini");
  assert.ok(g.systemInstruction.includes("in English only") && !g.systemInstruction.includes("Devanagari"), "an unknown language falls back to English");

  // a Hindi reply with English words is rejected (scripted fallback); a clean one is accepted
  const mixed = await (await post("/api/mochi/chat", { text: "mixedscript please", history: [], lang: "hi" })).json();
  assert.deepEqual(mixed, { ok: false, reason: "blocked" }, "Hindi reply that drifted into English is not used");
  const hiForEn = await (await post("/api/mochi/chat", { text: "mixedscript please", history: [], lang: "en" })).json();
  assert.deepEqual(hiForEn, { ok: false, reason: "blocked" }, "a Hindi reply is not used for a visitor who chose English");
  const goodHi = await (await post("/api/mochi/chat", { text: "goodhindi please", history: [], lang: "hi" })).json();
  assert.equal(goodHi.ok, true, "a clean Hindi reply is used");

  // ---- rude input never reaches the model; the 14th call in a minute is limited
  const before = await last("gemini");
  r = await chat("you are a fuck");
  assert.deepEqual(r, { ok: false, reason: "blocked" });
  assert.deepEqual(await last("gemini"), before, "rude input was not sent upstream");
  r = await chat("hello again");
  assert.deepEqual(r, { ok: false, reason: "limit" }, "the call past the per-visitor limit is refused (test server runs MOCHI_CHAT_PER_MIN=13; default is 6)");

  // ---- validation (these do not count against the limit)
  assert.equal((await post("/api/mochi/chat", { text: "x".repeat(301) })).status, 400, "too long");
  assert.equal((await post("/api/mochi/chat", { text: 5 })).status, 400, "not a string");

  // ---- tts: request shape, response
  const t = await (await post("/api/mochi/tts", { text: "Mrrp! Hello there.", lang: "en" })).json();
  assert.equal(t.ok, true);
  assert.equal(t.mime, "audio/mpeg");
  assert.equal(Buffer.from(t.audio, "base64").toString(), "ID3-fake-mp3-bytes");
  const tq = await last("tts");
  assert.equal(tq.language_code, "en-IN");
  assert.equal(tq.model, "bulbul:v3");
  assert.equal(tq.speaker, "ishita");
  assert.equal(tq.output_audio_codec, "mp3");
  assert.ok(tq.text.length <= 200);
  assert.equal((await (await post("/api/mochi/tts", { text: "fuck you" })).json()).reason, "blocked", "rude text never spoken");
  // Hindi is spoken with Sarvam's Hindi voice; Japanese is not requested (no Sarvam voice)
  const th = await (await post("/api/mochi/tts", { text: "म्रप! नमस्ते।", lang: "hi" })).json();
  assert.equal(th.ok, true);
  assert.equal((await last("tts")).language_code, "hi-IN", "Hindi uses hi-IN");
  const tj = await (await post("/api/mochi/tts", { text: "にゃ！こんにちは。", lang: "ja" })).json();
  assert.deepEqual(tj, { ok: false, reason: "bad_input" }, "no Japanese voice: the page falls back to blips");
  assert.equal((await last("tts")).language_code, "hi-IN", "Japanese text never reached Sarvam");
  // the visitor's typed words get their own (male, lower) voice
  const tp = await (await post("/api/mochi/tts", { text: "Hello Mochi!", lang: "en", voice: "player" })).json();
  assert.equal(tp.ok, true);
  const tpq = await last("tts");
  assert.equal(tpq.speaker, "rohan", "the visitor is voiced by a different speaker than Mochi");
  assert.ok(tpq.pitch < 0.25, "and lower");
  await post("/api/mochi/tts", { text: "Hello visitor!", lang: "en", voice: "nonsense" });
  assert.equal((await last("tts")).speaker, "ishita", "an unknown voice name falls back to Mochi");
  assert.equal((await post("/api/mochi/tts", { text: "y".repeat(201) })).status, 400);

  // ---- stt: multipart shape per the docs, transcript returned
  let st = await fetch(BASE + "/api/mochi/stt", { method: "POST", body: audioForm(new Uint8Array(2048), "audio/webm;codecs=opus") });
  let sj = await st.json();
  assert.deepEqual(sj, { ok: true, text: "what is a 404" });
  const sq = await last("stt");
  assert.equal(sq.model, "saaras:v4");
  assert.equal(sq.mode, "transcribe");
  assert.equal(sq.language_code, "en-IN", "English visitors are transcribed as English, not auto-detected");
  assert.equal(sq.fileName, "speech.webm");
  assert.equal(sq.fileSize, 2048);
  st = await fetch(BASE + "/api/mochi/stt", { method: "POST", body: audioForm(new Uint8Array(3_000_000)) });
  assert.equal(st.status, 400, "oversized audio rejected");
  st = await fetch(BASE + "/api/mochi/stt", { method: "POST", body: audioForm(new Uint8Array(100), "text/plain") });
  assert.equal(st.status, 400, "non-audio rejected");

  console.log("apitest(mock): all assertions passed");
}
