# Real-page art

| file | viewBox | slot / notes |
|---|---|---|
| `home-cafe-front.svg` | 0 0 800 600 | storefront: cornice, sign board, striped scalloped awning, window with herbs and a warm interior, green door with a blank kraft tag, wall lamp, potted tree, bench with a cup, Mochi awake on the step (geometry from `mochi-v2`, rig ids renamed to `data-part` so it never clashes with the live Mochi rig). `home-cafe-front-sign-slot` (264,142 274×32): logo or name goes here (HTML, or overlay `brand/logo.svg`). |
| `menu-matcha-latte.svg` | 0 0 160 160 | cup with matcha and heart art, tea leaves |
| `menu-chai.svg` | 0 0 160 160 | clay kulhad of chai, cinnamon sticks, star anise |
| `menu-coffee.svg` | 0 0 160 160 | dusty-blue mug with coffee, beans |
| `menu-hot-chocolate.svg` | 0 0 160 160 | red mug, whipped cream, pink marshmallows |
| `menu-cookies.svg` | 0 0 160 160 | stack of choc-chip cookies, cat-face cookie on top |
| `menu-cake.svg` | 0 0 160 160 | strawberry shortcake slice with fork |
| `cat-portrait-1..6.svg` | 0 0 200 250 | kraft card, washi tape, tinted portrait window, `cat-portrait-N-slot` (30,196 140×32) for the name |
| `visit-map.svg` | 0 0 480 360 | streets, river with two bridges, blocks, trees, park, red dotted path from a house to the café (teacup in a red stamp, at about 236,70), north arrow (no letters) |
| `opening-hours-sign.svg` | 0 0 240 300 | chalkboard in a wood frame hanging on twine, chalk cup and paw doodles; `opening-hours-sign-slot` (56,116 128×124). Use light chalk-coloured HTML text (e.g. `#f3ead8`, Caveat/Gaegu). |

## Cat personalities (fixed colours)
1. **Tuxedo**, dapper: black and white with a red bow tie, wide-awake eyes (blue card).
2. **Grey tabby**, sleepy: half-closed eyes (sage card).
3. **Ginger tabby**, cheeky: tongue blep (apricot card).
4. **Calico**, sweet: pink flower behind the ear (butter card).
5. **Colourpoint**, surprised: big round eyes, "o" mouth (blue card).
6. **Blue-grey**, grumpy but lovable: frown, moss scarf (apricot card).

All files are decorative with an empty aria (`aria-hidden`), except `home-cafe-front` (has `aria-label`). Give the menu icons and portraits `alt` text in HTML.
