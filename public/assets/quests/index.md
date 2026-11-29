# Quest assets (flat SVG, colored-pencil style)

All files are self-contained: they have their own copies of `kk-pencil` / `kk-crayon`, no `<text>`, and wobbly crayon partial outlines. The root group id matches the file name. Slots are `<rect fill="none">` placeholders for HTML text.

| File | viewBox | Key ids / slots | Notes |
|---|---|---|---|
| `letter-h.svg` `letter-o.svg` `letter-m.svg` `letter-e.svg` | 0 0 200 200 | root `letter-<x>`, glyph group `letter-<x>-glyph` | Open envelope with a card. The big letter is a hand-lettered stroke path, not text. Tints: H sage, O apricot, M butter, E kraft. |
| `herb-patch.svg` | 0 0 320 220 | `herb-patch` | Raised bed with basil, rosemary, mint and chamomile. The soil line is at about y 130, and the front board top is at y 146. |
| `seed-packet.svg` / `seed-packet-butter.svg` / `seed-packet-apricot.svg` | 0 0 120 160 | `seed-packet-slot` / `seed-packet-butter-slot` / `seed-packet-apricot-slot` (x26 y106 w68 h30) | Sprout, flower and radish motifs. The slot is the cream label (put the letter or word in HTML). |
| `plant-label.svg` | 0 0 120 200 | `plant-label-slot` (x22 y26 w76 h50) | Wooden stake. The ground line is at y ≈ 160. |
| `house-cat-legs.svg` | 0 0 260 280 | `leg-fl` `leg-fr` `leg-bl` `leg-br`, `house-cat-legs-tail`, `house-cat-legs-house` | Each leg group contains its own colour and line layers, so a single CSS transform moves the whole leg. Leg pivots (top of leg, `transform-box: view-box`): fl (90,194), fr (170,194), bl (110,192), br (150,192). Tail pivot (186,186). Paw ground is y ≈ 256 (front) / 246 (back), and the shadow is at y 266. Suggested walk: rotate legs ±12° in alternate pairs (fl+br / fr+bl). |
| `boxes.svg` | 0 0 240 240 | `boxes-bottom`, `boxes-middle`, `boxes-top` | Three taped kraft boxes. Icons: arrows, cup, paw. Ground is y ≈ 222. |
| `box-single.svg` | 0 0 160 160 | `box-single-box` | For the "box that wiggles". Use `transform-origin: 72px 136px` (bottom centre). |
| `yarn-bridge.svg` | 0 0 600 240 | `yarn-bridge-gap-slot` (x303.8 y182.7 w34 h18) | 12 plank positions, and plank #7 is missing. Gap centre is (320.8, 191.7), plank rotation is −1.4°. Posts are at x 44 / 556. |
| `missing-plank.svg` | 0 0 100 60 | `missing-plank` | Drawn at 2× the bridge plank, so the pencil grain survives at small size. Render it at width 50 so it matches a bridge plank (34×18). To drop it into the gap, centre it on the gap centre and rotate it −1.4°. |
| `window-seat.svg` | 0 0 320 250 | `window-seat-cushion-slot` (x100 y110 w120 h62) | Arched window with gingham curtains and a sunbeam. The bench top is y ≈ 170. Place `cushion.svg` with its bottom (y≈112 in cushion space) on y 172. |
| `cushion.svg` | 0 0 200 124 | `cushion-warmth` (3 rising warmth squiggles, can be toggled or animated) | Gingham cushion. The top surface centre is at y ≈ 34, so the note sits there. |
| `thank-you-note.svg` | 0 0 200 150 | `thank-you-note-slot` (x32 y52 w136 h58) | Folded note with a pink paw and heart doodle. |
| `yarn-ball.svg` | 0 0 220 190 | `yarn-strand` (loose strand, own colour and line) | Ball centre (100,96) r≈64. The strand starts at (150,140). |
| `paw-print.svg` | 0 0 100 100 | `paw-print` | Inky strawberry-ink print with a faint smudge. |
| `paw-trail.svg` | 0 0 400 240 | `paw-trail-1` … `paw-trail-6` (oldest → newest, fading opacity) | S-curve from the bottom-left (30,214) to the top-right (372,34). Animate by staggering the groups. |

Renders: `design/renders/quests/*.png`, contact sheet `design/renders/quests/_contact-sheet.png`.
