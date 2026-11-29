# Mail assets

| File | viewBox | Key ids / slots | Notes |
|---|---|---|---|
| `envelope.svg` | 0 0 320 300 | `envelope-back`, `envelope-letter` (+ `envelope-letter-slot` x56 y128 w208 h136), `envelope-front` (+ `envelope-address-slot` x104 y216 w140 h50), `envelope-flap` | Paint order: back → letter → front → flap. **Flap hinge line is y = 110** (envelope body spans x 30–290, y 110–280). To open, use `transform-box: view-box; transform-origin: 160px 110px; transform: scaleY(-1)` (or `rotateX(180deg)` with perspective). An opened flap reaches y ≈ 22. Once the flap has passed 90°, move it behind the letter (reorder it before `envelope-letter`, or give it a lower z-index on a separate layer), otherwise it covers the rising letter. The letter slides up about 90 units. The wax seal on the flap tip is inside `envelope-flap`. |
| `postmark.svg` | 0 0 300 200 | `postmark-ink` | Double-ring cancel centred at (96,100) r 70. "ADDRESSEE MOVED" runs around the top arc and "· 404 ·" around the bottom. Both are hand-lettered monoline stroke paths (no text, no font). There are five wavy cancel lines (x 170–302) and a paw in the centre, in strawberry ink at 0.88 opacity. The text is fixed decoration only. Overlay the broken URL and date in HTML if they are needed. |
| `stamp-menu.svg` `stamp-cats.svg` `stamp-visit.svg` `stamp-home.svg` | 0 0 120 150 | root = file name | Perforated (scalloped) stamps with a teacup, paw, map pin and house, each with a hand-lettered "404" value. Route mapping: menu → `/menu`, cats → our cats, visit → visit, home → `/`. Labels stay in HTML. |
| `paw-stamp.svg` | 0 0 120 120 | `paw-stamp`, mask `paw-stamp-ink` | Round rubber-stamp paw in cap red. Knock-out speckles come from a mask, so it works on any background. |
| `wax-seal.svg` | 0 0 140 150 | `wax-seal` | Blob seal with an embossed paw ring and three drips. Seal centre is (70,66), r≈48. |

Renders: `design/renders/mail/*.png`, sheet `design/renders/mail/_contact-sheet.png`.
