# Zero-cost in-browser voice (STT + TTS) for Mochi and the player: browser-native and on-device options

Research date: 2026-11-29. Items marked **[UNVERIFIED]** come from training knowledge or a single weak source and should be re-checked before anyone relies on them. caniuse version ranges include future/beta versions, so "Chrome 25–161" means "every version caniuse tracks."
(Note: saved on D: because drive C: was full, per the coordinator's instruction.)

## 1. Web Speech API SpeechRecognition: support, privacy, network, on-device mode, bugs

### Takeaway
Speech recognition is the weakest part of the stack. It works in Chrome (desktop and Android), Safari 14.1+/iOS 14.5+ and Samsung Internet, but **by default it is cloud-based** (Google for Chrome, Apple/Siri for Safari). It fails in Brave, has had regional outages in Edge, and is off by default in shipping Firefox, though Mozilla is now shipping an on-device-only version for desktop. On-device mode (`processLocally` + `available()`/`install()`) exists in desktop Chrome but returns "unavailable" on Chrome Android as of May 2026. Treat mic input as a progressive enhancement and keep typing/dialogue options as the main input path.

### Cited Findings
**Support matrix (caniuse "speech-recognition"):**
- Chrome 25–161: partial support. Chrome for Android 158: partial. Samsung Internet 4–31: partial. Safari 14.1–27.3 and TP: partial. iOS Safari 14.5–27.2: partial. Firefox 22–164: "disabled by default". Opera 9–140: not supported. Edge 79–158: listed as "not supported" in the fetched summary. Global usage 88.82%. — [caniuse](https://caniuse.com/speech-recognition)
  - Caveat: the fetched caniuse summary marking Edge 79+ as "not supported" conflicts with Edge forum threads where Edge recognition works and then fails with "network" errors (below). Edge does expose the API but it is unreliable. Re-check caniuse directly.
- MDN marks SpeechRecognition "Limited availability… not Baseline because it does not work in some of the most widely-used browsers." — [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
- Feature-detect with `window.SpeechRecognition || window.webkitSpeechRecognition`. The on-device implementations ship without prefixes. — [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)

**Server vs device:**
- MDN: "On some browsers, speech recognition uses a server-based recognition engine by default. Your audio is sent to a web service for recognition processing, so recognition won't work offline unless you require on-device recognition using `processLocally`." — [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
- MDN lists privacy ("Many users are not comfortable with their speech being sent to a server") and offline failure as drawbacks of server recognition. — [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- Safari: developers report that Siri or Dictation must be enabled for webkitSpeechRecognition to work. A WebKit bug comment says users turn on the service by enabling Siri or Dictation in Settings. — [Apple Dev Forums 690575](https://developer.apple.com/forums/thread/690575); [WebKit bug 225298](https://bugs.webkit.org/show_bug.cgi?id=225298)
- A developer testing on macOS 26 reports Safari prompts about sending data to Apple and transcription fails with Wi-Fi off. — [addpipe blog: Apple SpeechAnalyzer](https://blog.addpipe.com/apple-speechanalyzer-api/). Apple's privacy page says that without an on-device indicator, what you say is sent to and processed by Apple. — [Apple Siri, Dictation & Privacy](https://www.apple.com/legal/privacy/data/en/ask-siri-dictation)
- Brave: a long-running GitHub issue asks why the speech API works in Chromium but not Brave. Recognition fails there (typically with a `network` error). — [brave-browser #2802](https://github.com/brave/brave-browser/issues/2802)
- Edge: from about April 22, 2026, Edge 147/148 users in many countries (Spain, Italy, Turkey, Mexico, Poland, US, Japan, Austria, Greece) got persistent "Network error" from speech recognition while Chrome worked. Microsoft said on June 24, 2026 that it "should be fixed". No user confirmation followed in the thread. — [Microsoft Tech Community](https://techcommunity.microsoft.com/discussions/edgeinsiderdiscussions/web-speech-api-not-working-in-edge-v-147/4514880)

**On-device mode (new spec surface):**
- API: `recognition.processLocally = true` (default false). `SpeechRecognition.available({langs, processLocally})` resolves to "available" | "downloadable" | "downloading" | "unavailable". `SpeechRecognition.install({langs, processLocally})` returns `Promise<boolean>`. Starting with `processLocally=true` and no installed pack fires `error` with `service-not-allowed`. — [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API); [WebAudio/web-speech-api explainer](https://github.com/WebAudio/web-speech-api/blob/main/explainers/on-device-speech-recognition.md)
- `available()`/`install()` are gated by the `on-device-speech-recognition` Permissions-Policy (default allowlist `self`). If blocked, `available()` resolves "unavailable" and `install()` rejects with NotAllowedError. Both also take a `quality` option (command vs dictation). — [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- Explainer: "neither raw audio nor transcriptions leave the user's device". User agents "must implement privacy-preserving countermeasures" against fingerprinting, reusing the Translation API's masking. — [explainer](https://github.com/WebAudio/web-speech-api/blob/main/explainers/on-device-speech-recognition.md)
- Chrome's original intent to ship (Jan 2025) targeted Chrome 135 desktop (Win/Mac/Linux), with ChromeOS later and Android not listed. Language packs are about 60 MB each, one copy per browser. Downloads use the same permission UI as Translator API packs. The API names were different then (`installOnDeviceSpeechRecognition`, `SpeechRecognitionMode "ondevice-only"`) and were later renamed to the current spec names. — [blink-dev Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM)
- Exact shipping milestone is disputed: secondary sources give Chrome 139 (Aug 2025) or "Chrome 130+". — [web search summary incl. modernwebweekly](https://modernwebweekly.substack.com/p/on-device-speech-recognition-in-pwas); [h3manth.com lipi (Jul 2026), says "Chrome 130+ with language pack installed"](https://h3manth.com/scribe/lipi-architecture/). **[UNVERIFIED exact version]**
- Chrome/Brave Android (May 11, 2026): the constructor plus `available`/`install` exist, but `available({langs:['en-US'], processLocally:true})` returns "unavailable" because on-device models aren't shipped on Android. Samsung Internet exposes only legacy `webkitSpeechRecognition` (cloud), and `start()` works there. — [bagrounds.org Word Meter RCA](https://bagrounds.org/ai-blog/2026-05-11-1-word-meter-android-rca)
- Firefox: Mozilla's "Intent to prototype and ship Web Speech: SpeechRecognition (on device)" was posted Sept 16, 2026. It describes a "strictly on device implementation" and says the team "intend[s] to ship this in 161 on all desktop platforms". Android is tracked separately (bug 1244242). — [mozilla dev-platform](https://groups.google.com/a/mozilla.org/g/dev-platform/c/6f4l8P9hO6o). A news item says **Firefox 160** (released "10 November", year not stated) added on-device desktop recognition with 40 languages, a one-time download per language and offline use, but no Android support. — [techenclave](https://techenclave.com/news/items/firefox-160-adds-on-device-speech-recognition-on-desktop). **Conflict: 160 vs 161.** caniuse still shows Firefox as "disabled by default" through 164. **[UNVERIFIED whether it is live in release Firefox today]**

**Features and options:**
- `interimResults` returns non-final results (`isFinal === false`). `continuous` defaults to false. `maxAlternatives` defaults to 1. Grammars are deprecated and have no effect. `phrases` (contextual biasing via `SpeechRecognitionPhrase(phrase, boost 0–10)`) can bias toward game words like "Mochi" and "meow". — [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition); [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- Chrome's on-device language list is user-agent dependent. — [explainer](https://github.com/WebAudio/web-speech-api/blob/main/explainers/on-device-speech-recognition.md)

**Known iOS/Safari bugs:**
- An Apple developer thread reports problems "isolated to the continuous setting". Another thread finds interimResults behavior on iOS Safari unclear. — [Apple Dev Forums 775699](https://developer.apple.com/forums/thread/775699); [Apple Dev Forums 694847](https://developer.apple.com/forums/thread/694847)
- WebKit bug 220073: recognition aborts when the page becomes invisible. — [WebKit 220073](https://bugs.webkit.org/show_bug.cgi?id=220073)
- WebKit bug 239816: the API works in iOS Safari but not in other WKWebView-based browsers. This matters because Chrome/Firefox on iOS are WebKit wrappers. — [WebKit 239816](https://bugs.webkit.org/show_bug.cgi?id=239816)
- Safari 17.1 issues were reported. Recognition is slow on iPhone 14. — [Apple Discussions 255492924](https://discussions.apple.com/thread/255492924); [Apple Dev Forums 720866](https://developer.apple.com/forums/thread/720866)

### Inferences
- For "judges poke on random browsers": recognition works on Chrome desktop/Android and Samsung Internet, probably works on Safari desktop/iOS (if Siri/Dictation is on), is flaky on Edge, broken on Brave, and on Firefox depends on version. The page must never assume mic STT works. Show a mic button only after feature detection, and degrade to the text box on any `error` (`network`, `not-allowed`, `service-not-allowed`, `no-speech`, `aborted`).
- Use short, single-utterance sessions (`continuous=false`, push-to-talk) with `interimResults=true` for live captions. This avoids the iOS continuous-mode bugs and the background-abort issue.
- Don't trigger `install()` of a roughly 60 MB language pack on a 404 page. Use on-device only if `available()` already returns "available", otherwise use cloud mode (with privacy copy) or no STT.
- `hi-IN` and `ja-JP`: the cloud Chrome engine historically supports both **[UNVERIFIED for 2026]**. On-device language coverage is UA-dependent, and Firefox reports 40 languages without listing them.

### Gaps
- No primary Chrome release note confirming the exact milestone of the renamed `processLocally`/`available`/`install` surface (139 vs others).
- Whether Firefox 160/161 on-device recognition is on by default in release, its model size, and its language list.
- Whether recognition requires a secure context and a user gesture. MDN's guide doesn't say. In practice mic access requires HTTPS (Vercel provides it) and Chrome shows a mic permission prompt on `start()` **[UNVERIFIED from a primary source in this session]**.
- No confirmed Hindi/Japanese accuracy data for any engine.

## 2. SpeechSynthesis (TTS): support, voices, cute pitch, bugs

### Takeaway
SpeechSynthesis is nearly universal (about 95.6% global per caniuse, including Firefox, Safari, iOS, Android, Samsung). Voices differ by OS. Chrome loads them asynchronously (`voiceschanged`), iOS and Chrome both need a user gesture before the first `speak()`, and Chrome cuts off long utterances after about 15 s. For a 404-page character, short lines with pitch around 1.6–2.0 and rate around 1.1 make a passable "cute" voice. The result sounds very different on each device, so it suits the *player* voice better than Mochi's signature voice.

### Cited Findings
- caniuse speech-synthesis: Chrome 33+, Edge 14–18 and 79+, Safari 7+, iOS Safari 7+, Firefox 49+, Firefox Android 161, Chrome Android 158, Samsung Internet 5+, Opera 27+. Not supported in Opera Mini or UC Browser for Android. Global 95.64%. — [caniuse](https://caniuse.com/speech-synthesis)
- Chrome requires waiting for `voiceschanged` before `getVoices()` returns the list. MDN pattern: call `populateVoiceList()` and also assign `speechSynthesis.onvoiceschanged = populateVoiceList`. — [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- MDN demo slider ranges: pitch 0–2 (default 1) and rate 0.5–2 (default 1), assigned to `SpeechSynthesisUtterance.pitch`/`.rate`. — [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- Chrome 15-second cutoff: Chrome has cut off speech after about 15 s since v55 on Windows/Ubuntu. — [w3cub caniuse mirror](https://docs.w3cub.com/browser_support_tables/speech-synthesis). The workaround is calling pause()+resume() every ~14 s from `onstart`. — [Caktus Group, Nov 2025](https://www.caktusgroup.com/blog/2025/11/03/the-halting-problem/). The workaround breaks on Android Chrome (speech stops without end/cancel events). The cutoff mainly affects non-local (Google network) voices, not Microsoft voices. — [phetsims/utterance-queue #60](https://github.com/phetsims/utterance-queue/issues/60). Chunking text into short utterances is the other common fix. — [woollsta gist](https://gist.github.com/woollsta/2d146f13878a301b36d7)
- User activation: Chromium deprecated and then removed `speechSynthesis.speak()` without user activation. — [blink-dev Intent to Remove](https://groups.google.com/a/chromium.org/g/blink-dev/c/WsnBm53M4Pc); [Intent to Deprecate](https://groups.google.com/a/chromium.org/g/blink-dev/c/XpkevOngqUs) (removal milestone about Chrome 71 **[UNVERIFIED]**).
- iOS always requires a gesture for SpeechSynthesis to speak. — [WebKit bug 223473](https://bugs.webkit.org/show_bug.cgi?id=223473). The common workaround is to speak a short or silent utterance inside the first click/touchend, after which programmatic calls work. — [Stack Overflow mirror](https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/42181624/calling-speech-api-in-ios-safari-from-callback)
- iOS Safari ducks other audio for about 1 s after speaking. This would affect background music and blips. — [WebKit bug 278598](https://bugs.webkit.org/show_bug.cgi?id=278598) (as summarized in search results)

### Inferences
- The opt-in "Turn on voices" click is the user gesture. Call a short `speechSynthesis.speak()` (or silent utterance) and `AudioContext.resume()` inside that same handler to unlock both systems on iOS and Chrome.
- Keep every line under about 12 s (one or two sentences). This sidesteps the Chrome cutoff without fragile pause/resume hacks.
- Voice picking: filter `getVoices()` by `lang` prefix ("en", "hi", "ja"). Prefer `localService === true` voices, which work offline and fire boundary events more reliably **[UNVERIFIED]**. Pick different voices or pitches for Mochi and the player (for example player pitch 1.0 / rate 1.0, Mochi pitch 1.8 / rate 1.15).
- Some Linux/Firefox setups return an empty voice list (no speech-dispatcher). The code must handle `getVoices().length === 0` by falling back to blips **[UNVERIFIED for 2026]**.

### Gaps
- No authoritative 2026 list of Hindi/Japanese voices per OS. From experience: Chrome desktop's Google voices include Hindi and Japanese, Windows needs installed language packs, and iOS/macOS ship Japanese and Hindi voices (some need download) **[UNVERIFIED]**.
- No measured `speak()`-to-audio latency figures were found.

## 3. On-device ML models (Whisper, Moonshine, Kokoro, Piper, Vosk): size, speed, phones

### Takeaway
On-device models are free and private, but every option is a 30–100+ MB download, with seconds of warm-up and uncertain phone performance. That is not acceptable as a default on a "load fast" 404 page. They are viable only as an explicit, lazy-loaded "high-quality voice" toggle after opt-in, inside a Web Worker. The best small choices are Moonshine Tiny (about 30 MB quantized, STT) and Kokoro-82M q8 (about 92 MB, TTS, English only through kokoro-js).

### Cited Findings
**Whisper tiny.en (transformers.js ONNX, onnx-community/whisper-tiny.en):** encoder 32.9 MB fp32, 16.5 MB fp16, 10.1 MB int8/quantized, 9.02 MB q4. The decoder_model_merged is 119 MB fp32, 59.6 MB fp16, 30.7 MB int8/quantized. So a quantized total is about 41 MB. — [HF file listing](https://huggingface.co/onnx-community/whisper-tiny.en/tree/main/onnx)
- Whisper Small is about 240 MB and cached after first download. One app (Jul 2026) used the fallback chain on-device Web Speech → cloud Web Speech → Whisper, preloading Whisper with `requestIdleCallback`. — [h3manth.com lipi](https://h3manth.com/scribe/lipi-architecture/)

**Moonshine:**
- Moonshine Tiny has about 27.1M parameters vs 37.8M for Whisper Tiny, needs about 0.7x the FLOPs, and has about 48% lower WER/CER on average than Whisper Tiny (authors' claim). — [arXiv 2509.02523](https://arxiv.org/html/2509.02523v1)
- Native latency (vendor docs): Moonshine Tiny Streaming 34 ms vs Whisper Tiny 277 ms on a MacBook Pro M1, and 237 ms vs 5,863 ms on a Raspberry Pi 5. Quantized Moonshine Tiny is about 30 MB total. — [Moonshine docs (mintlify)](https://www.mintlify.com/moonshine-ai/moonshine/concepts/models)
- It runs in transformers.js via `onnx-community/moonshine-tiny-ONNX`, and a MoonshineJS library and web demo exist. — [HF moonshine-tiny-ONNX](https://huggingface.co/onnx-community/moonshine-tiny-ONNX); [usefulsensors/moonshine](https://github.com/usefulsensors/moonshine). License: MIT for code and English models **[UNVERIFIED in this session; check the repo]**.

**Kokoro (kokoro-js):**
- Model: `onnx-community/Kokoro-82M-v1.0-ONNX`, 82M params. dtype options: fp32, fp16, q8, q4, q4f16. Device: wasm or webgpu (fp32 recommended for webgpu). Streaming is supported via `TextSplitterStream`/`tts.stream()`. — [kokoro-js README](https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/README.md)
- Sizes: fp32 326 MB and fp16 163 MB (HF model card). q8 is about 92 MB per a third-party doc. — [HF Kokoro-82M-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-ONNX); [micdrop Kokoro doc](https://micdrop.dev/docs/ai-integration/provided-integrations/kokoro)
- Voices: 28 listed English voices (20 American, e.g. af_heart, af_bella, af_nicole, af_sky, am_puck; 8 British, e.g. bf_lily, bm_fable). kokoro-js phonemizes with English rules only, so Japanese/Hindi are not practical through it. — [kokoro-js README](https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/README.md); [micdrop](https://micdrop.dev/docs/ai-integration/provided-integrations/kokoro)
- License: Apache-2.0 (npm listing and model card). — [npm kokoro-js](https://npmjs.com/package/kokoro-js); [HF model card](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)
- Speed (weak, conflicting sources): about 1.5–2x realtime on WebGPU and 0.8–1x on WASM on an M4 MacBook Pro / Chrome 134. — [offlinetts.com benchmark](https://offlinetts.com/blog/browser-tts-showdown-kokoro-piper-kitten/). RTF about 0.2–0.4 on M2 Air WebGPU fp32 and about 1.1 on a mid-range x86 laptop WASM q8. — [voicechanger.live benchmarks](https://voicechanger.live/text-to-speech/benchmarks). Xenova claims "10 seconds of speech in ~1 second" on WebGPU (no hardware stated). — [HF post](https://huggingface.co/posts/Xenova/503648859052804). No phone benchmarks were found.

### Inferences
- On a mid-range Android phone over 3G/4G, a 30–100 MB download plus WASM inference at or below realtime means a multi-second wait before Mochi's first word. That breaks a "cute instant reply" feel. Recommendation: don't ship ML models in the 24 h build, or ship only behind a "Download HD voice (≈90 MB)" toggle.
- If used, load only after opt-in via dynamic `import()` inside a Worker, cache with the Cache API (transformers.js caches by default), and keep blips/Web Speech running until the model is ready.

### Gaps
- Piper WASM (piper-tts-web / vits-web) and Vosk-browser (vosk-browser, Apache-2.0, small English model about 40 MB) were not researched in this session. Sizes and licenses are **[UNVERIFIED]**. Piper voices are typically 15–60 MB ONNX each, and Piper itself was MIT (later GPL for piper1-gpl) **[UNVERIFIED]**.
- No measured mobile latency for any of these models in the browser.

## 4. Animalese / blip procedural voices: technique, libraries, licenses

### Takeaway
Procedural blip voices are the best fit for Mochi's default voice. They need zero network (oscillators) or a tiny sample set, work in every browser with Web Audio, are charming and language-agnostic (Hindi/Japanese text just blips), and pair naturally with typewriter captions. The player can get a lower-pitched or different-waveform blip, and Web Speech TTS can be an optional "real words" mode.

### Cited Findings
- Undertale-style: each character has a unique voice made of a single sound played as each letter is printed. Hook it into the typewriter loop that already iterates per character. — [web search summary of Yarn Spinner/itch devlogs](https://itch.io/devlog/314373/how-to-animal-crossing-dialogue-sounds.amp)
- Animal Crossing-style technique: record 26 letter clips (plus a blank slot). Index by `char.toUpperCase().charCodeAt(0) - 65`. Non-letters map to silence to preserve pauses, and digits pick a random letter. Swap c/s to k/z. Set pitch around 2 and vary ±0.5 per character. Bob or scale the head on each blip. — [itch.io devlog by geolojosh](https://itch.io/devlog/314373/how-to-animal-crossing-dialogue-sounds.amp)
- MDN's Web Audio "Advanced techniques" page covers oscillators, envelopes and scheduling, which is enough to build blips with no samples. — [MDN Advanced techniques](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques)
- Libraries:
  - Acedio/animalese.js approximates villager speech, renders WAV via riffwave.js and plays it through `<audio>`, and ships one `animalese.wav` sample. Disclaimer: "not affiliated with Nintendo". A LICENSE.md exists but its contents weren't visible in the fetch. — [GitHub Acedio/animalese.js](https://github.com/Acedio/animalese.js). **[License UNVERIFIED]**
  - npm `animalese-tts` v1.1.3 is MIT. — [jsDelivr animalese-tts](https://www.jsdelivr.com/package/npm/animalese-tts)
  - npm `animalese-web` is a ground-up modern rewrite that credits Acedio's sample library. — [pkgstats animalese-web](https://www.pkgstats.com/pkg:animalese-web) (license not confirmed)
  - `retro-sound.js` is a builder over the four basic Web Audio oscillators. `wafxr` is a Web Audio sfx generator. — [npm retro-sound](https://npmjs.com/package/retro-sound); [fenomas/wafxr](https://github.com/fenomas/wafxr)

### Inferences
- Simplest legally clean route: write a roughly 40-line oscillator blip. One `OscillatorNode` (triangle or square) per visible non-space character, a 30–60 ms gain envelope, and pitch chosen by hashing the character into a pentatonic scale around a base frequency. Mochi gets about 600–900 Hz triangle, the player about 250–400 Hz square or sine. Throttle to one blip every 2–3 characters. No samples means no licensing risk from Nintendo-derived audio.
- Avoid shipping animalese.js's sample unless its LICENSE is confirmed. The sample's provenance is ambiguous.
- Captions come for free: the typewriter text *is* the caption, and blip timing is driven by it.

### Gaps
- No confirmed license for Acedio/animalese.js or animalese-web.
- No Celeste-specific sound design documentation was found.

## 5. Mouth/bob animation sync

### Takeaway
For blips and ML TTS (Web Audio sources), drive Mochi's mouth, ears or head bob from an `AnalyserNode` (RMS of the time-domain data each frame) or directly from per-character blip events. SpeechSynthesis exposes no audio stream, so its only sync hook is `boundary` events, which are inconsistent across browsers and voices. A fallback "talking" animation between `start` and `end` events is required.

### Cited Findings
- `boundary` fires when the utterance reaches a word or sentence boundary. It is a `SpeechSynthesisEvent` with `name` and `elapsedTime` (plus `charIndex`/`charLength` in the spec). MDN marks it "Limited availability", not Baseline. — [MDN boundary event](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/boundary_event)
- The PhET thread notes Google network voices behave differently from local voices on Chrome desktop (cutoff), which suggests event behavior varies by voice type. — [phetsims/utterance-queue #60](https://github.com/phetsims/utterance-queue/issues/60)

### Inferences
- Implementation: on `utterance.onstart` start a procedural "talking" bob (sine-wave scale plus random jitter). On `onboundary` (word), pulse the bob and advance the caption highlight using `charIndex`. On `onend`/`onerror`, stop. If no boundary events arrive within about 300 ms of start, fall back to a time-based caption reveal (≈ chars ÷ (14 × rate) per second) **[heuristic]**.
- For blips, the blip trigger itself is the animation event, so no analyser is needed.

### Gaps
- No current per-browser matrix for `boundary` support was retrievable (MDN's compat table didn't load). From experience, Chrome local voices and Safari fire word boundaries, Chrome's Google network voices often don't, and Firefox fires them on most platforms **[UNVERIFIED]**.

## 6. Microphone UX: permissions, push-to-talk, privacy, accessibility

### Takeaway
Use push-to-talk (hold or tap a big mic button, or Space/Enter when it is focused) with a visible "listening" state and live interim captions. Show privacy copy that admits cloud processing ("your voice may be sent to Google/Apple to turn it into text"). Always keep a text input and dialogue buttons as equivalent keyboard-accessible paths. If permission is denied or an error occurs, fall back silently to typing with a friendly message.

### Cited Findings
- Server recognition sends audio off-device, and MDN flags privacy discomfort. — [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- Recognition aborts on iOS when the page becomes invisible, so the UI must reset on `end`/`error`. — [WebKit 220073](https://bugs.webkit.org/show_bug.cgi?id=220073)
- On-device install uses a browser permission UI like the Translator API's language-pack downloads. — [blink-dev Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM)
- The `phrases` biasing API can raise recognition of game-specific words. — [MDN Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)

### Inferences
- Don't call `getUserMedia` separately when using Web Speech. `recognition.start()` triggers its own mic prompt in Chrome/Safari. Call `getUserMedia` only if feeding Whisper/Moonshine or driving a mic-level meter.
- Ask for the mic only on the first mic-button press (never on load). Before the prompt, show one line of copy: "Mochi listens only while you hold the button. Your browser may send the audio to Google/Apple to turn it into text."
- Error mapping: `not-allowed`/`service-not-allowed` → "No mic? Type to Mochi instead." and hide the mic button. `network` → "Mochi can't hear right now (offline speech isn't available here). Type instead." `no-speech` → "I didn't catch that."
- Accessibility: the mic button is a real `<button aria-pressed>` with an `aria-live="polite"` caption region. Captions show for both speakers, with labels "Mochi:" and "You:". The text input stays visible at 360 px. Respect `prefers-reduced-motion` for the listening pulse.

### Gaps
- No primary source fetched this session on `getUserMedia` permission prompt behavior per browser (secure-context requirement is standard knowledge **[UNVERIFIED here]**).

## 7. Recommended fallback chain

### Takeaway
Default to fully local, zero-network blip voices. Add Web Speech TTS as an opt-in "real voice" for both speakers, and Web Speech STT as an opt-in, feature-detected push-to-talk. Never auto-load ML models. Text input and dialogue buttons are the guaranteed path.

### Cited Findings
- SpeechSynthesis has about 95.6% support vs about 88.8% (partial) for SpeechRecognition, with recognition broken in Brave and flaky in Edge. — [caniuse synthesis](https://caniuse.com/speech-synthesis); [caniuse recognition](https://caniuse.com/speech-recognition); [brave #2802](https://github.com/brave/brave-browser/issues/2802); [Edge thread](https://techcommunity.microsoft.com/discussions/edgeinsiderdiscussions/web-speech-api-not-working-in-edge-v-147/4514880)
- A real-world chain from Jul 2026: on-device Web Speech → cloud Web Speech → Whisper. — [h3manth.com lipi](https://h3manth.com/scribe/lipi-architecture/)
- Production apps auto-fall back from on-device to cloud when `available()` says "unavailable" (Android). — [bagrounds.org](https://bagrounds.org/ai-blog/2026-05-11-1-word-meter-android-rca)

### Inferences
**Output (Mochi and player voices):**
1. Muted by default (visible mute toggle, keyboard focusable). Captions always on.
2. On opt-in click, inside the handler: `audioCtx.resume()` and a primer `speechSynthesis.speak()` (iOS/Chrome unlock).
3. Tier A (default when unmuted): Web Audio oscillator blips. Mochi high and chirpy, the player low and soft. Zero bytes, every browser, any language.
4. Tier B (setting "Real voices"): SpeechSynthesis with Mochi at pitch about 1.8 / rate 1.1 and the player at pitch about 1.0. Pick voices by `lang` after `voiceschanged` (with a timeout of about 1 s). If no voices or an `onerror`, drop back to Tier A for that line. Keep lines under 12 s.
5. Tier C (optional "HD voice" download, post-hackathon): kokoro-js q8 in a Worker, English only, about 92 MB, WebGPU if available.

**Input (player → Mochi):**
1. Always: dialogue option buttons plus a free-text box (keyboard and 360 px friendly). A picked option is spoken in the player's voice through the active output tier.
2. If `SpeechRecognition || webkitSpeechRecognition` exists: show the mic button. On press, if the standard API exists, try `available({langs:[lang], processLocally:true})`. If it returns "available", use on-device. Otherwise use cloud mode with privacy copy. Never auto-`install()`.
3. `continuous=false`, `interimResults=true`, `phrases` biased to game words, push-to-talk. On any error, hide or disable the mic and focus the text box.
4. (Optional, not for 24 h) Moonshine Tiny (about 30 MB) or Whisper tiny.en quantized (about 41 MB) via transformers.js for Firefox/Brave, only behind an explicit download prompt.

**Zero console errors:** wrap every `speechSynthesis`/recognition call in try/catch and feature checks. Attach `onerror` handlers so `network`/`not-allowed` don't surface as uncaught rejections. Don't call `getVoices()`-dependent code before `voiceschanged`. Never call `speak()` before the user gesture (Chrome logs a deprecation/blocked warning otherwise **[UNVERIFIED wording]**).

### Gaps
- Real-device verification of the full chain on Brave, Firefox 160/161, Samsung Internet and iOS 26/27 was not possible in this session.
