# AI disclosure

We used AI heavily and say so plainly. Two human team members chose the concept, made every product decision, reviewed the output in a browser and decided what shipped.

## While building

| Tool | What it did |
|---|---|
| **Claude Code** (Anthropic: Claude Opus 5.5, Sonnet 5.5, Haiku 5.5) | Research, concept development, nearly all application code (Next.js, three.js / React Three Fiber, the 404 route, the quest, the dialogue engine), tests and check scripts, content and translations, the README and these docs, and the audits against the hackathon rubric. |
| **Claude** (Anthropic) | The pencil-style illustration set and its generator scripts (`design/`, `public/assets/`, `scripts/svgkit/`; see `design/GALLERY.md`). Two style reference images from the team were used only for mood and were not traced. |

The Hindi and Japanese copy is machine-assisted and has **not** had a native-speaker review yet.

## At runtime (optional, off unless keys are set)

| Service | Used for | When it runs |
|---|---|---|
| Sarvam AI `saaras:v4` | Speech-to-text for the push-to-talk mic | Only when the visitor presses **Talk (mic)** |
| Sarvam AI `bulbul:v3` | Mochi's voice; the 112 pre-recorded clips in `public/voice/` were also made with it | Clips play only with Sound on; live speech only with free chat on |
| Google Gemini `gemini-3.5-flash-lite` (paid tier) | Mochi's free-chat replies | Only after the visitor opts in to "Let Mochi chat freely" |

Without keys, everything falls back to Mochi's scripted, deterministic dialogue. Visitor text is never stored or logged by us. See "Voice and AI" in the README for the safety and spend limits.

## Not made with AI

The 3D models (Sketchfab creators and Poly Haven), the recorded sounds (Wikimedia Commons), the shop photos (Pexels) and the fonts were all made by people and are credited in `site/CREDITS.md` and the README.
