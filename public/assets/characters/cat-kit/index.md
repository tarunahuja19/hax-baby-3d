# Cat kit (generated cats, one per URL)

Data: `catKit.json` (anchors, enums, furs, pattern rules, weights, layer order, seed order).
Code: `src/lib/catkit/composeCat.ts` (`composeCatFromSeed(seed)`, `choicesFromSeed`, `composeCat(choices, {baked})`),
with part markup embedded in `src/lib/catkit/parts.generated.ts`.
Reference composer and previews: `scripts/svgkit/compose.py` (byte-identical output to the TS one).
Rebuild: `python3 scripts/svgkit/catkit_build.py && python3 scripts/svgkit/compose.py --emit-ts`.
Checks: `scripts/svgkit/test_catkit.sh`. Sheet: `design/renders/catkit/_sheet.png`.

All parts share viewBox `0 0 240 240` (Mochi scale; ground y 222).

## Anchors
| anchor | value |
|---|---|
| headCentre | (120,104) |
| headTop (hat) | (120,48) |
| neck (under the head) | (120,156) |
| chin | (120,158) |
| earLeftRoot / earRightRoot | (84,60) / (156,60) |
| tailRoot | (156,212) |
| pawLineY / groundY | 219 / 222 |
| eyes / nose | (97,106), (143,106) / (120,120) |

## Part files
Each file has one top group `<g id="catkit-…">` with sub-groups; the composer places each sub-group in the shared layer.

| file | top id | sub-groups |
|---|---|---|
| head.svg | catkit-head | -defs (clipPath `catkit-clip-head`), -color, -line |
| body-round / -slim / -loaf.svg | catkit-body-<b> | -defs (clipPath `catkit-clip-body-<b>`), -shadow, -color (incl. `-paws`), -line |
| ears-pointy / -round / -folded.svg | catkit-ears-<e> | -color (behind head), -front (in front of head: folded), -line |
| tail-curl / -straight-up / -fluffy.svg | catkit-tail-<t> | -color, -line |
| pattern-solid / -tabby / -tuxedo / -calico / -spots.svg | catkit-pattern-<p> | -head, -body-round, -body-slim, -body-loaf, -tail-curl, -tail-straight-up, -tail-fluffy (colour only, clipped) |
| face.svg | catkit-face | -color (`catkit-blush`), -line (`catkit-eyes-open` / `-happy` / `-closed`, `catkit-nose`, `catkit-mouth`, `catkit-whiskers`) |
| acc-bow / -scarf / -bell-collar / -tiny-hat.svg | catkit-acc-<a> | -color, -line (fixed colours) |
| cat-walk-a.svg / cat-walk-b.svg | cat-walk-a / -b | parade walker, see below |

## Layer order (composed SVG)
1. shadow: `body.shadow` (crayon)
2. colour (rotate trick + `kk-pencil`): tail.color, pattern.tail-<t>, body.color, pattern.body-<b>, ears.color, head.color, pattern.head, ears.front, face.color, acc.color
3. line (`kk-crayon`): body.line, tail.line, ears.line, head.line, acc.line
4. face (`kk-crayon`): one eye state + nose, mouth, whiskers

## Colour variables
Recolourable fills use the style form, e.g. `style="fill:var(--fur,#efd2a8)"`:
`--fur`, `--fur-hatch`, `--fur-2` (stripes/spots/calico patch 1/tuxedo white), `--fur-3` (calico patch 2),
`--face-line` (mouth and sleepy-eye line; light on charcoal fur).
rsvg-convert honours the `var()` fallback but NOT values set on an ancestor, so the composers bake colours
by default (`baked:false` keeps var() and writes the values on the root `<svg style>` for browsers).

Furs: cream, white, ginger, caramel, cocoa, grey, blue-grey, charcoal (each `{name,fur,furHatch,stripe[,faceLine]}`).
Pattern rules (`patternRules`): tabby/spots use the fur's `stripe`; tuxedo uses white `#fffaf2` on dark-ish furs;
calico is always white fur with one of three `{fur2,fur3}` pairs.

## Seeded choice order (xmur3 + sfc32, 12 warm-up draws)
body, ears, tail, pattern (weighted solid 2/tabby 3/tuxedo 2/calico 1/spots 1), fur (from the pattern's allowed list),
calicoPair (always drawn), accessory (none/bow/scarf/bell-collar/tiny-hat), eyes (open 3/happy 1/closed 1).

## Parade walker (`cat-walk-a.svg`, `cat-walk-b.svg`)
viewBox `0 0 320 240`, faces right (flip with `scaleX(-1)`), ground y 222, frame B bobs the body up 2.
Same var() fur system. Ids: `cat-walk-<f>`, `-shadow`, `-color`, `-line`, `-face`.
Hidden pattern groups `cat-walk-<f>-pattern-<p>-body|-head|-tail|-paws` carry `class="catwalk-pattern-<p>"`
(p = tabby, tuxedo, calico, spots); turn one on with CSS `.catwalk-pattern-tabby{display:inline}`.
Previews: `design/renders/catkit/_walk_sheet.png`.

## Notes
- Composed cats reuse the ids `kk-pencil`, `kk-crayon`, `catkit-clip-head`, `catkit-clip-body-<b>`; the definitions are identical, so several cats on one page are fine.
- No text in any SVG; give the cat an accessible name in HTML.
