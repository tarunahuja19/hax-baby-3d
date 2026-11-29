# Kettle & Kitten (3D 404): rendering tech notes

Researched 29 Nov 2026. Versions are from the npm registry `latest` tags checked that day. Bundle sizes come from bundlephobia (minified + gzip, peer deps excluded), so treat them as rough.

Target constraints from `context.md`: Next.js App Router on Vercel, `not-found.tsx` must return a true HTTP 404, zero console errors, responsive at 360px and 1440px, keyboard and screen-reader friendly, `prefers-reduced-motion`, fast load, Cute palette (`#fff1cb`, `#f8c9ba`, `#592a35`, `#b87579`), and no generic or dark-glitch look.

---

## 1. Recommendation (TL;DR)

**Use React Three Fiber (R3F) v9 + three.js + a small set of drei helpers, rendered with the classic `WebGLRenderer`.** Load it as a client-only island inside an HTML-first `not-found.tsx`.

- The 404 text, explanation, Home link and suggested route are server-rendered HTML that works without JS or WebGL. The 3D neighbourhood is decoration you can interact with, layered behind or beside that HTML. This keeps GATE 01/02 and the "helpful while lost" points safe even if the canvas fails.
- Build the neighbourhood and cats mostly from primitives in code (cylinders, lathe/extrude shapes, rounded boxes, instanced trees/flowers) with toon shading. Add at most one or two small glTF props. That fits a 24h, 2-person sprint and keeps the scene's assets light.
- Don't use the WebGPU renderer for this. It's real and improving, but it's riskier on a deadline (see section 4).
- Fallback ladder: WebGL scene, then a static SVG/PNG illustration of the café counter (also used for reduced motion if needed), then plain HTML.

## 2. Current versions (npm `latest`, 29 Nov 2026)

| Package | Version | Notes |
| :--- | :--- | :--- |
| `next` | 16.4.6 | Turbopack is the default bundler |
| `react` / `react-dom` | 19.3.1 | |
| `three` / `@types/three` | 0.187.0 (r187, published 30 Oct 2026) | |
| `@react-three/fiber` | 9.8.2 | peer: `react >=19 <19.4`, `three >=0.156`, so it works with React 19.3. v10 is still alpha/canary, so avoid it |
| `@react-three/drei` | 10.7.9 | peer: `react ^19`, `@react-three/fiber ^9` |
| `@react-three/postprocessing` | 3.2.2 | optional; costs extra and is usually not worth it here |
| `@react-three/a11y` | 3.0.0 | peer `fiber >=8`; optional (see section 7) |
| `maath` | 0.10.8 | easing/damping helpers (`easing.damp3`), tiny |
| `gsap` | 3.15.1 | optional, for timeline-driven sequences |
| `motion` | 14.14.0 | optional, for DOM overlay animation |
| `ogl` | 1.0.11 | minimal WebGL alternative |
| `@splinetool/react-spline` / `@splinetool/runtime` | 4.2.0 / 2.0.225 | |
| `@google/model-viewer` | 4.4.0 | |

Suggested install:
```bash
npm i three @react-three/fiber @react-three/drei maath
npm i -D @types/three
```

## 3. Options compared

| Option | JS cost (gzip, approx.) | Fit for a cute 3D neighbourhood in 24h | Verdict |
| :--- | :--- | :--- | :--- |
| **R3F + three + drei** | three ~186 KB + fiber ~58 KB + only the drei pieces you import (full drei is ~520 KB, so import named helpers only) | Declarative scene in JSX, easy pointer/keyboard events on meshes, big ecosystem (`gltfjsx`, drei `Html`, `useGLTF`, `Float`, `ContactShadows`, `PerformanceMonitor`, `AdaptiveDpr`) | **Recommended** |
| Vanilla three.js | ~186 KB | Same power, more imperative wiring for events, resize and cleanup in React | Good if one builder already knows three well |
| OGL | ~34 KB | Very small, but no loaders, controls, raycasting helpers or materials ecosystem. You write more shader code | Only if you need a tiny shader backdrop, not a full diorama |
| Spline (`@splinetool/react-spline`) | runtime ~282 KB + exported scene file (often several hundred KB to MBs) | Fastest way to model visually, but heavy, has less code control, its own loading behavior, and is harder to make keyboard accessible. If used, the scene must be authored during the sprint and credited | Fallback only, if art speed matters more than performance and a11y |
| `@google/model-viewer` | ~73 KB (bundlephobia) | Great for a single rotatable glTF with AR, poor for a custom interactive scene | Not a fit for an interactive neighbourhood |
| Babylon.js (`@babylonjs/core`) | ~1.86 MB unshaken | Full engine, too heavy for a 404 page | No |
| CSS 3D transforms (`preserve-3d`) + layered SVG | ~0 KB | A "2.5D" paper-diorama café with parallax layers. Matches the Cute stationery look, and is fully accessible and very fast | **Strong alternative / fallback**. Also good as the reduced-motion version |

