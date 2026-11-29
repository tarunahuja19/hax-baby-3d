# Kettle & Kitten (3D 404): Accessibility and Performance Notes

Scope: the "Accessibility & performance" criterion (15 pts) for a 3D (WebGL / three.js / React Three Fiber) version of the FILE 04-B Cute 404, plus the parts of the other criteria that a 3D scene puts at risk. These include zero console errors, 360px and 1440px layouts, a working Home link in a fresh tab, and the GATE 04 rule against unmuted autoplaying audio.

Assumed stack: Next.js App Router on Vercel, with `app/not-found.tsx` returning a true HTTP 404, and an optional R3F scene inside it.

---

## 1. The core rule: the HTML page carries the meaning, the 3D only decorates

A 3D canvas is a single opaque bitmap to assistive tech, search engines, slow phones, and anyone whose WebGL is off. So:

- **Server-render a complete, usable 404 in plain HTML first.** This means an `<h1>`, the plain-language explanation of what broke (including the broken path), the `<a href="/">` Home link, and the "Did you mean /x?" suggestion links. It must be readable and usable before any JS loads and if the canvas never loads.
- **Load the 3D scene as progressive enhancement** on top of or beside that HTML, never in place of it.
- Judges check that "someone who skips every interaction must still immediately see what broke and how to get back to `/`." With HTML first, that holds even when WebGL fails.

Suggested layering:

```
<main>
  <h1>, explanation, broken-URL "parcel tag" text   <- SSR HTML, always present
  <nav> Home / suggested routes </nav>               <- real <a> links, always present
  <div class="scene" aria-hidden="true">              <- decorative 3D canvas (lazy)
  <section> interactive steps as real <button>s </section>  <- DOM controls drive the 3D
  <div aria-live="polite" class="sr-only">            <- announcer for state changes
</main>
```

---

## 2. Keyboard and screen reader (Tab / Enter / Space / Esc, aria-live)

### Recommended approach: drive the 3D from DOM controls
Each interactive step in the scene (pet Mochi, pick up a letter, ring the counter bell, open the wax-seal door) gets a **real `<button>`** in the DOM. The buttons can be overlaid on the scene, or sit in a visible "counter" control strip. A click on the 3D mesh and a press of the button call the same handler. You get these for free:
- Tab order, Enter and Space activation, native focus, and a role and name for screen readers.
- No need to raycast keyboard focus into the canvas.

### Alternative: `@react-three/a11y`
The pmndrs library adds focus, tab index, keyboard handling, and roles to R3F meshes. It does this by syncing hidden DOM elements (button, anchor) over the canvas, and it provides an `A11yAnnouncer` live region to place next to `<Canvas>`. It works, but it is one more dependency and the 24h sprint risk is higher than with plain DOM buttons. Use it only if meshes must be focusable in place. Gotcha: React context does not cross into the Canvas, so use drei's `useContextBridge` if you need it.

### Specifics
- **Canvas semantics:** if the canvas is purely decorative, give its wrapper `aria-hidden="true"` and keep the canvas out of the tab order. If it shows something meaningful, use `role="img"` with an `aria-label` that describes the scene in one sentence, and keep the full information in the HTML anyway.
- **aria-live announcer:** use one visually hidden `aria-live="polite"` `aria-atomic="true"` region. Announce each step result, for example "Mochi stretches and moves off the letter. She thinks you meant the menu: /menu." Do not announce decorative motion.
- **Focus management:** after a step finishes, move focus to the next logical control, such as the "Ticket Home" link once it appears. Never trap focus.
- **Esc:** closes any open drawer, ledger, or dialog (for example the after-hours secret), and returns focus to the control that opened it. Use a native `<dialog>` or an equivalent with `aria-modal`.
- **Focus indicator:** use a visible `:focus-visible` outline in Strawberry ink `#592a35` that is at least 2px thick, with an offset so it shows against both paper and apricot. WCAG 2.2 SC 2.4.11 (AA) says focus must not be obscured: check that floating 3D overlays or sticky headers never cover a focused button.
- **Target size:** WCAG 2.2 SC 2.5.8 (AA) asks for at least 24x24 CSS px. Aim for 44x44 on the stamp, bell, and mute buttons at 360px width.
- **Pointer-only gestures:** if any step uses drag (peel the flap, orbit the camera), give it a single-click or keyboard equivalent (SC 2.5.7 Dragging Movements). Do not require OrbitControls to complete the flow. Consider leaving orbit off on touch so it does not hijack page scroll.
- **Language switcher (side quest 06):** set `lang` on `<html>` or on the translated container (`hi`, `ja`). Re-announce the main message through the live region when the language changes.

