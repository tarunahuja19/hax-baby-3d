// Fake Sarvam + Gemini for local testing, so the voice routes can be verified
// without real keys or spending credits.
//   node scripts/mock-upstream.mjs            (listens on :4010)
// Point the app at it:  SARVAM_BASE_URL / GEMINI_BASE_URL = http://localhost:4010
//   keys the mock accepts: SARVAM_API_KEY=test-sarvam  GEMINI_API_KEY=test-gemini
// GET /__last/<name> returns the last request received, for the test to inspect.
import http from "node:http";

const PORT = Number(process.env.MOCK_PORT || 4010);
const last = {};

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(body));
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname.startsWith("/__last/")) return send(res, 200, last[url.pathname.slice(8)] ?? null);

  // ---------------------------------------------------- Sarvam STT
  if (url.pathname === "/speech-to-text" && req.method === "POST") {
    if (req.headers["api-subscription-key"] !== "test-sarvam") return send(res, 403, { error: { code: "invalid_api_key_error" } });
    const form = await new Request("http://x/", { method: "POST", headers: req.headers, body: req, duplex: "half" }).formData();
    const file = form.get("file");
    last.stt = {
      model: form.get("model"),
      mode: form.get("mode"),
      language_code: form.get("language_code"),
      fileName: file?.name,
      fileType: file?.type,
      fileSize: file?.size,
    };
    if (!file || file.size === 0) return send(res, 400, { error: { message: "Failed to read the file" } });
    return send(res, 200, { request_id: "r1", transcript: file.size === 7 ? "fuck this" : "what is a 404", language_code: "en-IN" });
  }

  // ---------------------------------------------------- Sarvam TTS
  if (url.pathname === "/text-to-speech" && req.method === "POST") {
    if (req.headers["api-subscription-key"] !== "test-sarvam") return send(res, 403, { error: { code: "invalid_api_key_error" } });
    const body = JSON.parse(await readBody(req));
    last.tts = { contentType: req.headers["content-type"], ...body };
    return send(res, 200, { request_id: "r2", audios: [Buffer.from("ID3-fake-mp3-bytes").toString("base64")] });
  }

  // ---------------------------------------------------- Gemini generateContent
  const m = url.pathname.match(/^\/v1beta\/models\/([^:]+):generateContent$/);
  if (m && req.method === "POST") {
    if (req.headers["x-goog-api-key"] !== "test-gemini") return send(res, 403, { error: { message: "bad key" } });
    const body = JSON.parse(await readBody(req));
    const userTurns = (body.contents ?? []).filter((c) => c.role === "user");
    const lastUser = userTurns[userTurns.length - 1]?.parts?.[0]?.text ?? "";
    last.gemini = {
      model: m[1],
      systemInstruction: body.system_instruction?.parts?.[0]?.text ?? "",
      contentsRoles: (body.contents ?? []).map((c) => c.role),
      lastUser,
      safety: body.safetySettings,
      maxOutputTokens: body.generationConfig?.maxOutputTokens,
      hasTemperature: body.generationConfig && "temperature" in body.generationConfig,
    };
    const wrap = (text) => send(res, 200, { candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text }] } }] });
    if (lastUser.includes("blockprompt")) return send(res, 200, { promptFeedback: { blockReason: "SAFETY" } });
    if (lastUser.includes("blockreply")) return send(res, 200, { candidates: [{ finishReason: "SAFETY" }] });
    if (lastUser.includes("http500")) return send(res, 500, { error: { message: "boom" } });
    if (lastUser.includes("badjson")) return wrap("Mrrp! Try the menu, it is nice.");
    if (lastUser.includes("evilroute")) return wrap('{"text":"Go there!","emotion":"EVIL","route":"https://evil.example/x"}');
    if (lastUser.includes("markup")) return wrap('{"text":"<b>Hi</b> **there**, mrrp!","emotion":"happy","route":"menu"}');
    if (lastUser.includes("rudereply")) return wrap('{"text":"fuck off","emotion":"calm","route":null}');
    if (lastUser.includes("mixedscript")) return wrap('{"text":"क्या तुम हमारे cats पेज पर चलना चाहोगे?","emotion":"happy","route":"cats"}');
    if (lastUser.includes("goodhindi")) return wrap('{"text":"म्रप! चलो मेन्यू देखते हैं।","emotion":"happy","route":"menu"}');
    const sys = last.gemini.systemInstruction;
    if (sys.includes("Hindi in Devanagari")) return wrap('{"text":"म्रप! चलो मेन्यू देखते हैं।","emotion":"happy","route":"menu"}');
    if (sys.includes("Japanese script")) return wrap('{"text":"んにゃ、メニューをみてみよう。","emotion":"happy","route":"menu"}');
    return wrap('```json\n{"text":"Mrrp! Try The Menu, it is lovely.","emotion":"happy","route":"menu"}\n```');
  }

  send(res, 404, { error: "not found" });
});

function readBody(req) {
  return new Promise((resolve) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => resolve(b));
  });
}

server.listen(PORT, () => console.log(`mock upstream listening on :${PORT}`));
