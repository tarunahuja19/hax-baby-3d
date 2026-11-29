# Café neighbours (fixed colours)

Built by `scripts/svgkit/neighbours_build.py`. regular-1..3 reuse the cat-kit construction (viewBox `0 0 240 240`,
same anchors as `../cat-kit/catKit.json`) with props added; ids are renamed from `catkit-` to `<file>-`
(e.g. `regular-1-head-color`, `regular-1-clip-head`) so they never collide with generated cats.
Renders: `design/renders/neighbours/<name>.png`, sheet `design/renders/neighbours/_sheet.png`.

| file | viewBox | what | key ids |
|---|---|---|---|
| regular-1.svg | 240×240 | old grey cat (white muzzle) with brass reading glasses, reading a newspaper (print drawn as plain strokes), blue teacup with steam | `regular-1-body-round-color`, `regular-1-eyes-closed`, … |
| regular-2.svg | 240×240 | chubby ginger tabby (loaf body), happy eyes and tongue, strawberry shortcake slice on a plate | `regular-2-*` |
| regular-3.svg | 240×240 | tiny tuxedo kitten (cat scaled 0.78 about the ground point), yellow scarf, cup of milk | `regular-3-*` |
| wall-sleeper-a.svg | 320×200 | grey tabby loaf asleep on the wall | `wall-sleeper-a`, `-wall`, `-cat`, `-zzz` |
| wall-sleeper-b.svg | 320×200 | ginger tabby curled up, tail wrapped round | `wall-sleeper-b`, `-wall`, `-cat`, `-zzz` |
| wall-sleeper-c.svg | 320×200 | white-and-cocoa cat flopped on its side, paws dangling over the edge | `wall-sleeper-c`, `-wall`, `-cat`, `-zzz` |

The wall segment (plaster with stone courses, kraft cap, moss tufts; top surface y ≈ 112–128) is its own group
`<name>-wall` and can be hidden when the cat sits on scene architecture instead. The cat stands on y ≈ 118.
`-zzz` is a decorative hand-drawn "z z" mark that you can hide or animate.