---

## 3. Motion: prefers-reduced-motion (and friends)

- Read `matchMedia('(prefers-reduced-motion: reduce)')` and listen for changes. When it matches:
  - Stop idle camera drift, bobbing, particles (dust motes, fireflies), and parallax.
  - Replace animated transitions (flap opening, stamp thump, camera dolly) with instant state changes or short cross-fades of 200ms or less.
  - Set `frameloop="demand"` and render only on state change. This also saves battery.
- Also offer an **on-page "Motion: Off/On" toggle** next to the sound toggle. Judges may not have the OS setting turned on, and it shows care.
- No flashing: never flash more than 3 times per second (SC 2.3.1). Avoid large, fast camera moves, which can trigger vestibular problems.
- Optional extras: `prefers-reduced-transparency` (drop the glassy or blur overlays), `prefers-contrast: more` (thicker outlines, solid backgrounds), and `forced-colors: active` (make sure DOM controls still show borders; the canvas can be hidden).

---

## 4. Colour contrast: computed for the official tokens

WCAG 2.x relative luminance, computed locally:

| Foreground on background | Ratio | Body text (4.5:1) | Large text / UI (3:1) |
|---|---|---|---|
| Strawberry ink `#592a35` on Parcel paper `#fff1cb` | **10.34:1** | Pass (AAA) | Pass |
| Strawberry ink `#592a35` on Apricot `#f8c9ba` | **7.78:1** | Pass (AAA) | Pass |
| Wax stamp `#b87579` on Parcel paper `#fff1cb` | 3.19:1 | **Fail** | Pass (just) |
| Wax stamp `#b87579` on Apricot `#f8c9ba` | 2.40:1 | **Fail** | **Fail** |
| Strawberry ink `#592a35` on Wax stamp `#b87579` | 3.24:1 | **Fail** | Pass (just) |
| Apricot `#f8c9ba` on Parcel paper `#fff1cb` | 1.33:1 | Fail | Fail (decor only) |

What this means:
- All text and icons should use Strawberry ink on paper or apricot.
- Use Wax stamp only for decoration, or for large text or UI boundaries on **paper**. Never use it on apricot for anything that carries meaning.
- Do not use apricot against paper as the only boundary of a control. Add an ink border so the component meets SC 1.4.11 non-text contrast.
- **3D-specific risk:** scene lighting changes the colours on screen. A wax-red seal under a shadow, or text baked into a texture, will not match the hex token. Keep all readable text in DOM or SVG, not in textures. If you must use 3D text (drei `<Text>`), use `MeshBasicMaterial` or unlit ink so lighting cannot wash it out. Check contrast on a screenshot of the scene.
- Any text over the canvas needs a solid paper or apricot backing plate, so the contrast does not depend on what is rendered behind it.

---

## 5. Performance budget for a 3D 404

A 404 is a page people land on by accident, so it must be fast. Rough targets: LCP under 2.5s on mid-range mobile, INP under 200ms, CLS near 0.

### Loading strategy
- **The LCP element must be HTML** (the `<h1>` or the explanation), not the canvas. With SSR HTML first, LCP stays fast no matter how heavy the 3D is.
- **Lazy-load the 3D bundle.** In the App Router, `next/dynamic(() => import('./Scene'), { ssr: false })` has to be called from a `'use client'` component, so put a tiny client wrapper inside `not-found.tsx`. Start the import after first paint or on `requestIdleCallback`, so three.js (very roughly 150KB+ gzipped for core alone; R3F and drei add more) never blocks the explanation.
- **Reserve the canvas box** with fixed dimensions or an `aspect-ratio`, and show an illustrated poster (a static SVG or WebP of the scene) until the scene is ready. This prevents CLS and also gives a free fallback.
- **Import drei helpers individually** and check the bundle with `@next/bundle-analyzer`. Avoid pulling in postprocessing unless it is essential.

### Assets
- Model as **glTF/GLB** with **Draco or Meshopt** compression. Textures as **KTX2/Basis**, or small WebP. Target a total 3D payload around 1MB or less, and smaller is better.
- Prefer flat or toon materials (`MeshToonMaterial`, `MeshBasicMaterial`) and baked lighting over real-time shadows and PBR. This suits the paper or storybook style and is much cheaper to render.
- Use few draw calls: merge static meshes, and instance repeated props (leaves, letters, seeds).
- Self-host fonts and models under `/` absolute paths (for example `/models/cafe.glb`). Relative paths break on nested 404 URLs like `/deep/lost/page`, and broken assets cost points and add console errors.

