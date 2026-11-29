# Interface pieces

All are decorative backgrounds (`aria-hidden="true"`). Put labels and accessible names in HTML (`<button aria-label>` etc.). Slots are `<rect id="…-slot" fill="none">` that show where HTML text goes.

| file | viewBox | slot | use |
|---|---|---|---|
| `sound-on.svg` / `sound-off.svg` | 0 0 96 96 | none | speaker inside a perforated postage-stamp frame, for the sound toggle |
| `tag-button.svg` | 0 0 260 96 | `tag-button-slot` (52,22 186×54) | kraft luggage-tag button with hole and string |
| `tag-button-hover.svg` | 0 0 260 96 | `tag-button-hover-slot` | lighter kraft, tilted −2.5°; swap on `:hover`/`:focus-visible`, or just `transform: rotate(-2.5deg)` the normal one |
| `tag-button-plain.svg` | 0 0 120 72 | `tag-button-plain-slot` (24,24 72×24) | 9-slice friendly plain kraft label |
| `caption-box.svg` | 0 0 360 156 | `caption-box-slot` (30,24 300×82) | Mochi's speech note with tail at bottom left (tail tip about 58,150) |
| `caption-box-left/-mid/-right.svg` | 100 / 160 / 100 wide × 156 | none | stretchable 3-piece version |
| `mic-button.svg` | 0 0 96 96 | none | round pencil button with mic |
| `mic-button-active.svg` | −6 0 108 96 | none | red wax version with sound rings (listening) |
| `lang-switcher.svg` | 0 0 320 88 | `lang-switcher-slot-1..3` | three stamps (apricot / sage / butter), backgrounds only; EN / हिन्दी / 日本語 labels are HTML |
| `lang-stamp.svg` | 0 0 104 84 | `lang-stamp-slot` (22,20 60×44) | a single stamp frame, if you'd rather build the switcher from three buttons |

## CSS guidance

**Plain tag (9-slice):** the border is uniform, so `border-image` works:
```css
.tag-btn { border: 24px solid transparent; border-image: url(/assets/ui/tag-button-plain.svg) 24 fill / 24px stretch; padding: 0 .5rem; }
```

**Caption box that grows with the text:** use the three pieces. `-mid` has `preserveAspectRatio="none"`, so it stretches.
```css
.caption { display: grid; grid-template-columns: 100px 1fr 100px; min-height: 156px; }
.caption::before { content: ""; background: url(/assets/ui/caption-box-left.svg) no-repeat 0 0 / 100% 100%; }
.caption > .text { background: url(/assets/ui/caption-box-mid.svg) 0 0 / 100% 100%; padding: 24px 0 50px; }
.caption::after  { content: ""; background: url(/assets/ui/caption-box-right.svg) no-repeat 0 0 / 100% 100%; }
```
The text body sits inside y 24–106 (of 156). The bottom 36 units belong to the tail, so pad the bottom by about 50px. You can also skip the pieces: `background: url(caption-box.svg) 0 0 / 100% 100%` on a fixed-ratio box stretches acceptably at ratios up to about 3:1.

**Hover:** add `transition: transform .15s; transform: rotate(-2deg) translateY(-1px)` on hover. With `prefers-reduced-motion`, keep it static.
