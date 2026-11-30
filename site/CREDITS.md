# Credits

Everything the site ships or builds with, and the licence it comes under.

## Font

| Asset                          | Author                       | Licence                                           | Notes                                                                                                                                                                                                                    |
| ------------------------------ | ---------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Noto Sans Devanagari 2.007     | The Noto Project Authors     | SIL Open Font License 1.1 (no Reserved Font Name) | Source: <https://github.com/notofonts/devanagari>. Subset (Devanagari blocks, ZWJ/ZWNJ, dotted circle, rupee sign; all layout features kept) and re-packed as WOFF2 with fontTools `pyftsubset`. Files: `public/fonts/`. |
| Outfit Bold (latin subset)     | The Outfit Project Authors   | SIL Open Font License 1.1                         | Source: <https://github.com/Outfitio/Outfit-Fonts>; the Latin WOFF2 as published by Fontsource (`@fontsource/outfit` 5.3.0). Headlines, buttons, navigation. File: `public/fonts/Outfit-Bold.latin.woff2`.               |
| Fraunces Medium (latin subset) | The Fraunces Project Authors | SIL Open Font License 1.1                         | Source: <https://github.com/undercasetype/Fraunces>; the Latin WOFF2 as published by Fontsource (`@fontsource/fraunces` 5.3.0). Eyebrows and the wordmark. File: `public/fonts/Fraunces-Medium.latin.woff2`.             |

The OFL texts are in [`public/fonts/OFL-NotoSansDevanagari.txt`](public/fonts/OFL-NotoSansDevanagari.txt), [`public/fonts/OFL-Outfit.txt`](public/fonts/OFL-Outfit.txt) and [`public/fonts/OFL-Fraunces.txt`](public/fonts/OFL-Fraunces.txt). The Outfit and Fraunces copyright lines were written from the upstream project names and should be checked against the font files' name tables before the repo goes public. A subset is a modified version, which the OFL allows because the font is not sold on its own and keeps its licence. The font has no Reserved Font Name, so renaming is not required.

## Photographs

