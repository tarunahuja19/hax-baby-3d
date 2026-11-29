# Café counter scene (first screen of the 404 card)

All items share one **scene coordinate system: `0 0 1200 800`**. Each file has its own tight viewBox, drawn at **scale 1**, so the viewBox width is the item's width in the scene. To place an item, put its top-left corner at (x, y) and size it to its viewBox (w × h). For a responsive card, wrap everything in an element with `aspect-ratio: 1200/800` and use percentages: `left = x/1200`, `top = y/800`, `width = w/1200`.

Render of the composition: `scene-preview.svg` / `scene-preview.png`. It uses `design/proto/mochi-v2.svg` as a stand-in Mochi. A night variant (window-night + lamp-dim) is in `design/renders/cafe/scene-preview-night.png`.

## Placement (back to front = z-order)

| z | file | x | y | w × h | notes |
|---|---|---|---|---|---|
| 0 | (page background `#fff1cb` + optional kk-grain) | 0 | 0 | 1200 × 800 | not an asset |
| 1 | `window-day.svg` / `window-night.svg` | 80 | 60 | 330 × 370 | same frame; swap for day/night |
| 2 | `lamp-on.svg` / `lamp-dim.svg` | 500 | 0 | 240 × 320 | cord starts at local (120,0); `lamp-on-halo` is the one allowed radial gradient (`lamp-on-glow`) |
| 3 | `back-shelf.svg` | 740 | 128 | 420 × 270 | kettle group `shelf-kettle` (+ `shelf-kettle-line`) |
| 4 | `counter.svg` | 0 | 510 | 1200 × 290 | counter top surface runs about scene y 512–552 |
| 5 | `cardboard-box-back.svg` | 360 | 324 | 320 × 236 | group `box-back` |
| 6 | **Mochi** (240 viewBox) | 398 | 262 | 264 × 264 | scale 1.1; the box front hides her from the chest down |
| 7 | `cardboard-box-front.svg` | 360 | 324 | 320 × 236 | group `box-front`, opaque underpaint so Mochi never shows through |
| 8 | `counter-bell.svg` | 812 | 452 | 110 × 100 | for `counter-bell-ding.svg` (viewBox starts at −10,−4) use x 802, y 448, w 130 |
| 9 | `pencil-note.svg` | 704 | 560 | 460 × 240 | `pencil-note-slot` = local (64,40, 316×176), i.e. scene (768,600, 316×176) |

### Steam origin
The kettle spout tip is at **local (14, 122)** in `back-shelf.svg`, which is **scene (754, 250)**. It is also marked as `<circle id="shelf-kettle-steam-origin">`.

### HTML slots (text policy: no text inside SVG)
- `pencil-note-slot`: the 404 message and the "Back to the café" link go here. Lay out the HTML over the slot rect, with a little rotation (about −1°) if you want it to match the paper.
- `counter-tag-slot` (local 244,160, 50×70): optional, very short label on the kraft tag.

## Files
| file | ids |
|---|---|
| `counter.svg` | `counter`, `counter-washi`, `counter-tag`, `counter-tag-slot` |
| `back-shelf.svg` | `back-shelf`, `shelf-kettle`, `shelf-kettle-line`, `shelf-kettle-steam-origin` |
| `window-day.svg`, `window-night.svg` | `window-day` / `window-night` |
| `lamp-on.svg`, `lamp-dim.svg` | `lamp-on` (`lamp-on-halo`, gradient `lamp-on-glow`) / `lamp-dim` |
| `cardboard-box.svg` | `cardboard-box` > `box-back`, `box-front` (both groups in one file) |
| `cardboard-box-back.svg`, `cardboard-box-front.svg` | the same two halves as separate files, same viewBox, for `<img>` layering |
| `counter-bell.svg` | `bell-base`, `bell-dome`, `bell-button` (+ `-line` twins) |
| `counter-bell-ding.svg` | same ids, dome and button tilted −7°, button pressed, plus `bell-ding-lines` |
| `pencil-note.svg` | `pencil-note`, `pencil-note-pencil`, `pencil-note-slot` |

## Integration notes
- **Sandwiching Mochi** between `box-back` and `box-front` only works in one of two ways. You can inline `cardboard-box.svg` in the DOM and insert Mochi between the two groups. The simpler way is to stack `cardboard-box-back.svg`, Mochi, then `cardboard-box-front.svg` as three absolutely positioned `<img>`s with the same x, y and w.
- **Animating** the bell groups (`bell-dome` wobble, `bell-button` press) or the kettle needs the SVG **inlined**. Animating a colour group together with its `-line` twin means transforming both. Pivot points: the dome rotates about local (55,80) and the button presses along y.
- `counter-bell.svg` and `counter-bell-ding.svg` share ids. Show only one at a time, or swap them as `<img>`s.
- Every file carries its own copy of the `kk-pencil` / `kk-crayon` filters (`kk-pencil-lg` for the counter). When you inline several files in one page, identical duplicate filter ids are harmless. You can also include `/assets/_shared/kk-defs.svg` once and strip the copies.
- The pencil filter makes fills slightly see-through. Front items (counter, box front, note, window) have an unfiltered underpaint, so they occlude what's behind them.
