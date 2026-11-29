# Kettle & Kitten: Art Style Rules (v3, hand-drawn colored pencil)

**Approved exemplar:** `design/proto/mochi-v2.svg` (render: `design/proto/mochi-v2.png`). Match it.
**Shared filters:** `public/assets/_shared/kk-defs.svg`. **Hatch helper:** `scripts/svgkit/hatch.py`.

## Mood
These should look like children's-book illustrations drawn with colored pencil and soft oil pastel. The paper shows through the colour, edges are rough and slightly wobbly, and you can see short diagonal strokes. There are no clean vector outlines. The setting is a Japanese zakka café: kraft paper, linen, washi tape, rubber stamps, potted herbs and gingham. The mood is calm, warm and gently funny.

The user's two references show:
1. A girl with a flower crown: dense colored-pencil fills, soft blush, a simple dot eye and a curved red smile.
2. A loose pastel calico cat: big ringed eyes, a pink T-shaped nose, round blush dots, whiskers that reach past the face, and a dark line used only on parts of the contour.

Describe those qualities in your own drawing. Never trace or copy a reference.

## How to build every asset (SVG)
1. **Colour layer.** Flat fills of simple, slightly irregular shapes, all inside one group with the `kk-pencil` filter (`kk-pencil-lg` for scenes wider than about 600 units). Use the **rotate trick** so the streaks run diagonally:
   ```xml
   <g transform="rotate(-30 CX CY)"><g filter="url(#kk-pencil)"><g transform="rotate(30 CX CY)">
     … fills, hatch marks …
   </g></g></g>
   ```
2. **Shading.** Use darker hatch marks (`hatch.py`) inside the colour group, clipped to the shape with a clipPath. Add a few lighter or white dabs for highlights. Don't draw shade as long stripes or a second flat blob.
3. **Crayon line layer.** Draw lines in a separate group above the colour, with filter `kk-crayon`, in charcoal `#3f3238` or a soft brown `#8a6a5a`. Line only **some** of the contour: ears, a leg, the bottom of an object, the rim of a cup. Faces, whiskers, stitches and small details go here too. Line widths are 1.5–2.8 at a 240-unit scale.
4. **Ground shadow.** A loose crayon scribble line or a soft pencil smudge under the object.
5. **No** hard 2.5px uniform outlines, die-cut sticker borders, gradients, or cyan, purple or neon colours.

## Palette
Core brand tokens (UI and text):

| | Hex | Use |
|---|---|---|
| paper | `#fff1cb` | page background, stationery |
| apricot | `#f8c9ba` | counter, cards |
| strawberry ink | `#592a35` | **all readable text**, UI ink |
| wax | `#b87579` | seals, scallops |

Illustration pencils (warmer and richer, since they sit on paper):

| | Hex | | | Hex |
|---|---|---|---|---|
| charcoal line | `#3f3238` | | soft brown line | `#8a6a5a` |
| milk-tea fur | `#efd2a8` | | fur hatch | `#d39a68` |
| ginger | `#e58b45` | | ginger hatch | `#c4652a` |
| white fur / highlight | `#fffaf2` | | blush | `#ef8f86` |
| cap red | `#b8585c` | | cap hatch | `#8f3e44` |
| brass / butter | `#f0c766` | | brass hatch | `#c99a3a` |
| moss | `#7f9a6c` | | moss dark | `#5f7a52` |
| sage | `#b9c99e` | | kraft | `#dcb48c` |
| kraft dark | `#b98e66` | | wood | `#cf9a72` |
| wood dark | `#a8714f` | | apricot pencil | `#f4b9a5` |
| dusty blue (sparingly: window sky, a teacup) | `#a9bcc9` | | night ink | `#3e2731` / `#5a3a45` |
| lamp glow | `#ffd98a` | | | |

## Mochi (main character)
- **Look:** milk-tea fur with a white muzzle, chest and paws. Her **right ear is ginger** with a ginger patch on her head, and her tail tip is ginger. She has big ringed eyes, a pink T-nose, an `ω` mouth, blush circles, long whiskers, a red pillbox postal cap with a brass band and an envelope badge, and a moss collar with a brass bell. Big head (about 0.55 of her height), small bean body. She is never a black cat.
- **ViewBox** `0 0 240 240`, ground at y ≈ 222, head centre ≈ (120, 104). Mail-sack and walk poses can use a wider viewBox (`0 0 320 240`), keeping the same scale.
- **Rig ids, the same in every pose:** `mochi-root, mochi-shadow, mochi-tail, mochi-body, mochi-paws, mochi-paw-l, mochi-paw-r, mochi-collar, mochi-bell, mochi-head, mochi-ear-l, mochi-ear-r, mochi-face, mochi-eyes (mochi-eyes-open | -half | -closed), mochi-nose, mochi-mouth, mochi-blush, mochi-whiskers, mochi-cap`.
  - Because colour and line are separate layers, a part may appear in both. Name the colour piece `<id>` and its line piece `<id>-line`, so code can transform both together.

## Cat kit (generated cats)
- Shared viewBox `0 0 240 240` and anchors are in `public/assets/characters/cat-kit/catKit.json`.
- Recolourable fills **must use the style property**, `style="fill:var(--fur,#efd2a8)"`. A `fill="var(..)"` presentation attribute does **not** work. Use the variables `--fur`, `--fur-hatch`, `--fur-2` (second pattern colour) and `--fur-3` (calico third colour).

## Text policy
- **No translatable or interactive text inside SVG.** Notes, tags, captions, signs, the punch card, the postcard back, labels and the opening-hours sign are paper backgrounds with an empty slot `<rect id="<asset>-slot" fill="none"/>`. The real text is HTML, so it works in EN, हिन्दी and 日本語 and with screen readers.
- Decorative fixed text is allowed: the postmark "ADDRESSEE MOVED · 404", the stamp value "404", and the H, O, M, E letters. Draw it as **paths** (hand-lettered strokes), not `<text>`, so it renders identically everywhere.

## 3D world cutouts (items 15–25, 33–34)
- The 3D neighbourhood is a pop-up paper diorama. three.js `SVGLoader` + `ExtrudeGeometry` extrude each layer into card stock.
- Cutout SVGs contain **only filled `<path>` elements**: no strokes, filters, `<text>`, clipPaths, masks, gradients, opacity, `<use>`, circles or rects. Convert everything to paths.
- Use one `<g data-layer="name" data-z="n" fill="#hex">` per paper layer. `n` is the stacking order, 0 at the back, with about 1.5 units of depth per step.
- The charcoal backing layer (data-z 0) is a rough, slightly larger silhouette, which gives a visible "inked" card edge.
- Draw hatch marks as thin filled sliver paths in their own layer, a few per asset and no more.
- In 3D the pencil grain comes from a shared generated canvas texture (`src/lib/three/pencilTexture.ts`), so cutouts need no texture of their own.
- Each cutout also gets a matching `-preview.png` render.

## Files and ids
- Put assets in `public/assets/<group>/…` and reference them with absolute paths (`/assets/...`).
- Use kebab-case ids prefixed with the asset name. Shared filters keep their `kk-` ids; copy the filter defs into each standalone file.
- Every asset must render cleanly with `rsvg-convert`. Check a PNG render by eye before calling it done.