Note: a 2.5D CSS/SVG paper-cutout café (stacked layers with `translateZ` and pointer parallax) may read as more "Cute / warm paper" than real 3D, and it costs almost nothing. Consider a hybrid: an SVG paper scene with one small R3F canvas for the hero prop.

## 4. WebGL vs WebGPU

- WebGPU now ships in all major browsers (Chrome/Edge 113+, Safari 26, Firefox 141+ on Windows, with other platforms rolling out). three.js `WebGPURenderer` (with TSL shaders) falls back to WebGL2 automatically.
- The three.js manual says the project's focus has shifted to `WebGPURenderer`, but it does not call it finished. Blogs claim it's production-ready. A May 2026 three.js forum report (r183) measured it about 2x slower on CPU and about 5-10x slower to the first frame than `WebGLRenderer` on scenes with many meshes. First-frame time matters a lot on a 404 page.
- R3F v9 defaults to `WebGLRenderer`. WebGPU in R3F needs an async `gl` factory and TSL node materials, and that is better supported in R3F v10, which is still pre-release.
- **Decision: use WebGL (`WebGLRenderer`, the R3F default).** Nothing in a toon-shaded diorama needs WebGPU.

## 5. Next.js integration (true 404 safe)

```
src/app/not-found.tsx          // Server Component: HTML copy, <a href="/">, suggestion, <CafeStage/>
src/components/CafeStage.tsx   // 'use client'; next/dynamic(() => import('./CafeScene'), { ssr: false, loading: Poster })
src/components/CafeScene.tsx   // 'use client'; <Canvas> + scene
public/cafe-poster.webp        // static fallback / LCP image (absolute path, so nested 404s don't break)
```

- Since Next 15, `dynamic(..., { ssr: false })` is **not allowed in Server Components**. Put it inside a `'use client'` wrapper (`CafeStage`) and render that from `not-found.tsx`.
- `not-found.tsx` still returns HTTP 404 for shallow and nested unmatched routes. The canvas island doesn't affect the status code. Don't add a catch-all `[...slug]` route, and don't redirect.
- Read the broken path in the client island with `usePathname()` (from `next/navigation`) to seed the scene (for example, a per-URL seed for prop layout or colors, so visit 1 differs from visit 3). Alternatively, pass it via `headers()` on the server if needed.
- Add `transpilePackages: ['three']` in `next.config` only if an untranspiled three addon causes build errors (the R3F docs suggest this).
- Reference all assets (glTF, textures, poster) with leading-slash absolute paths, or import them, so `/deep/lost/page` loads them correctly.
- Start loading only after first paint: show the poster image, then mount the canvas. Optionally gate it on `IntersectionObserver` or `requestIdleCallback`.

## 6. Making it look "Cute" (and cheap to render)

