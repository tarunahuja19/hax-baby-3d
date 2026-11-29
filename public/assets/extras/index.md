# Extras assets

| File | viewBox | Key ids / slots | Notes |
|---|---|---|---|
| `punch-card.svg` | 0 0 360 226 | `punch-card-slot` (title, x74 y16 w270 h40); `punch-slot-1..5` groups, each with `punch-slot-N-mark` (52×52 square for the stamp) and `punch-slot-N-label` (56×18 under the circle) | Slot centres: (60,128) (120,128) (180,128) (240,128) (300,128), r 24. Each has a dashed ring with a ghost paw. It has a gingham header with a small teapot, and ticket notches on both sides. |
| `punch-mark.svg` | 0 0 120 120 | `punch-mark`, mask `punch-mark-ink` | Stamped red paw. Drop it into `punch-slot-N-mark` (52×52), so render it at 52 px. A random rotation of ±10° looks hand-stamped. |
| `corkboard.svg` | 0 0 600 404 | `corkboard-slot` (pin area x34 y34 w532 h332) | Wood frame with nails. The cork texture is a speckle hatch. |
| `pin.svg` (red), `pin-butter.svg`, `pin-sage.svg` | 0 0 80 80 | root = file name | Push pins. The pin point (anchor on the card) is ≈ (40,52). Render at about 24–32 px. |
| `preset-postcard-1..8.svg` | 0 0 200 152 | `preset-postcard-N-slot` (x18 y96 w164 h40) | Illustrations: 1 teacup, 2 Mochi face, 3 paw, 4 flowers, 5 sun, 6 house, 7 strawberry cake, 8 map. The phrase goes in the slot as HTML. Pin anchor is the top centre, ≈ (100,10). |
| `night-shift-bg.svg` | 0 0 1600 500 | `night-shift-parade-slot` (x0 y212 w1600 h160) | Night café: starry arched windows (moon in the first only), two paper lanterns, string lights, hanging plants and jar shelves, plus the counter. **Cats walk on the counter top at y ≈ 366.** Horizontally tileable: every element repeats with period 800, string-light hooks and hanging plants sit at x 0/800/1600, and the bands extend past both edges. One compromise: the pencil-filter noise is not periodic, so a seam in the grain may be faintly visible at x 0/1600. |

Renders: `design/renders/extras/*.png` (+ `night-shift-bg-1600.png` full size), sheet `design/renders/extras/_contact-sheet.png`.
