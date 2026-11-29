# Brand

| file | viewBox | notes |
|---|---|---|
| `logo.svg` | 0 0 702 160 | mark + "Kettle & Kitten" wordmark. Fraunces (wght 640, opsz 72, SOFT 100, WONK 1) converted to **paths** with fontTools; per-glyph baseline/rotation jitter, `kk-crayon` grain, wax swash underline. Ink `#592a35`, ampersand cap red. No `<text>`, no font needed. Group ids `logo`, `logo-mark`, `logo-wordmark`. |
| `logo-mark.svg` | 0 0 160 160 | apricot kettle with cat ears (right ear ginger like Mochi), sleepy face, side handle, steam |
| `paw-stamp.svg` | 0 0 160 160 | textured scalloped red paw stamp (pencil filter), for decoration and stamps at larger sizes |
| `og-image.svg` | 0 0 1200 630 | source of `/og-image.png`: lamp, counter, bell, `characters/mochi/mochi-asleep-letter.svg` (inlined, rig ids renamed to `data-part`), logo |

Site files in `/public`:
- `favicon.svg`: flat, unfiltered scalloped red stamp with a paper paw (reads at 16px).
- `favicon-32.png` (32×32), `apple-touch-icon.png` (180×180, opaque paper background), `favicon.ico` (16/32/48).
- `og-image.png` (1200×630, RGB).

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:image" content="/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
```
The logo needs a text alternative in HTML, e.g. `<img src="/assets/brand/logo.svg" alt="Kettle & Kitten">`.