- **Shading:** `MeshToonMaterial` with a 3-4 step `gradientMap` (a tiny `DataTexture`, with `magFilter = NearestFilter`) gives a soft, flat storybook look with no textures. Tint it from the palette tokens. Keep `#592a35` for outlines and text, not large fills.
- **Outlines:** drei `<Outlines>` (inverted hull) on hero meshes is cheap and gives a hand-drawn ink line in `#592a35`. Avoid the postprocessing outline pass because it costs a full-screen pass.
- **Background:** set `scene.background` / `gl.setClearColor('#fff1cb')`, or use a transparent canvas over a CSS paper texture so the page and canvas match. Add fog in the same color for depth.
- **Lighting:** one hemisphere light + one warm directional light. Use drei `<ContactShadows>` (baked once with `frames={1}`) instead of real-time shadow maps.
- **Shapes:** build the café, houses and cats (big sphere head, capsule body, cone ears) from `LatheGeometry` or `ExtrudeGeometry` and rounded primitives (drei `RoundedBox`). Scatter trees, flowers and teacups with `<Instances>`. Animate gently with drei `<Float>` or `maath` damping.
- **glTF (if any):** model during the sprint (GATE 03). Run it through `gltf-transform` (Meshopt or Draco compression, WebP textures) and use `npx gltfjsx --transform` to generate a typed JSX component. Keep the total scene payload under about 300 KB.
- **Color management:** R3F v9 handles sRGB output by default. Pass palette hex values straight to `color` so they match the CSS tokens. Use `flat` on `<Canvas>` (no tone mapping) if colors look washed out.

## 7. Accessibility and the containment gates

- The canvas gets `aria-hidden="true"` (or `role="img"` with an `aria-label` describing the neighbourhood). All meaning and every escape route lives in real DOM: an `<h1>`, a plain-language explanation, `<a href="/">`, the suggested-route link, and an `aria-live="polite"` region for interaction results.
- Interactive 3D props need DOM equivalents. Either use real `<button>` elements in an overlay (drei `<Html>` positioned at the prop, or a visually styled button row), or `@react-three/a11y` (`<A11y role="button">`), which mirrors focusable elements into the DOM. Plain HTML buttons are simpler and more reliable for judges testing with Tab, Enter, Space and Esc.
- **Reduced motion:** check `matchMedia('(prefers-reduced-motion: reduce)')`. If it matches, use `frameloop="demand"`, turn off `Float` and auto-rotation, and keep instant state changes. Or render the static poster instead of the canvas.
- **Performance:** `dpr={[1, 1.75]}`, `<AdaptiveDpr pixelated={false}/>`, `<PerformanceMonitor onDecline={...}>` to drop detail, `frameloop="demand"` when idle, and pause rendering when the tab is hidden or the canvas is off-screen. Use `gl={{ antialias: true, powerPreference: 'low-power' }}` for small scenes.
- **Zero console errors:** detect WebGL support before mounting (for example, try `canvas.getContext('webgl2')`). Wrap the canvas in a React error boundary that swaps in the poster. Handle `webglcontextlost` by falling back to the poster. Make sure no glTF or texture 404s happen on nested paths.
- Responsive: let the canvas fill its container. At 360px, place the scene above or behind the text and keep the Home link in normal flow, never only inside the canvas.

## 8. Budget targets

- JS for the 3D island: about 250-300 KB gzip (three + fiber + a few drei helpers), loaded after first paint. The HTML 404 content paints immediately.
- 3D assets: under 300 KB total. The poster image is under 60 KB (WebP or AVIF).
- 60 fps on a mid-range phone at 360px. Keep draw calls under about 100 by instancing repeated props.

## 9. Open questions for the coordinator

- These notes were written before the concept was final, from the general `context.md` only. The selected concept is now Kettle & Kitten (a first-person 3D paper neighbourhood behind a cat café, built from the URL, with Postmaster Mochi); see `reports/Kettle and Kitten 3D 404 concept.md`. Section 6 still applies.
- Decide between full R3F 3D and the hybrid "paper 2.5D + one 3D hero prop" approach. The hybrid is lower risk for the craft, a11y and performance points.

## Sources

- npm registry `latest` tags and package manifests (registry.npmjs.org), checked 29 Nov 2026
- Bundle sizes: bundlephobia.com API
- R3F installation / Next.js notes: https://r3f.docs.pmnd.rs/getting-started/installation
- R3F v9 migration guide: https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide
- three.js WebGPURenderer manual: https://threejs.org/manual/en/webgpurenderer
- WebGPU browser support: https://web.dev/blog/webgpu-supported-major-browsers
- WebGPU vs WebGL performance discussion: https://discourse.threejs.org/tag/webgpu-renderer/1686
- three.js releases: https://github.com/mrdoob/three.js/releases
