# haX.baby 404 Hackathon — Tailored Project Context (`FILE 04-B · Cute`)

> **Official Brief:** [`https://hax.baby/hack404/problem`](https://hax.baby/hack404/problem) · [`https://hax.baby/hack404`](https://hax.baby/hack404)  
> **Event:** 404 Hackathon (`haX.baby` · Transmission #002)  
> **Sprint Window:** 29 Nov 2026, 17:17 IST -> 30 Nov 2026, 17:17 IST (24 hours)  
> **Submissions Open:** 30 Nov 2026, 05:17 IST -> 17:17 IST sharp (late submissions return `410 Gone`)

---

## 1. Selected Project Profile

| Decision | Selection |
| :--- | :--- |
| **Selected World** | **`FILE 04-B` · Cute** (*"The Pocket Post Office"* tone & aesthetic) |
| **Project Type** | Standalone micro-site built exclusively for the 404 Hackathon |
| **Team Size** | **2 builders** (both must register on `haX.baby` and join one team via dashboard join code) |
| **Recommended Host & Stack** | **Next.js (App Router) on Vercel** *(native HTTP `404` on shallow & nested routes + serverless API support if adding a shared guestbook)* |
| **Persistence ("maybe")** | Designed to work **zero-backend first**, with an easy plug-in option for a persistent **Guestbook of the Lost** via Vercel KV / Upstash Redis / Turso |

---

## 2. Non-Negotiable Containment Gates (Pass / Fail)

> **Failing any single gate disqualifies the entry from ranking.**

1. **GATE 01 — Missing routes render your 404:** Both shallow (`/ghost`) and nested (`/deep/lost/page`) invented URLs on the live domain must serve the custom 404 experience.
2. **GATE 02 — Document status is true HTTP `404`:** Verified via `curl -I` and browser DevTools → **Network** → **Doc** filter (with hard reload). Never return `200 OK` and never `302` redirect to `/404`. Real routes (`/`) and static assets (`/favicon.ico`, CSS, JS, fonts, images) must still return `200 OK` even when loaded from nested missing paths.
3. **GATE 03 — Crafted during the 24h sprint:** All submitted design and code must be created inside the 29–30 Nov 2026 sprint window.
4. **GATE 04 — Honest AI disclosure, credits & safety:** Disclose every AI tool used and what it assisted with; credit open-source libraries/fonts/assets; no trackers, pop-up traps, harmful/explicit/gory content, or unmuted auto-playing audio.

---

## 3. Core Deliverables & Judging Rubric (100 Points)

Your deliverable is **one deployed error page** paired with a small working standalone micro-site (`/` + real suggested pages) so escape routes and URL suggestions actually land on real `200 OK` destinations.

> **Tie-breaker order:** 1st **Weirdness & originality** -> 2nd **Helpfulness while lost**.

| Weight | Criterion | What Judges Check | How Our **Cute** Build Wins |
| :---: | :--- | :--- | :--- |
| **30 pts** | **Weirdness & originality** | Memorable concept (not a template with a joke); surprises on visit 1 and visit 3; commits to its own strange logic | Stand out from dark/glitch/CRT entries with warm tactile stationery + dynamically turning the *visitor's exact broken URL* into a custom physical artifact/parcel that changes every visit. |
| **20 pts** | **Helpfulness while lost** | Explains what broke in human words; visible Home/Back/suggested route working in a **fresh tab with zero history**; true HTTP `404` | Plain-language explanation visible immediately without clicking anything; always-visible Home button (`<a href="/">`); smart fuzzy URL matcher suggesting real routes. |
| **20 pts** | **Craft & code quality** | Clean repo + runnable `README.md`; zero console errors or broken assets; responsive at `360px` phone & `1440px` desktop | Clean Next.js/Vercel structure, zero broken relative paths, responsive paper-desk layout, modular SVG/Web Audio utilities. |
| **15 pts** | **Delight & interaction** | Rewarding discovery worth screenshotting; thoughtful motion/sound/copy timing | Tactile multi-step micro-interaction (pet Mochi, gather the H-O-M-E letters, hold-to-open wax-seal door, read the adopted cat's postcard) + gentle procedural Web Audio with visible mute. |
| **15 pts** | **Accessibility & performance** | Keyboard (`Tab`, `Enter`, `Space`, `Esc`) & screen-reader (`aria-live`) friendly; `prefers-reduced-motion`; WCAG contrast; fast load | High-contrast strawberry ink on cream paper; full keyboard focus indicators; accessible labels on every interactive SVG/prop; instant static/SVG payload. |

---

## 4. `FILE 04-B · Cute` Art Direction & Rules

- **Official Tone & Premise:** Warm paper, helpful characters, and gentle directions back to town. A friendly lost-and-found counter where the visitor helps with one small task and receives clear directions home.
- **Originality Rule:** Use the organizer's sparks (*Clover Lane snail envelope*, *field mouse seed packet*, *miniature bakery pantry*) only to understand the mood — **do not copy them verbatim**. Invent an original setting and character.
- **Craft Guardrails:**
  - **Do:** Make interactions joyful, tactile, and gentle (stamps, paper flaps, pencil notes, warm stamps, clear friendly directions).
  - **Avoid:** Cluttered "sticker soup" where visual noise hides the way home. Someone who skips every interaction must still immediately see what broke and how to get back to `/`.
  - **Anti-Slop:** No generic centered `"Oops! 404"` card, no purple/cyan AI gradients, no spinning astronaut/rocket clichés.

### Official Cute Color Tokens

| Token | Hex | Role & Usage Notes |
| :--- | :--- | :--- |
| **Parcel paper** | `#fff1cb` | Primary page background / stationery surface |
| **Apricot counter** | `#f8c9ba` | Desk counter, secondary cards, envelope & drawer fills |
| **Strawberry ink** | `#592a35` | **Primary readable text, borders, icons, stamp ink** (high contrast against `#fff1cb` and `#f8c9ba`) |
| **Wax stamp** | `#b87579` | Decorative seals, scalloped borders, secondary highlights *(avoid using `#b87579` alone for small body text so WCAG contrast stays strong)* |

*(Typography pairing direction: warm editorial/storybook display serif for headings + crisp readable sans or typewriter/pencilled mono for URL tracking numbers and stamps — loaded cleanly via `next/font` or self-hosted `/fonts` so nested paths never break.)*

---

## 5. Selected Concept & Earlier Pitches

### ✅ Selected — **"Kettle & Kitten" (3D cat-café post office, merged concept)**
- **The World:** Kettle & Kitten is a cat café where you can also adopt the cats. Its pages don't break; they **move out**, the way cats do when they get adopted (adopted = always happy, never sad). A missing URL drops you into a tiny floating paper neighbourhood behind the café, **built from the URL you typed**.
- **The Character:** **Postmaster Mochi**, the café's sleepy postal cat in a tiny postal cap. She talks with you by voice (blips → pre-recorded voices → optional Claude Haiku free talk) and helps you find four runaway letters, **H-O-M-E**, that blew out of her mail sack. Each letter teaches one real reason a 404 happens.
- **Dynamic URL Twist (Visit 1 != Visit 3):** the URL seeds both the neighbourhood and **the cat who moved out** (name, fur, pattern, accessory). `/nope` → a cat named Nope. At the finale the empty lot pops up into that cat's new home and she sends you a postcard with real routes as stamps. Visit 3 is a night world where Mochi calls you a regular.
- **404 rule:** "404" appears only as a postage value, postmark or room number, never as a giant headline.
- **Real routes:** `/`, `/menu`, `/cats`, `/visit`.
- **Full design:** [`reports/Kettle and Kitten 3D 404 concept.md`](reports/Kettle%20and%20Kitten%203D%20404%20concept.md). It keeps every feature of the earlier "Unfound Hollow" 3D concept, reskinned with the Kettle & Kitten characters and theme.

### Earlier pitches (not selected; kept for reference)

### Pitch A (earlier recommendation) — **"The Bureau of Unclaimed Pages" (Tiny Municipal Lost-Property Desk)**
- **The World:** Every mistyped URL on your site lands at a sunlit miniature municipal lost-and-found counter staffed by a polite little **paper-folder / origami pigeon clerk** (custom animated SVG).
- **Dynamic URL Twist (Visit 1 != Visit 3):** Your broken URL (e.g. `/pizza/midnight`) is turned into a physical **Misrouted Parcel Tag** stamped with a tracking ID (`404-PIZ`), weight in characters, and a handwritten pencilled note guessing what you were looking for.
- **Core Interaction (Screenshot Moment):**
  1. Inspect the misrouted parcel on the counter -> lift the wax-sealed forwarding flap or pull the tab.
  2. Stamp it (`FORWARD` / `FILE`) with a satisfying rubber-stamp animation + soft thump sound (if unmuted).
  3. The clerk checks the **Forwarding Index Card Drawer** and hands you a stamped **Ticket Home** linking directly to `/` (or the closest matching real route!).
- **Why It Fits 2 Teammates Best:** Rich SVG desk scene + clear linear micro-story + natural home for all 6 side quests.

### Pitch B — **"404 Mending & Tea Counter" (Tiny Link Repair Shop)**
- **The World:** A cozy desk shopkeeper (a tiny thimble-wearing hedgehog or felt bear) treats broken URLs like torn fabric or tangled ribbon.
- **Core Interaction:** Drop the broken path segments onto a felt mending tray; use a magnifying glass / thread button to "stitch" typos back into working site links while a tiny teacup gently steams.
- **Best If:** You want a stronger emphasis on the *"It knows the way back"* smart URL-repair mechanic as the centerpiece.

### Pitch C — **"The Folding Pocket Map" (Origami Town Cartographer)**
- **The World:** A tactile folded butter-paper town map where missing URLs correspond to an unmapped alley off the edge of town.
- **Core Interaction:** Click/press `Enter` on 3 paper folds to unfold hidden corners of the map, revealing a little paper lantern/compass pointing directly to real pages on the micro-site (`/` and sub-pages).
- **Best If:** You want a sleek, ultra-clean geometric CSS/SVG paper-folding showcase without character illustration.

---

## 6. Optional "Cursed Side Quests" Integration Plan

Pick **3–5** that fit naturally without causing clutter ("sticker soup"):

| Side Quest | Concrete Cute Implementation | Complexity |
| :--- | :--- | :--- |
| **01 · Guestbook of the lost** | **"Postcard Corkboard"** — visitors pin a postcard with a **preset phrase only** ("You'll find it!", "Try the menu, it's nice", "Mochi says hi"), so there is nothing to moderate. Start with 10–15 curated postcards that Mochi reads aloud, and optionally connect a free Vercel KV / Upstash Redis or Turso endpoint via Next.js `/api/guestbook` if you decide yes on persistence. | Medium *(if persisted)* / Low *(local+seed)* |
| **02 · It knows the way back** | **Smart Forwarding Sticker** — run lightweight Levenshtein / token similarity against our real micro-site routes (`/`, `/menu`, `/cats`, `/visit`) and print `"Did you mean the Matcha Latte?"` (→ `/menu`) right on the adopted cat's postcard. | Low (High ROI!) |
| **03 · Sound, with a mute** | **100% Procedural Web Audio** (`AudioContext`, zero MP3 fetches) — silent by default! Visible `"Sound: Off / On"` stamp button in the corner triggers gentle paper rustle, soft rubber-stamp thump, café counter-bell ding, purr, and cozy music-box chime. | Low–Medium |
| **04 · Works offline** | Register a tiny Service Worker (`/sw.js`) that precaches the offline 404 shell & SVG/font assets so even pulling the network plug renders the cozy 404 desk. | Low–Medium |
| **05 · A secret for the curious** | Ring the café counter bell **4 times** (or type `404`, plus a witty `console.log` postal memo from Mochi in DevTools!) to open the **"Night Shift"**: every cat ever generated on this device pads across the counter in a parade. | Low (High Delight!) |
| **06 · Lost in three languages** | Clean postage-stamp switcher (`EN` · `हिन्दी` · `日本語` or `ES`) translating the error message, Mochi's dialogue, the postcard, and the "Back to the café" link. | Low |

---

## 7. Recommended Stack & True HTTP 404 Setup (Vercel)

### Recommended Stack: **Next.js (App Router) + TypeScript + CSS Modules / Vanilla CSS + Vercel**
Why this is the safest, fastest architecture for a 2-person team on Vercel:
- **True HTTP `404` out of the box:** `src/app/not-found.tsx` automatically returns HTTP status `404` for **every** unmatched shallow (`/nope`) and nested (`/a/b/c`) path on Vercel.
- **No relative-path asset bugs:** Next.js serves CSS, JS, and fonts from `/_next/static/...`, so nested 404 URLs never break styling.
- **Built-in working site routes:** We can create `/` (`src/app/page.tsx`) plus the three real Kettle & Kitten routes (`/menu`, `/cats`, `/visit`) that return `200 OK`, making the 404's "escape home" and "suggested route" genuinely functional!
- **Optional serverless guestbook:** One `src/app/api/guestbook/route.ts` handles `GET`/`POST` with zero extra servers.

### Routing Pitfalls to Avoid on Vercel
- **Never** create a catch-all `app/[...slug]/page.tsx` unless it explicitly calls `notFound()`.
- **Never** configure a rewrite `/* -> /index.html` with `200`.
- **Never** rely solely on `window.history.back()` for the escape button — always use `<Link href="/">` or `<a href="/">` so it works in a fresh tab with zero history.
- *(If choosing plain static HTML/Vite instead of Next.js, build a root `404.html` with all assets referenced via leading `/` like `/assets/main.css`, and verify `vercel.json` does NOT have SPA catch-all rewrites.)*

### Mandatory Pre-Submit Verification Commands
```bash
# Replace with deployed Vercel URL before submission
curl -I https://your-project.vercel.app/
curl -I https://your-project.vercel.app/this-route-does-not-exist
curl -I https://your-project.vercel.app/deep/nested/missing/route
```
- `/` must return `HTTP/2 200`.
- Both missing URLs (shallow & nested) must return `HTTP/2 404` — never `200` or `302`.
- Verify in Chrome DevTools → Network (`Doc` filter + hard reload), console error count (`0`), `360px` mobile width, keyboard-only `Tab` + `Enter`, and `prefers-reduced-motion: reduce`.

---

## 8. Suggested 2-Teammate Split & 24-Hour Roadmap

*(From `29 Nov ~18:00 IST` -> Hard Freeze `30 Nov 17:17 IST`)*

### Teammate Split
- **Builder A (Platform, Routing & Mechanics):** Next.js + Vercel deployment, `/` homepage + `/menu`, `/cats`, `/visit`, `not-found.tsx` true `404` verification, smart URL fuzzy matcher, optional `/api/guestbook` + Service Worker offline mode, keyboard/a11y/screen-reader audit, `README.md`.
- **Builder B (Cute World Art, Motion, Copy & Audio):** Postmaster Mochi + seeded adopted-cat kit, tactile paper/envelope/stamp/postcard art in `#fff1cb` / `#f8c9ba` / `#592a35` / `#b87579`, interactive flap/stamp animations + `prefers-reduced-motion` variants, procedural Web Audio helper (silent default + mute toggle), 3-language copy, and hidden counter-bell/console secret.

### Sprint Milestones
1. **Hour 0–2 (`18:00–20:00 IST`):** Lock concept pitch, initialize Next.js repo, deploy empty skeleton + `not-found.tsx` to Vercel early to confirm `HTTP 404` on shallow + nested URLs immediately.
2. **Hour 2–8 (`20:00–02:00 IST`):** Build vertical slice — working `/` home + static Cute 404 layout (`360px` & `1440px`) + clear escape route + core interactive discovery (Mochi, letters, postcard).
3. **Hour 8–14 (`02:00–08:00 IST`, Submissions unlock `05:17 IST`):** Add side quests (smart URL suggestion, Web Audio with mute, 3-language toggle, secret easter egg, optional persistent guestbook + offline SW).
4. **Hour 14–19 (`08:00–13:00 IST`):** Visual polish, typography & contrast check, keyboard-only testing, reduced-motion pass, `README.md` + project story + AI/asset disclosure log.
5. **Hour 19–23 (`13:00–17:00 IST`):** Final Vercel deploy QA (`curl -I` shallow/nested, DevTools Doc check, fresh-tab test, 360px phone test), optional 60s walkthrough video, submit in [`haX.baby` workspace](https://hax.baby/account?view=hack404&section=submission) well before **17:17 IST**!

---

## 9. Submission & AI Disclosure Checklist

- [ ] **Public live URL** (`/` and all real routes + static assets returning `200 OK`)
- [ ] **Verified HTTP `404` broken URL(s)** on the same Vercel host (shallow + nested tested)
- [ ] **Public GitHub repo + runnable `README.md`** (stack, local setup, Vercel `404` routing explanation)
- [ ] **Project story** (Cute world chosen, what our lost destination represents, how the 2-person team built it)
- [ ] **Honest AI disclosure** (list every AI tool used and what it assisted with) + open-source font/library credits
- [ ] **Optional:** 60-second walkthrough recording (interaction, keyboard flow, DevTools `404` Network check)

---

## 10. Official Event Links & Prizes Reference

- **Prizes:** 1st `₹50,000` + Hall of Fame · 2nd `₹25,000` · 3rd `₹10,000` · All valid participants share a `₹4,00,000` `.cv` domain pool via [ola.cv](https://ola.cv) + certificate.
- **Submission Portal:** [`https://hax.baby/account?view=hack404&section=submission`](https://hax.baby/account?view=hack404&section=submission)
- **Team Management:** [`https://hax.baby/account?view=hack404&section=team`](https://hax.baby/account?view=hack404&section=team)
- **Support Channels:** [Discord](https://discord.gg/qpDtChdxPn) · [WhatsApp](https://chat.whatsapp.com/LyVR1Zn7OP8ABWGofxnl6L)