### Runtime
- `frameloop="demand"` with `invalidate()` on interaction is the official R3F tip for scenes that don't animate constantly. A cozy, mostly static diorama fits this well.
- Cap the pixel ratio with `dpr={[1, 1.5]}` (or 2 on desktop) so high-DPI phones do not render 3 to 4 times as many pixels as needed.
- drei `<PerformanceMonitor>` / `usePerformanceMonitor` can lower DPR or turn effects off when the frame rate drops. Also consider `<AdaptiveDpr>` and `<AdaptiveEvents>`.
- **Pause when not visible:** stop rendering when `document.hidden` is true, or when the canvas leaves the viewport (IntersectionObserver).
- Dispose of geometries, materials, and textures on unmount (R3F does most of this automatically; check anything loaded by hand).

### Robustness (also helps the zero-console-errors score)
- **Feature-detect WebGL** before mounting, and keep the poster or SVG fallback if it is missing.
- Handle `webglcontextlost` and `webglcontextrestored`. On loss, show the poster rather than a blank box.
- Wrap the scene in a React error boundary that falls back to the poster. A failed GLB fetch must never blank the 404 or throw an uncaught error.
- If you add the service-worker side quest (offline), precache the poster, fonts, and small GLB, and let the HTML 404 work even if the 3D assets are not cached.

---

## 6. Sound (GATE 04 safety plus a11y)
- Keep sound silent by default and create the `AudioContext` only after a user gesture on the visible "Sound: Off/On" toggle. The toggle should be a real `<button aria-pressed>`.
- Sound must never be the only cue. Every sound pairs with a visual change and an aria-live message.

---

## 7. Verification checklist (pre-submit)

- [ ] JS disabled, or WebGL blocked (Chrome `--disable-webgl`, or a DevTools rendering setting): the page still shows the explanation, Home link, and suggestions, and returns HTTP 404.
- [ ] Keyboard only: Tab through every control in a logical order, Enter and Space activate, Esc closes drawers, focus is always visible and never hidden behind the canvas or overlays.
- [ ] Screen reader (NVDA on Windows, VoiceOver on iOS/macOS): the h1 and explanation are read, each step announces its result, the canvas is either skipped or has one meaningful label.
- [ ] DevTools > Rendering > emulate `prefers-reduced-motion: reduce`: no idle animation, steps still complete.
- [ ] Lighthouse mobile on the deployed 404 URL: aim for Accessibility 100 and Performance 90+. Check that the LCP element is text, CLS is about 0, and the 3D chunk loads after first paint.
- [ ] Console has 0 errors on both `/ghost` and `/deep/lost/page`, including GLB, font, and texture requests from nested paths (all with absolute `/` URLs).
- [ ] 360px and 1440px: the canvas resizes, controls stay at least 24px (ideally 44px), there is no horizontal scroll, and touch does not get stuck in orbit controls.
- [ ] Throttled check (DevTools 4x CPU + Fast 4G): the explanation is readable within about 1–2s, and the scene arrives later without layout shift.

---

## 8. Recommendation for the sprint
Use the **2.5D or "mostly static diorama" approach**: a lightweight R3F scene (one compressed GLB, toon or basic materials, baked lighting, `frameloop="demand"`, DPR capped). The HTML layer carries the text, links, and buttons; an SVG poster serves as the fallback and placeholder; and both motion and sound have visible toggles. This keeps the 3D "wow" while making the 15-point Accessibility & performance criterion close to guaranteed. If the 3D becomes a schedule risk, the poster fallback already works as a complete Cute 404.

---

## Sources
- R3F docs, Scaling performance (frameloop demand, invalidate, PerformanceMonitor): https://r3f.docs.pmnd.rs/advanced/scaling-performance
- @react-three/a11y docs (hidden DOM overlay, roles, A11yAnnouncer live region): https://a11y.docs.pmnd.rs/introduction and https://a11y.docs.pmnd.rs/advanced/how-it-works
- Codrops, Building Efficient Three.js Scenes (2025): https://tympanus.net/codrops/2025/02/11/building-efficient-three-js-scenes-optimize-performance-while-maintaining-quality/
- three.js forum, Accessibility for 3D websites: https://discourse.threejs.org/t/accessibility-for-3d-websites/87092
- W3C WAI, WebXR accessibility architecture issues (canvas a11y is still an open problem): https://www.w3.org/WAI/APA/wiki/WebXR_Standards_and_Accessibility_Architecture_Issues
- WCAG 2.2 success criteria referenced: 1.4.3, 1.4.11, 2.3.1, 2.4.11, 2.5.7, 2.5.8 (w3.org/TR/WCAG22)
- Contrast ratios: computed locally with the WCAG relative-luminance formula.