All under the [Pexels Licence](https://www.pexels.com/license/) (free for personal and commercial use, no attribution required; credited anyway). Source page, photographer and retrieval date (all 2026-11-30) are also in [`public/img/LICENSES.json`](public/img/LICENSES.json). Each page was opened and showed the label "Free" linking to the Pexels Licence. Processed (cropped square, resized, WebP) by `scripts/process-photos.mjs`.

| Used for                             | Photographer        | Source page                                                                                                    |
| ------------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| Home page hero                       | Anh Nguyen          | <https://www.pexels.com/photo/assorted-artisan-bread-rolls-on-wooden-board-30767876/>                          |
| Product: Country sourdough           | Geraud Pfeiffer     | <https://www.pexels.com/photo/sourdough-bread-with-burnt-crust-on-table-6605201/>                              |
| Product: Whole-wheat sourdough       | Charles Chen        | <https://www.pexels.com/photo/sliced-whole-wheat-bread-on-wooden-board-33866861/>                              |
| Product: Walnut and raisin sourdough | RDNE Stock project  | <https://www.pexels.com/photo/close-up-shot-of-slices-of-bread-8963454/>                                       |
| Product: Milk bread                  | Cats Coming         | <https://www.pexels.com/photo/loaf-bread-on-brown-tray-2942327/>                                               |
| Product: Soft pav                    | kaboompics          | <https://www.pexels.com/photo/tasty-soft-buns-in-wicker-basket-4197986/>                                       |
| Product: Butter buns                 | Anete Lusina        | <https://www.pexels.com/photo/photograph-of-freshly-baked-bread-14800847/>                                     |
| Product: Multigrain loaf             | Magda Ehlers        | <https://www.pexels.com/photo/slice-of-bread-1586947/>                                                         |
| Product: Ragi and oat loaf           | Mariana Kurnyk      | <https://www.pexels.com/photo/sliced-bread-on-gray-surface-1775043/>                                           |
| Product: Sunflower and flax loaf     | Alper Özer          | <https://www.pexels.com/photo/a-freshly-baked-bread-lying-on-the-table-with-flour-and-a-rolling-pin-19203808/> |
| Product: Rosemary focaccia           | Daria Ponomareva    | <https://www.pexels.com/photo/fresh-focaccia-with-salt-and-rosemary-12335533/>                                 |
| Product: Tomato and olive focaccia   | İdil Ceren Çelikler | <https://www.pexels.com/photo/close-up-of-homemade-focaccia-bread-with-teapot-34590349/>                       |
| Product: Whole-wheat pita            | Polina Tankilevitch | <https://www.pexels.com/photo/close-up-photo-of-pita-breads-6419753/>                                          |
| Product: Jaggery cookies             | Lisa Fotios         | <https://www.pexels.com/photo/brown-cookies-1758181/>                                                          |
| Product: Oat and raisin cookies      | Martinus (@mcore)   | <https://www.pexels.com/photo/brown-round-cookies-serve-on-white-ceramic-plate-89690/>                         |
| Product: Tea-time box                | Antonio Prado       | <https://www.pexels.com/photo/baked-pastries-in-can-3410631/>                                                  |
| Product: Loaf trio box               | Giovanna Kamimura   | <https://www.pexels.com/photo/wicker-basket-with-bread-25068164/>                                              |

Notes: the walnut-and-raisin, ragi-and-oat, tomato-and-olive and loaf-trio photos are the closest free matches found (a fruit-and-nut loaf, an oat-topped loaf, olive focaccia without tomatoes, two loaves in a basket); the alt text describes what is shown. Cardamom tea toast still uses its SVG illustration (no suitable free photo found).

## Runtime code

| Package                                               | Licence    | Use                                                                                               |
| ----------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------- |
| [three](https://threejs.org) 0.187.0                  | MIT        | 3D viewer (`/dev/models.html`) and, later, the 404 world. The only runtime dependency.            |
| Draco decoder (shipped inside three, copied at build) | Apache-2.0 | Decodes Draco-compressed GLBs. Copied to `public/decoders/draco/` by `scripts/copy-decoders.mjs`. |
| Basis Universal transcoder (inside three, copied)     | Apache-2.0 | Decodes KTX2 textures. Copied to `public/decoders/basis/`.                                        |
| meshoptimizer decoder (inside three, bundled)         | MIT        | Decodes meshopt-compressed GLBs.                                                                  |

## Build and quality tooling (not shipped to visitors)

Vite (MIT), TypeScript (Apache-2.0), ESLint (MIT), typescript-eslint (MIT), Prettier (MIT), `@types/three` and `@types/node` (MIT).

## 3D models

Every model in `public/models` must be listed here and in `public/models/LICENSES.json`. CC-BY models must be credited. Do not ship a model that is not in this table.

| Model                                                                                                                   | Author                                          | Source                                                                                         | Licence                                                                                                                                                                                                      | Used for                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| An Animated Cat (`world/cat.glb`)                                                                                       | Evil_Katz (<https://sketchfab.com/Evil_Katz>)   | <https://sketchfab.com/3d-models/an-animated-cat-aec25699660043a29595f9572149d1e8>             | user-stated: free to use; exact licence and attribution requirement to be confirmed by user before the repo goes public. The Sketchfab export metadata in the file says CC-BY-4.0.                           | Mochi the cat in the 3D 404 world. Modified: textures resized to WebP, animation keys resampled, mesh-compressed.                               |
| Fantasy Butterfly Animation (`world/butterfly.glb`)                                                                     | lunequinox (<https://sketchfab.com/lunequinox>) | <https://sketchfab.com/3d-models/fantasy-butterfly-animation-0f24b085e8654e4db09c2fe681a79e3f> | user-stated: free to use; exact licence and attribution requirement to be confirmed by user before the repo goes public. The Sketchfab export metadata in the file says CC-BY-4.0.                           | Guide butterfly. Modified: textures resized to WebP, animation keys resampled, mesh-compressed.                                                 |
| Victorian Street Lamp (`world/lamp.glb`)                                                                                | Discover (<https://sketchfab.com/Discovered>)   | <https://sketchfab.com/3d-models/victorian-street-lamp-b7cebcfb4b1c4d4a97e22072800704ca>       | user-stated: free to use; exact licence and attribution requirement to be confirmed by user before the repo goes public. The Sketchfab export metadata in the file says CC-BY-4.0.                           | Street lamps. Modified heavily: ground plane removed, decimated from 166k to about 1.5k triangles, textures replaced by flat colours, rescaled. |
| Medieval Village MegaKit, Standard (`world/house-*.glb`, `world/prop-*.glb`)                                            | Quaternius                                      | <https://quaternius.com>                                                                       | user-stated: free to use; exact licence and attribution requirement to be confirmed by user before the repo goes public. The kit's `License_Standard.txt` says CC0 1.0 Universal (Public Domain Dedication). | Houses (assembled from kit pieces) and props. Modified: textures baked to flat colours, merged, simplified, mesh-compressed.                    |
| Stylized Nature MegaKit, Standard (`world/tree-*`, `pine-*`, `bush*`, `rock-*`, `grass`, `flowers`, `mushroom`, `fern`) | Quaternius                                      | <https://quaternius.com>                                                                       | user-stated: free to use; exact licence and attribution requirement to be confirmed by user before the repo goes public. The kit's `License_Standard.txt` says CC0 1.0 Universal (Public Domain Dedication). | Trees, bushes, rocks and plants. Modified: bark and rock textures baked to flat colours, leaf textures downsized to WebP, mesh-compressed.      |

## Artwork

The favicon, the wordmark and icon sprite (`src/partials/icons.html`), the story-section cat and the six illustrations in `public/img/` are hand-written SVG made for this project. The illustrations are placeholders for photos where none was found.

Product names, descriptions and prices are invented placeholder copy. The shop structure (menu as shop, product pages, cart, pincode check, policy pages) follows common patterns of Indian bakery sites; no wording, product names, images, branding or layout were copied.

## Sounds

| Sound                                       | Files                                              | Source                                                                                                                                                         | Licence                                              |
| ------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Ding, purr, rustle, thunk, music-box melody | `src/world/audio/sfx/*.mp3`                        | Made by the project owner during the hackathon sprint (earlier work in this sprint, `design/sfx-preview/` of the first repo), converted to mono MP3 at 40 kbps | User-made, sprint window; owned by the project owner |
| Footsteps                                   | none (synthesised at run time from filtered noise) | `src/world/audio/sound.ts`                                                                                                                                     | Project code                                         |
