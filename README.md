# Kettle & Kitten: a 3D 404 page

> haX.baby 404 Hackathon · world: **FILE 04-B · Cute** · 24-hour sprint, 29–30 Nov 2026

**Live site:** [hax-baby-3d.vercel.app](https://hax-baby-3d.vercel.app) · broken URL to try: `/deep/nested/missing-route` · repo: this one · [AI disclosure](AI_DISCLOSURE.md) · [asset credits](site/CREDITS.md)

## For judges: 60-second tour

1. Open any missing address, e.g. `/adopt/biscuit`. You get a **real HTTP 404** (no redirect), with the café counter, your broken path printed on a letter, and a plain **Back to the café** link that works in a fresh tab.
2. Ring the counter bell four times (or type `404`) for **the secret parade**. Tap things on the counter: there are 12 hidden finds.
3. Press **Enter cat café →** (or the little door in the counter). The 3D neighbourhood is **built from the URL you typed**: the path segments become the street signs.
4. Press **N** once. Mochi the cat walks you to the four letters **H-O-M-E** by herself, then to the door home. **About 1–2 minutes** start to finish. Everything else is optional.
5. Try `?visit=3` (night: glowing butterflies, you light the lamps), `?lang=hi` / `?lang=ja`, and turn **Sound** on.

| Rubric | Where to look |
|---|---|
| Weirdness & originality | The URL builds the world; missing pages "move out" like adopted cats; a different cat and neighbourhood for every address, always the same one for the same address |
| Helpfulness while lost | Broken path shown, `<a href="/">` home, typo-tolerant "Did you mean…?" finder, HOME quest teaches the 4 real causes of a 404 |
| Craft & code quality | Real 404 for shallow, nested, trailing-slash, `.html`, query and encoded paths (`scripts/check-404.sh`), clean build, no horizontal scroll at 360 px |
| Delight & interaction | Bell parade, 12 counter finds, rigged walking cat, butterfly swarm, visit memory (day → sunset → night), voice |
| Accessibility & performance | Works without JS, skip link, visible focus, aria-live, reduced-motion Story mode, silent by default, 3D island loads only on click, counter starts when idle, works offline, low-data mode |

## The rubric, answered

The five lines of the brief, answered directly, with the evidence a reviewer can check in this repository. Every claim below is in the shipped build; the commands in *Run it locally* reproduce it.

### 404.1 Weirdness & originality (30 pts)

> **Question:** Is this a 404 nobody has seen before? A clear, memorable idea, not a template with a joke on it · surprises on the first visit and still on the third · commits to its own strange logic.

**Answer:** the 404 is not a broken page, it is a page whose cat has moved out — and **the address you typed is the neighbourhood**. The mechanic is the joke; it is not a stock error screen with a cat drawn on it.

- **The URL builds the world.** Each path segment becomes a street sign; the last segment becomes the empty lot and the name of the cat who used to live there. A hash of the path (`xmur3` → `mulberry32`, `src/lib/seed.ts`) drives the island layout, the cat's fur, ears and accessory, so `/adopt/biscuit` is always the same street and the same Biscuit, and every other address is a different one. It is deterministic, not random — there is something to revisit and compare.
- **It commits to its own logic.** Pages "move out" the way cats get adopted: always happy, never sad. The H-O-M-E quest turns the four real causes of a 404 into four places in the world (a typo, a moved page, a broken link, a page taken down on purpose), and the finale builds the adopted cat's new home on the empty lot. See `src/world/`, `src/lib/quest.ts` and `content/`.
- **The first visit surprises; the third still does.** Visit 1 is day, visit 2 is sunset ("You're back! I remember you."), visit 3 is night and Mochi is too sleepy to see, so *you* light the lamps for her (`src/lib/visits.ts`). Ring the counter bell four times — or type `404` — and every cat you have ever met on this device parades past the counter. After the main quest there is a second, optional layer (hide & seek, shy butterflies, a parcel dash) with its own prize.
- **Nothing is a template.** No stock 404 art: the illustration set, the cats, the postcard and the world are drawn in code or as generated SVGs in `public/assets/` (`design/GALLERY.md`). No lorem copy. The visitor's own path is read and written into the letter, the street signs and the cat's name.

### 404.2 Helpfulness while lost (20 pts)

> **Question:** Weird is great. Stranded is not. A visible way home, back, or to search · explains what went wrong in human words · actually returns an HTTP 404 status.

**Answer:** the way home is the first thing on the page, there is a real typo-tolerant search, the copy explains the mistake in plain words, and the response is a genuine HTTP 404 — not a 200 with a sad face.

- **A visible way home, first.** `<a href="/">← Back to the café</a>` is server-rendered in `public/lost.html`; it works with JavaScript off, in a fresh tab, and on a deeply nested URL (every asset path is absolute). The nav also lists Home, Menu, Our Cats and Visit on every screen.
- **Search, for when they know what they wanted.** A visible "Where were you headed?" finder matches typos against the real pages **and** the 17 shop products entirely in the browser (`public/js/routes.js`), and offers "Did you mean The Menu?" instead of a dead end. It is a real `<form role="search">` with a status line, usable by keyboard and screen reader.
- **Human words, and the visitor's own path.** The heading is "This page has moved out." — not "Error 404" — the body explains that the postal cat is sitting on the letter, and the letter prints the exact address the visitor typed (`decodeURI(location.pathname)`) inside `<code>`, so the typo is visible. If they want the whole story, the optional H-O-M-E quest names the four real causes in plain language.
- **A real 404, not a 200 in disguise.** `next.config.ts` sends unmatched addresses to a `fallback` rewrite only after every page, file and route has failed; `src/app/lost-page/route.ts` answers `new Response(lost.html, { status: 404 })`; `skipTrailingSlashRedirect` keeps `/a/b/c/` a 404 instead of a 308. There is no redirect and no SPA catch-all. `scripts/check-404.sh` asserts **404** for shallow, nested, trailing-slash, `.html`, query, encoded and `/api/*` paths, and **200** for every real page and every asset the 404 references.

```bash
curl -I https://hax-baby-3d.vercel.app/this-route-does-not-exist   # HTTP/2 404, no location:
bash scripts/check-404.sh https://hax-baby-3d.vercel.app           # ALL PASS
```

### 404.3 Craft & code quality (20 pts)

> **Question:** Does it hold together under the hood? Clean, readable repository with a working README · no console errors, no broken assets · works on a phone and a laptop.

**Answer:** one documented build, one design system, one set of route data, zero console errors, zero broken assets, and layouts that were actually checked at 360 px and 1440 px.

- **A working README and a real test suite.** This README documents how the 404 is served, how the world is seeded, how to run it, how to verify it, and what is still a gap. `npm run typecheck`, `npm run selftest`, `npm run test:site` and `bash scripts/check-404.sh` all run without keys or network.
- **No console errors, no broken assets.** On a production build: **0 console errors** and **0 failed requests**. The 404 check fetches every same-host `src`/`href` the page references and fails if any is not 200, so a renamed asset cannot ship silently.
- **It holds together.** One token set (`public/css/site.css`), one string set (`content/ui/*.json` with `content/strings/`), one list of real routes (`content/routes.json`, mirrored by `public/js/routes.js` for the static card), and the shop, the 404 and the walk share the same design language. The self-test checks the seeding, the matcher, the dialogue rules and the content.
- **Phone and laptop, not "responsive later".** No horizontal scroll at 360 px or 1440 px; controls are sized for fingers; the walk has an on-screen joystick, a portrait "turn your phone" prompt and a landscape layout (`src/app/PhoneControls.tsx`, `src/app/WalkApp.tsx`), and phones get a lighter 3D build. The page also works with no JavaScript at all.
- **Honest gaps.** `Known gaps` records what is not finished (machine-assisted Hindi/Japanese copy; the CC BY-NC cat model is fine for this entry but not for commercial use). The limits are written down, so the rest can be trusted.

### 404.4 Delight & interaction (15 pts)

> **Question:** Do people want to stay on a page that doesn't exist? Something to play with, find, or discover · motion, sound or copy with care and timing · a moment people would screenshot.

**Answer:** there are twelve things to touch, a secret that only appears if you ring the bell four times, a soundtrack that changes with the time of day, and at least three screenshot moments.

- **Something to play with.** The counter has **12 hidden finds** (`FINDS` in `public/js/lost.js`): Mochi, the bell, the letter, the kettle, the statue, the cake, the pastry case, the window, the teacups, the yarn ball, the corkboard and the stamper. Touch them all and Mochi throws a parade. There is also a corkboard you can pin notes to, a yarn ball Mochi watches, a catch-the-treats game, teacups that play a tune, and a postcard dialog.
- **A secret worth telling someone.** Ring the bell four times, or type `404`, and every cat you have met on this device parades past the counter. It is kept only in `localStorage`, with a **Forget me** button.
- **Motion, sound and timing with care.** Sound is **off by default**. Recorded effects total 176 KB; the score is generated live with Web Audio and changes from a bright C-major music box by day to an F-major sunset tune to a sparse night lullaby, dipping under Mochi's voice. The background is a 30 fps canvas plus CSS, not a video, and it rests while the island is open.
- **The screenshot moment.** Third visit at night: the café window goes dark, glowing butterflies drift over the street, and you light the lamps for a sleepy Mochi. Or finish H-O-M-E and watch the empty lot pop up into the adopted cat's house. The bell parade is the other one.

### 404.5 Accessibility & performance (15 pts)

> **Question:** Lost should never mean locked out. Keyboard and screen reader friendly · respects reduced motion and has readable contrast · loads fast on a slow connection.

**Answer:** the page is fully usable with a keyboard, with a screen reader, with JavaScript off, with reduced motion, and on a slow connection — and the numbers are measured, not estimated.

- **Keyboard.** A skip link; visible 3 px focus on every link and button; `Esc` closes the letter/postcard and returns focus to where it was; the page never traps `Tab` except inside the open letter dialog, which is a real `role="dialog"` with a labelled close button. Walking has keys (`WASD`/arrows, `Q`/`E`, `F`, `N`, `P`), but pointer lock is never used.
- **Screen readers.** The 3D canvas is hidden from assistive tech. A parallel HTML layer carries a screen-reader-only "Walk to…" list of quest places, `aria-live` announcements, captions and a transcript (`src/app/QuestHud.tsx`, `src/app/DialoguePanel.tsx`). Every counter hotspot has an `aria-label`, and progress is announced ("3 of 12 found"), not shown by colour alone.
- **Reduced motion and contrast.** `prefers-reduced-motion` freezes the background, stops the 3D animation and makes Story mode — five illustrated panels — the main way in; the same path is used for Save-Data, no WebGL or a lost context. Body text is `#592a35` on `#fff1cb`: **10.3:1**, and 9.3:1 on the cream panel and 11.6:1 on the note — above WCAG AAA for normal text. Focus outlines use the same ink, not a low-contrast blue.
- **Slow connection.** The 404 document is **3.2 KB** over the wire; the page is **180 KB with JavaScript off**, **248 KB** with styles, scripts and art, and **450 KB** with Save-Data (the 3D props are skipped). The 3D island only loads when the visitor asks for it. After one visit everything is cached for offline use and reloads with **0 bytes** from the network, still as a real 404. The full breakdown is in the next section.

## How heavy is the 404 page? (measured)

A missing page should be cheap: it is the one page a visitor did not ask for. Measured on a **production build** (`next start`), headless Chromium, fresh profile, **compressed bytes actually sent over the network**, 30 Nov 2026:

| What the visitor downloads | Requests | Payload |
|---|---|---|
| The 404 document itself (a real HTTP 404, no redirect) | 1 | **3.2 KB** (9.2 KB uncompressed) |
| The whole card with **JavaScript turned off** (HTML, CSS, fonts, art) | 15 | **180 KB** |
| Card + styles + scripts + art, before the 3D counter starts | 33 | **248 KB** |
| After the idle 3D counter has drawn (the page most visitors see) | 45 | **1.02 MiB** (1.07 MB) |
| With **Save-Data** on (the downloaded 3D props are skipped) | 37 | **450 KB** |
| After entering the 3D island | 69 | **1.51 MiB** |

Where the 1.02 MiB goes: **796 KB is the optional 3D counter** (three.js 172 KB, its loaders 38 KB, eight Poly Haven props 590 KB). Remove it and the 404 page itself is **248 KB in 33 requests** — of which 148 KB is the three font files, 52 KB the page's scripts, 25 KB art, 15 KB CSS, and the rest the HTML. **Nothing but that 248 KB is needed to understand the page and get back to the shop.** The rest is the downloaded 3D counter: with Save-Data or reduced motion it is skipped, and after one 404 visit the whole page is kept on the device for offline use.

**Offline** (same build, service worker on):

| | |
|---|---|
| What the service worker keeps after one visit | **1.25 MiB**, 43 files (the 404 page, its styles, scripts, fonts and art, plus the café's four pages; the browser stores these uncompressed) |
| Reload with the network switched off | **0 bytes** from the network, the page renders, **and it is still a real HTTP 404** |
| An address never visited, offline | the same 404 page, status 404 |

The worker is network-first, so online every request still goes to the server and a missing address is still answered with a real 404. The cache is only used when the network is gone, which is why the offline page also keeps its 404 status instead of quietly turning into a 200.

Other checks on the same build:

| | |
|---|---|
| 404 status, shallow / nested / trailing slash / `.html` | **404**, no redirect |
| `/walk` on its own | **~0.87 MB** |
| Mochi + 2 butterfly models | **387 KB** (from 2.4 MB raw, meshopt + WebP) |
| Recorded sound effects | **176 KB**, silent until Sound is on |
| Horizontal scroll at 360 px / 1440 px | **none** |
| Console errors | **0** |

At **Kettle & Kitten**, a cat café where you can also adopt the cats, pages don't break. They **move out**, the way cats do when they get adopted (always happy, never sad). A missing URL drops you into a tiny paper neighbourhood behind the café, **built from the address you typed**. **Postmaster Mochi**, the café's sleepy postal cat, talks with you and helps you find four runaway letters, **H-O-M-E**. Each letter teaches one real reason a 404 happens. When you have them all, the empty lot at the end of your street pops up into the new home of the cat who used to live at that URL, and a wax-seal door leads back to the café.

## Try it

| Type this | What happens |
|---|---|
| `/adopt/biscuit` | the cat who moved out is called **Biscuit** |
| `/menu/macha` | "Did you mean The Menu?" (typo suggestion) |
| `/deep/missing/route` | a nested missing path: a longer street, a cat called **Route** |
| the same URL again | the same neighbourhood and the same cat (nothing is random) |

On the 404 card: **Back to the café** always works (it is a plain `<a href="/">`), **Enter cat café →** enters the 3D walk, **Story mode** is the illustrated read-along.

## How the true HTTP 404 works

Missing routes return a real **404** status, shallow and nested, with no redirect and no SPA catch-all.

- `next.config.ts` has a `fallback` rewrite (`/:path*` → `/lost-page`) that runs only after every real page, file and route has failed to match.
- `src/app/lost-page/route.ts` answers with `new Response(lost.html, { status: 404 })`. The browser keeps the address that was typed, and there is **no redirect and no SPA catch-all returning 200**.
- `next.config.ts` sets `skipTrailingSlashRedirect`, so `/a/b/c/` answers 404 directly instead of a `308` first.
- `src/app/not-found.tsx` is only a tiny fallback for code that calls `notFound()`.
- The visitor's path is read **on the client** (`window.location`), so the page itself stays a plain static file.
- All assets use absolute paths, so nested missing URLs never break styling.

Verify any deployment (shallow, nested, trailing slash, `.html`, query string, encoded path, `/api/*`; real pages and assets must be 200):

```bash
bash scripts/check-404.sh https://hax-baby-3d.vercel.app      # macOS / Linux
pwsh scripts/check-404.ps1 -Base https://hax-baby-3d.vercel.app  # Windows
# or by hand
curl -I https://hax-baby-3d.vercel.app/this-route-does-not-exist
curl -I https://hax-baby-3d.vercel.app/deep/nested/missing/route
```

## What's in it

- **The URL builds the world.** Each path segment becomes a street; the last one is an empty lot. Hash → seeded PRNG (`xmur3` → `mulberry32`), so the same URL always gives the same island and the same cat (fur, ears, accessory). The cat's name comes from the last segment; rude words never become names.
- **The H-O-M-E quest.** Four spots (Typo Garden, Moving Day, Snapped-String Bridge, The Empty Cushion), each teaching one cause of a 404: a typo, a moved page, a broken link, a page taken down on purpose. Squash-pop pickups, confetti and a music-box chord made with Web Audio.
- **Guided path for a quick play.** Press `N` once and Mochi leads you to each letter in turn and then to the door, so the main story takes about 1–2 minutes. Any key or drag takes over at any time.
- **The Postmaster's round (optional, harder, folded by default).** Three extra challenges on top of H-O-M-E, tracked in a small panel (`J` folds it): **Hide & seek** (three kittens tucked behind houses and trees, with a warm/cold meter), **Shy butterflies** (six flyers that run from a rushing visitor, faster than anyone can walk: hold `Shift` to tiptoe or stand still and they come to you, or corner them against a wall), and a **Parcel dash** (a glowing parcel, three far-apart delivery pads, a compass arrow and a clock set from the real shortest route so it is tight but always possible; best time kept). Do all three for the "Master Postmaster" prize. Placement is seeded by the missing URL and checked in the self-test (always reachable, never in sight at the start). Code: `src/lib/side.ts`, `src/lib/sidelogic.ts`, `src/world/Extras.tsx`, `src/app/SideHud.tsx`.
- **The finale.** The lot pops up into the adopted cat's house; hold the wax seal to open the door home.
- **"It knows the way back."** Typo-tolerant matching against the real pages (`/`, `/menu`, `/cats`, `/visit`), done in the browser.
- **Talk to Mochi.** Captions, reply buttons ("…" for staying quiet is a valid reply), typed questions, petting, and a Chatty / Quiet / Hush setting. Mochi's lines come from a small rules engine (`content/rules.json`): the most specific rule wins, cooldowns and priorities stop nagging, the visitor always interrupts Mochi.
- **Pre-recorded voices.** With Sound On, Mochi's scripted lines are spoken from short clips recorded ahead of time with Sarvam Bulbul (her voice), and the visitor's three reply buttons use a different voice, in English and Hindi (112 clips, about 5 MB, each fetched only when its line is spoken). With **free chat** on, what the visitor types is also spoken aloud in the same male voice (live, through `/api/mochi/tts` with `voice: "player"`; a question spoken into the mic is not played back). Lines with the cat's name in them (from the URL), Japanese, typed text with free chat off and anything offline fall back to the blip voices, and captions are always shown. Clips live in `public/voice/` and are made by `node scripts/render-voice.mjs` (`--dry` lists what it would spend, `--force` redoes all). The self-test fails if a line is edited without re-recording its clip.
- **Background music by time of day.** Made in code with Web Audio (no audio files, nothing to license): a bright music-box tune in C major with a light shaker by day, a slower, warmer F-major tune with a dreamy echo at sunset, and a sparse minor lullaby with a soft pad and a few crickets at night. It shares the same audio context as the sound effects, so it is silent until Sound is turned On, fades in, dips under Mochi's voice, pauses while the tab is hidden, stops when the walk closes, and has its own "Background music" switch in the settings (saved on this device, key `kk.music`).
- **Optional voice.** Push-to-talk mic and an opt-in "free chat" (see below). Blip voices made in code are the default; everything also works with keys missing.
- **A solid 3D neighbourhood.** The neighbourhood is real geometry built in code: houses with roofs, doors, windows and flower boxes, a café with a striped awning, trees, a cobbled street with curbs and sidewalks, lamp posts, mailboxes, bunting and house-name signs made from the URL's segments. Materials are physically based (plaster, clay, wood, brass, stone, foliage, glass) with procedural grain and bump maps, baked ambient occlusion, a procedural sky-and-ground environment map, a warm sun with cast shadows, filmic tone mapping and real lantern lights at sunset and night. The sky is a smooth atmospheric shader with a soft sun/moon halo, stars and 3D cloud puffs; 900 instanced grass blades, wildflowers, tree crowns and bunting sway in a breeze (still under reduced motion). **Mochi is a rigged, animated model** whose walk cycle plays at a rate matched to her real ground speed (so paws never slide) and who settles into a breathing rest pose when she stops; a **swarm of two kinds of animated butterflies** flaps out of sync, banks and lands on the flowers. The adopted cat, the four quest scenes and the runaway letters are sculpted 3D, and houses, trees and props block the visitor and Mochi (`src/lib/colliders.ts`, with path finding for "Where next?"). Add `?debug` to a missing URL to inspect the scene from the console. The houses are put together from parts the way real ones are (`src/world/pieces.ts` on the builder in `src/world/kit3d.ts`): stone footings and corner stones, separate overlapping clay tiles on boarded roofs, half-timbering, brick, framed windows with louvred shutters, curtains and flower boxes, panelled doors, gutters, ivy; turned iron lamps, cobbles and paving laid stone by stone, trees and bushes made of leaf cards lit as one soft crown, several thousand tufts of grass and wildflowers with petals. Surface grain (plaster, clay, brick, wood, bark, rock, lawn) is generated in code, everything is merged to one mesh per material, and phones get a lighter build.
- **Mochi remembers you (visit memory).** First visit is daytime, the **second is a sunset** ("You're back! I remember you."), and the **third is night**: the café window goes dark, glowing butterflies drift over the street, and Mochi is too sleepy to see, so *you* light the street lamps for her (`F` near a lamp, or the on-screen button). If you teased her earlier she brings it up. A visit only counts after 30 seconds on the page or when you open the door, so a quick reload doesn't skip ahead. Stored only in this browser (`localStorage`, key `kk.memory.v1`: a visit count and a few story flags, **never a web address**), with a **Forget me** button. **To preview a time of day, add `?visit=2` or `?visit=3` to any missing URL** (for example `/adopt/biscuit?visit=3`); previews never change the stored memory.
- **Three languages: English, हिन्दी, 日本語.** A stamp button on the 404 card and in the dialogue panel switches the whole 404 experience live: the card, the HUD and quest prompts, all of Mochi's lines, the buttons, and what Mochi understands when you type ("मेन्यू दिखाओ", "メニューを見せて"). The choice is saved in this browser (`kk.lang`) and `<html lang>` follows it. **To preview, add `?lang=hi` or `?lang=ja` to any missing URL** (not saved). Free chat answers in the chosen language, and a reply that drifts into English or another script is discarded in favour of Mochi's scripted line. Hindi is spoken with Sarvam's Hindi voice; Japanese has no Sarvam voice, so it uses blips plus captions. The real pages (`/`, `/menu`, `/cats`, `/visit`) stay English. The Hindi and Japanese copy is machine-assisted and wants a native-speaker review.
- **The 404 page itself (`public/lost.html`) does all of this too.** It is the first thing a visitor sees, served with a real HTTP 404, and it speaks the same three languages (stamps in the nav, shared `kk.lang` key, `?lang=hi` / `?lang=ja` to preview, `<html lang>` and the title follow). The `/api`-free card works without JS; with JS it adds: **visit memory** (the third visit, or any time after 8 pm, is night), **the secret** (ring the counter bell four times, or type `404`, and every cat you have met on this device parades past), a **console memo** from Mochi, a **touch-everything counter** (no buttons: tap Mochi, the bell, the letter, the kettle, the statue, the cake, the pastry case or the window, which switches day and night live; twelve "counter finds" and Mochi throws a parade when you have them all), the letter as a quick **postcard dialog** (pre-drawn while idle, Esc/outside click closes, focus trapped), a colourful confetti / firefly background and a cat-head cursor with a sparkle trail (all off for reduced motion), a **corkboard** of pinned notes (pick a kind phrase, drag it anywhere, kept on this device), a draggable **yarn ball** Mochi watches, a **catch-the-treats** game, **teacups that play a song**, shooting stars at night, and **offline mode** (`public/sw.js`: network first so the server's 404 stays a real 404, then the café's pages, art and scripts from the cache when the network is gone; an unseen address offline shows the error page).
- **You can see there is a 3D world.** The error page shows it: a little wooden door in Mochi's counter that swings open on hover; a yellow Play button on the note; and if nobody touches anything, Mochi whispers about the door. Inside the game, **Morning / Sunset / Night** buttons (top right, or the `T` key) change the whole island live. Any of them opens the island from where you clicked, behind a picture with tips that stays until the 3D is really drawn (`public/js/walk-launch.js`). The note also has a live finder ("Where were you headed?") over every real page and product, a rubber stamp, and a title whose letters hop. For speed, the words paint first and the 3D counter starts when the browser is idle, the moving background is cheap CSS plus a 30 fps canvas, everything rests while the island is open, and Save-Data skips the downloaded props.
- **Story mode.** The same story as five illustrated panels, used for reduced motion, Save-Data, no WebGL or a lost WebGL context.

## The shop website (`site/`)

The real pages behind the 404 are Mochi's Bakery, a small working shop site brought in from the `teammate-review` branch (Vite multi-page, vanilla TypeScript, English + Hindi): `/` home, `/menu/` (17 products, search, category anchors), `/product/<slug>/` (one static page per product), `/cart/`, `/order/` (a request that goes out by WhatsApp once the owner sets a number), `/delivery/` (pincode check), `/about/`, `/contact/` and four placeholder policy pages. Every page works without JavaScript except the order form. The owner-editable values (prices of delivery, hours, pincodes, phone, WhatsApp, e-mail, address) are in `site/src/config.ts`, and everything marked placeholder there is still a placeholder.

- Source lives in `site/`; `npm run site` builds it **into `public/`** (pages as folders of `index.html`, scripts and styles in `public/site/`). `npm run build` and `npm run dev` run it first, and the generated files are git-ignored. Photos and fonts are committed in `public/img` and `public/fonts`.
- `next.config.ts` rewrites `/menu`, `/product/<slug>` and the other pages to their `index.html` (only ones that exist), so any other address still falls through to the **error page with a real 404**. `/cats` and `/visit` (the cat-adoption pages) stay as they were.
- `npm run test:site` runs the shop's unit tests (cart totals, delivery fee, pincodes, order message, contact links, product data). Photo licences: `public/img/LICENSES.json` and `site/CREDITS.md`; the shop's design notes: `site/DESIGN.md`.
- Not taken from that branch: its own 404 page and 3D world, its guestbook API and service worker. The 404 page and the walk are ours.

## Accessibility and performance

- The explanation and the way home are **server-rendered HTML**, visible before any 3D loads; the 3D **island** (three.js, ~900 KB raw) loads **only on click**, and the counter scene on the card starts when the browser is idle (skipped with Save-Data).
- **Silent by default**, visible `Sound: Off/On` toggle; audio starts only after a click. Captions are always on. Recorded effects (paws, meow, purr, chime, clicks, breeze) total about 176 KB.
- **Low data.** With Save-Data on, the downloaded 3D props are skipped and Story mode is offered first. Voice clips (5 MB in all) are fetched one at a time, only when that line is spoken.
- **Offline.** A service worker (`public/sw.js`) is network-first, so the server's 404 stays a real 404, and falls back to the cached café pages and the error page when the network is gone.
- **Visible keyboard focus** on every link and button, including the nav stamps.
- Keyboard: `W A S D` / arrows to walk, `Q`/`E` to turn, `F` pick up, `Shift` tiptoe, `J` Postmaster's round, `N` where next, `P` pet Mochi, `Esc` closes. `Tab` is never trapped; pointer lock is never used.
- Screen readers: the canvas is hidden from assistive tech and a parallel HTML layer provides a "Walk to…" list, live announcements and a transcript.
- `prefers-reduced-motion` and Save-Data make Story mode the main way in; no head-bob, no camera shake. Works at 360 px width.
- The page keeps working with no JavaScript (static card with working links).

## Run it locally

```bash
npm install
npm run dev                      # http://localhost:3000, try /anything/missing
npm run build && npm run start   # production build (use this to check the 404 status)
```

Tests (no keys needed):

```bash
npm run typecheck                # TypeScript
npm run selftest                 # seeding, matcher, dialogue engine, content and guard checks
npm run test:site                # shop unit tests
bash scripts/check-404.sh        # needs the app running on :3000 (Windows: pwsh scripts/check-404.ps1)
```

## Voice and AI (optional, off without keys)

Copy `.env.example` to `.env.local` and add keys (never commit them, never prefix them with `NEXT_PUBLIC_`):

| Variable | Used for |
|---|---|
| `SARVAM_API_KEY` | speech-to-text for the mic (`saaras:v4`) and Mochi's spoken replies (`bulbul:v3`) |
| `GEMINI_API_KEY` | Mochi's optional free-chat replies (`gemini-3.5-flash-lite`, **paid tier** so content is not used to improve Google's products) |

Design:

- **Scripted first.** Mochi's dialogue is deterministic and works offline. The AI only answers when a visitor **opts in** ("Let Mochi chat freely"), nothing matched strongly, and a call succeeds. Any failure falls back to the script.
- **Keys stay on the server.** The browser only calls `/api/mochi/{status,stt,chat,tts}`; failures return HTTP 200 with `{ ok:false }` so the console stays clean.
- **Safety.** Gemini runs with its strictest safety settings and a system prompt that keeps Mochi in character ("missing pages are cats who were *adopted*, always happy"). Visitor text only goes in a `user` turn, replies are reduced to plain text, and Mochi may only suggest **real pages by id** (a made-up route is dropped), so injected text cannot send anyone off-site. Rude input is blocked before it reaches the model; rude output is replaced by a scripted line. Personal details are never repeated.
- **Privacy.** The mic and chat panels say exactly where your voice or words go. The mic is requested only when you press **Talk (mic)**. Nothing is stored or logged by us.
- **Spend limits.** Per visitor: 6 chat turns a minute and 30 a day (plus mic/voice limits), and a global daily cap per feature (`MOCHI_*_CAP`). **Limitation:** these counters are in memory per serverless instance, so they reset on cold starts. The real ceiling is the billing budget set in the Google Cloud and Sarvam consoles.

Test the voice routes:

```bash
node scripts/mock-upstream.mjs          # a fake Sarvam + Gemini on :4010
node scripts/apitest.mjs none           # app started WITHOUT keys: everything degrades gracefully
node scripts/apitest.mjs mock           # app started with fake keys: request shapes, hostile replies, limits
node scripts/livetest.mjs status        # REAL keys: status | tts | chat | stt (costs a little)
```

## Tech

Next.js 16 (App Router) · React 19 · TypeScript · three.js r187 · React Three Fiber 9 · drei 10 · deployed on Vercel. No physics engine. The neighbourhood is built in code from parts (`src/world/kit3d.ts`, `src/world/pieces.ts`) and merged by material to keep draw calls low. Three rigged GLB models (Mochi and two butterflies) are meshopt + WebP compressed with `@gltf-transform/cli` (about 380 KB together). The counter scene on the 404 page uses ten CC0 Poly Haven props, skipped under Save-Data. The pencil-style SVG art is used for the 404 card, Story mode and the HUD. The island's 3D loads only when the visitor asks for it; the counter scene starts on its own when the browser is idle.

```
src/app/            pages, the 404, HUD, dialogue panel, API routes (api/mochi/*)
src/world/          the 3D scene
src/lib/            seeding, matcher, dialogue engine, quest state, audio, server helpers
content/            routes, Mochi's rules and strings
design/ public/assets/  hand-drawn pencil-style art set and its style guide
scripts/            404 check, self-test, fake upstream, API and live tests, art generators
```

## AI and asset disclosure (GATE 04)

**AI tools used while building (all code, copy and art direction were produced with them):**

- **Claude Code** (Anthropic; Claude Opus 5.5 and Sonnet 5.5): research, concept, all application code, tests, content and this README, working with the two human team members, who made the decisions and reviewed the results.
- **Claude** (Anthropic) generated the illustration set, generator scripts and procedural audio in `design/`, `public/assets/` and `scripts/svgkit/` (see `design/GALLERY.md`). Two style reference images from the team were used for mood only and were not traced.

**AI used at runtime (optional, off without keys):** Sarvam AI (speech-to-text `saaras:v4`, text-to-speech `bulbul:v3`) and Google Gemini (`gemini-3.5-flash-lite`).

**Open source and fonts:** Next.js, React, three.js, React Three Fiber, drei, TypeScript (all MIT). Fonts under the SIL Open Font License, with licences in `public/fonts/licenses/`: Fraunces, Nunito, Caveat, Gaegu, Noto Sans Devanagari, Noto Sans JP (via Fontsource / Google Fonts).

**3D models (error page counter scene):** ten CC0 models from Poly Haven (polyhaven.com; public domain, no attribution required but credited in the page footer) in `public/models/`: cardboard box, carrot cake, concrete cat statue, croissant, hamburger buns, strawberry chocolate cake, tea set, vintage electric kettle, wicker basket and wooden display shelves, restyled at load time with a toon material.

**3D models (the 3D walk, `public/models/`, meshopt + WebP compressed with `@gltf-transform/cli`):**

- `cat-walk.glb` (Mochi): "Cat Walk" by LostBoyz2078 (https://sketchfab.com/LostModels2025), https://sketchfab.com/3d-models/cat-walk-915680200c064815bba75e008ba9efb5, licence from the file metadata: **CC-BY-NC-4.0 (non-commercial only)**. User-supplied; confirm the licence fits before any commercial use.
- `butterfly.glb`: "Animated Butterfly" by Artistic_side (https://sketchfab.com/leorehman333), https://sketchfab.com/3d-models/animated-butterfly-d4fbcbaab845402999f30c5aa75851e6, CC-BY-4.0 (from the file metadata). User-supplied.
- `butterfly-fantasy.glb`: "Fantasy Butterfly Animation" by lunequinox (https://sketchfab.com/lunequinox), https://sketchfab.com/3d-models/fantasy-butterfly-animation-0f24b085e8654e4db09c2fe681a79e3f, CC-BY-4.0 (from the file metadata). User-supplied.

All three were modified (textures resized and converted to WebP, meshes quantized and meshopt-compressed, animation keys resampled).

**Sounds:** blips, bells and the door thunk are synthesised in code with the Web Audio API. A few short recorded effects in `public/sfx/` (mono MP3, trimmed, re-encoded; played through the same Sound toggle, silent until Sound is turned on; ambience and flutter are off with reduced motion), all from Wikimedia Commons and free of copyright:

- `step-1..3.mp3` (footsteps): "Walking-on-gravel-38827.ogg", CC0. https://commons.wikimedia.org/wiki/File:Walking-on-gravel-38827.ogg
- `meow.mp3`: "Meow of a Siamese cat - freemaster2.wav", CC0. https://commons.wikimedia.org/wiki/File:Meow_of_a_Siamese_cat_-_freemaster2.wav
- `purr.mp3`: "Purring cat.oga", public domain. https://commons.wikimedia.org/wiki/File:Purring_cat.oga
- `chime.mp3` (letter / task complete): "Chime (1) Sample.wav", CC0. https://commons.wikimedia.org/wiki/File:Chime_(1)_Sample.wav
- `click.mp3` (UI) and `flutter.mp3` (butterfly, very quiet): made by pitching and slicing "Dull thud.ogg", public domain. https://commons.wikimedia.org/wiki/File:Dull_thud.ogg
- `ambience.mp3` (breeze and birds, 20 s loop): "Gentle breeze and birds singing.ogg", public domain. https://commons.wikimedia.org/wiki/File:Gentle_breeze_and_birds_singing.ogg

No sample packs. Mochi's spoken replies are generated by Sarvam Bulbul at runtime; Sarvam's terms allow use of generated audio in shipped products.

No trackers, analytics, crypto miners, pop-ups or hidden requests.

## Known gaps

- The Hindi and Japanese copy is machine-assisted and still wants a native-speaker review.
- Mochi's model is licensed CC BY-NC 4.0, so it is fine for this hackathon entry but would need replacing before any commercial use of the bakery site.
- The corkboard ("Guestbook of the lost") backs its preset kind phrases with `/api/guestbook` (curated pre-seeded traveler notes + rate-limited preset-phrase submissions, so there is no free-text input, moderation risk, or tracking); in-memory visitor notes reset on serverless cold starts and are also kept on the visitor's own device.
- Everything described above as working was checked in a browser at 360 px and 1440 px and with the scripts in `scripts/`.
