# Finale assets

| File | viewBox | Key ids / slots | Notes |
|---|---|---|---|
| `wax-seal-door.svg` | 0 0 240 330 | `door-frame` (static arch), `door-panel`, `door-seal` (seal and sage ribbon), `door-seal-crack` (`display="none"`) | Each group carries its own colour and line layers. For the hold-to-open, show `door-seal-crack` as the hold progresses (it can also shake `door-seal`), then fade or scale out `door-seal` and swing `door-panel`. The hinge is on the left edge: `transform-box: view-box; transform-origin: 44px 170px`, then `rotateY(-100deg)` with perspective. Seal centre is (120,184), r≈36. |
| `postcard-front.svg` | 0 0 360 240 | `postcard-cat-slot` (x150 y52 w150 h150, square) | New-home scene with a sunny window, sunbeam, bunting, a sage gingham cushion, a plant and a mug. The generated cat (viewBox 0 0 240 240) goes into the slot at scale 150/240 = 0.625: `<svg x="150" y="52" width="150" height="150" viewBox="0 0 240 240">`. The cat's ground (y 222 of 240) lands at y 190.75, which is the cushion's top surface. |
| `postcard-back.svg` | 0 0 360 240 | `postcard-message-slot` (x22 y30 w162 h166), `postcard-stamp-slot` (x288 y24 w50 h60), `postcard-address-slot` (x210 y108 w132 h88) | Airmail edge stripes, faint writing lines, a crayon divider at x≈198, a dashed stamp box and an ink paw signature near (172,206). A route stamp from `/assets/mail/stamp-*.svg` (viewBox 120×150) fits the stamp slot at scale ≈ 0.4. |

Renders: `design/renders/finale/*.png`, sheet `design/renders/finale/_contact-sheet.png`.
