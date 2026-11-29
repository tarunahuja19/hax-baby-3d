# artifacts/ — drop folder

Raw output from the artifact agent goes here (SVGs, copy, rules, audio). This folder is **not deployed**.
Each item is reviewed and merged into the app by its owner:

| Artifact | Target | Merge check |
|---|---|---|
| SVG art (`<g id="mochi-ear-left">` naming) | `src/art/` | card still renders with JS off, no console errors, `scripts/check-404.ps1` passes |
| Copy: `strings/<lang>.json`, `rules.json` | `content/` | every lineId has a string, EN lines ≤ 60 chars, rules match `Rule` in `src/contracts/types.ts` |
| Voice clips `<lineId>.<mochi|player>.opus` | `public/voice/` | load one at a time only after sound is on; mute works |
