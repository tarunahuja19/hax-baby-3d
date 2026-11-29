# Postmaster Mochi: assets

The style follows `design/STYLE.md` v3, built the same way as `design/proto/mochi-v2.svg`: a colour layer inside a `kk-pencil` group (with the rotate trick), hatches clipped to their shapes, a separate `kk-crayon` line layer, then the face on top.
Renders are in `design/renders/mochi/`, and the contact sheet is `design/renders/mochi/_sheet.png`.

## Shared rig (every pose file)
Colour layer: `mochi-root > mochi-shadow, mochi-tail, mochi-body, mochi-paws (mochi-paw-l, mochi-paw-r), mochi-head (mochi-ear-l, mochi-ear-r, mochi-blush, mochi-cap), mochi-collar (mochi-bell)`.
Line layer (crayon): `mochi-tail-line, mochi-body-line, mochi-paws-line (mochi-paw-l-line, mochi-paw-r-line), mochi-head-line (mochi-ear-l-line, mochi-ear-r-line, mochi-cap-line), mochi-collar-line (mochi-bell-line)`.
Face (top-level, above the line layer): `mochi-face > mochi-eyes [data-state] (mochi-eyes-open | mochi-eyes-half | mochi-eyes-closed [data-kind]), mochi-nose, mochi-mouth, mochi-whiskers`.
Optional per pose: `mochi-fx` (crayon marks such as z, ?, sparkles and purr lines), `mochi-letter` / `mochi-letter-line`, `mochi-envelope` / `mochi-envelope-line`, `mochi-legs-far`.

Notes for animation code:
- The head moves as three groups: `mochi-head`, `mochi-head-line` and `mochi-face`. They share the same `transform` in every pose, so apply your transform to all three. The collar uses the head transform in most poses.
- Paws l and r are named by viewer side, as in mochi-v2 (`mochi-ear-r` is the ginger ear, on the viewer's right).
- All three eye groups are present in every pose. To switch eyes, toggle `display="none"`. `data-kind` on the closed group tells you its style: `happy` (^ ^), `sleep` (u u), `squeeze` (> <) or `smug`.
- Clip ids are prefixed with the file name (`mochi-sitting-clip-N`, …), so inlining several poses on one page does not mix up clip shapes. Rig ids are the same in every pose by design, so inline only one pose per page, or swap poses with `<img>`/`<use>`.

## Poses
| File | viewBox | Default eyes | Notes |
|---|---|---|---|
| `mochi-sitting.svg` | 0 0 240 240 | open | Final version of mochi-v2. All hatches are clipped, including the cap, ginger patch, head and body. |
| `mochi-purring.svg` | 0 0 240 240 | closed/happy | Bigger blush with hatching, purr squiggles in `mochi-fx`. |
| `mochi-curious.svg` | 0 0 240 240 | open (wide, 1.18x) | Head `rotate(14 120 150)`, right ear flicked, crayon "?" mark. |
| `mochi-embarrassed.svg` | 0 0 240 240 | closed/squeeze | `mochi-paw-l` (viewer-left) is raised over half the face in its own colour group above the face, with `mochi-paw-l-line`. Only `mochi-paw-r` stays on the ground. Ears back, sweat drop, blush hatch, wobbly mouth. |
| `mochi-proud.svg` | 0 0 240 240 | closed/smug | Chin up, chest puffed. `mochi-paw-r` holds `mochi-letter` (stamp and postmark). Sparkles. |
| `mochi-sleepy-night.svg` | 0 0 240 240 | half | Loaf, drooping cap, dusty-blue night hatches clipped to the head and body, small yawn mouth, z marks. |
| `mochi-asleep-letter.svg` | 0 0 320 240 | closed/sleep | Curled up on a kraft envelope (`mochi-envelope`, a separate pencil group behind her) with a stamp, postmark rings and flap lines. Tail wrapped, cap askew, crayon z z z. The cat is wrapped in `translate(0 -8)` and the whole composition in `translate(0 -10)` inside `mochi-root`, so she grounds at about y 222 like the other poses. |
| `mochi-stretching.svg` | 0 0 320 240 | closed/happy | Front stretch: bum up, front legs forward (the legs are part of the colour layer, and the paws are `mochi-paw-l` and `mochi-paw-r`). |
| `mochi-walking-a.svg` | 0 0 320 240 | open | Side or 3/4 walk, tail up. `mochi-legs-far` (far front and far hind legs, drawn behind the body). `mochi-paw-l` is the near front leg and `mochi-paw-r` is the near hind leg. |
| `mochi-walking-b.svg` | 0 0 320 240 | open | Second frame: legs swapped, body, head and tail bob 3 units up. The swinging near paw is lifted 7 units: the front paw in frame a, the hind paw in frame b. |

## Props
| File | viewBox | Ids |
|---|---|---|
| `mochi-cap.svg` | 0 0 120 92 | `mochi-cap-prop > mochi-cap-colour` (pencil) + `mochi-cap-prop-line` (crayon). Red pillbox, brass band, envelope badge, dark brim, 3/4 front view. |
| `mochi-bell-collar.svg` | 0 0 160 100 | `bell-collar > bell-collar-band`, `bell-collar-bell` (`data-pivot="80 52"`, for the jingle rotation). Each group contains its own colour and line layers. |
| `mochi-mail-sack.svg` | 0 0 200 200 | `mail-sack > mail-sack-letters`, `mail-sack-body` (canvas and strap), `mail-sack-flap` (`data-pivot="100 66"`), `mail-sack-shadow`. Each group contains its own colour and line layers. |
