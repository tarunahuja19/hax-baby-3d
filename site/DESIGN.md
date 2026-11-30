# Design

## The 404 story

- **Mochi**, the bakery's delivery cat, is lost holding a loaf parcel. The address pencilled on the parcel is the visitor's broken URL, blurred ("fuzzy"). Blur level = fuzzy-match confidence between the broken path and the real site routes (Menu, Order, Delivery, About).
- Houses in the closed spherical world are those real sections. Nearing the best match sharpens the address; entering the right door shows the forwarding address as a real link.
- If nothing matches, a butterfly appears; following it always leads to the bakery (= Home).
- Plain Home and Order links are always on screen. The game is optional and lazy-loaded behind a button. With JS off, the page still explains everything.
- Audio is muted by default with a visible toggle.
- Works offline via a service worker that must return a real 404 status for unknown navigations (network-first; the offline fallback is `new Response(body, { status: 404 })`).
- A guestbook "lost letters postbox" with persistent storage: later task.
- Hindi and English now, a third language later.

## Assets

- Cat name: Mochi. Model and house assets are downloaded CC0 / CC-BY GLBs placed in `public/models`; never ship unlicensed assets.

## Visual language (implemented)

| Token        | Value     | Role                                                                                             |
| ------------ | --------- | ------------------------------------------------------------------------------------------------ |
| `paper`      | `#fff1cb` | Parcel paper: page background                                                                    |
| `paper-lift` | `#fff8e6` | Cards and inputs sitting on the paper                                                            |
| `apricot`    | `#f8c9ba` | Counter: header and footer bands                                                                 |
| `ink`        | `#592a35` | Strawberry ink: text, primary buttons, focus ring                                                |
| `ink-soft`   | `#7a3b4b` | Secondary text (derived from ink so it passes AA)                                                |
| `wax`        | `#b87579` | Wax stamp: borders and large display text, never body text                                       |
| `blush`      | `#fce1d0` | A tint halfway between apricot and paper-lift: category tiles, hero-side panels, the menu header |

- All tokens live in `src/styles/tokens.css`, together with the measured WCAG contrast ratios of every pairing. `npm run test:contrast` (part of `npm run check`) recomputes them from the file and fails if any pairing drops below AA.
- Wax is only 3.19:1 on paper and 2.40:1 on apricot. It is therefore used for decoration, 2px borders on paper (3:1 is the bar for UI boundaries) and the large "404" numerals, never for body text.
- Mobile first, tested from 360px up. Motion is optional: `prefers-reduced-motion` shortens every transition and animation. Focus is always visible (`:focus-visible`, 3px ink ring). There is a skip link and real landmarks on every page.
- Art: our own SVG wordmark (a loaf with cat ears and a paw print, "Mochi's" in a serif over "BAKERY" in spaced capitals) and one consistent set of line icons (24 px grid, 1.75 stroke, round caps) in `src/partials/icons.html`: one per category plus search, bag, pin, arrow and friends. The only gradient is a faint dotted paper texture on the hero. Product and hero pictures are free photographs (see `CREDITS.md`); illustrations remain where no good photo was found.
- Type: Outfit Bold (self-hosted, OFL) in capitals for headlines, buttons and navigation; Fraunces Medium (self-hosted, OFL) for small serif eyebrows and the wordmark; system UI sans for body; Noto Sans Devanagari for Hindi (no capitals, looser tracking in Hindi). Only two small Latin files load for English.

## The shop (implemented)

Structure follows common patterns of small Indian bakery sites; every word, product and picture here is original.

- **Menu is the shop.** Six categories (Sourdough, Milk bread and buns, Multigrain and seeded, Focaccia and flatbreads, Cookies and toast, Gift boxes) and 17 placeholder products. With JS off, every product still renders, grouped by category, and every card links to a real static page at `/product/<slug>/`.
- **Header.** About, Menu (category dropdown that opens on hover and keyboard focus and is plain links without JS), Delivery, Contact, cart icon with a count, language toggle, plus an optional "Delivering to: pincode" bar.
- **Honesty rules.** No payment and no server. A contact route (phone, WhatsApp, email, address) is only shown when its config value is real; a request is never described as received unless it truly was; policies are labelled placeholders; no invented licence numbers, reviews, awards or founding dates.
- **Images.** Real photographs per product (square, 800 and 400 px WebP) behind the per-product `image` field, with EN/HI alt text; one product still uses an SVG illustration.
- **Shop chrome.** Dark announcement marquee, then a sticky paper-lift header with the shadow appearing on scroll: nav left, centred wordmark, location chip and round icon buttons right. Footer is strawberry ink with paper text and apricot headings. A round back-to-top button appears after one screen.
- **Home composition.** Cream dotted hero with a serif eyebrow, a huge uppercase headline, a short paragraph, ink and outline buttons and an arch-shaped photo with a "Delivered by Mochi" badge; an apricot benefits strip; best sellers (eyebrow, paw divider, big uppercase heading, four white cards that lift on hover with a quick size picker); category tiles (blush, line icon top-left, circular arrow top-right, uppercase name, one-line blurb, photo at the bottom); Mochi's story beside the cat illustration; an ink delivery band.
- **Phones.** Two-column product grids, a drawer menu, 44 px minimum targets, 16 px inputs, no horizontal scroll from 360 px up. The marquee is static and shows one message under `prefers-reduced-motion`.
- **Home order.** Hero (one CTA to the menu, a secondary one to delivery), best sellers, category tiles, delivery strip, Mochi's story, a light "Lost? Mochi can help" line that keeps the deliberate broken link, footer.
- **Weight.** Cart, pincode and WhatsApp logic are small pure modules in `src/lib/`, unit-tested with plain node.

## The 404 world (implemented)

- **A tiny planet** (radius 38, about a minute's run around) in the manner of small-world games: third-person camera behind and above, the horizon curving away, gravity toward the centre. The technique and feel only; the character, models, colours, UI and text are our own.
- **Our look:** flat three-band cel shading with strawberry-ink (`#592a35`) outlines; butter and sage meadow, an apricot-pink cobble path, apricot roofs, wax (`#b87579`) cloud rims and sign borders, warm lamp and window glows, and a teal-to-peach dusk sky with flat brush-like cloud patches and drifting puff clouds.
- **Village:** the bakery (home) near the north pole with chimney smoke and a "Mochi's Bakery" sign; Menu, Order, Delivery and About houses along one winding loop path, each with a signpost (labels from i18n, redrawn on language change) and a glowing doorstep ring; four filler houses with a wagon, crates and fences; street lamps every 9 units; trees, pines, bushes, rocks, grass, flowers, mushrooms and ferns scattered clear of the path; fireflies near trees; a well with a secret star loaf. Layout is deterministic from one seed.
- **The fuzzy address:** handwriting-style system font on a paper slip at the bottom left, blurred from 7 px (unreadable) to 0.4 px; blur = f(match score, proximity to the matching house). Assistive tech gets the real address via `aria-label`.
- **The butterfly:** unlit, additive wings, a pulsing halo and a trail of motes; it guides along the path and always ends at the bakery.
- **Bakery as home:** striped strawberry/butter awning, a hanging loaf-and-ears sign, a loaf weathervane, a queue of bread crates and a faint beacon of light visible from most of the planet.
- **Phones:** a joystick bottom-left (push to the rim to run), drag elsewhere to look, the butterfly button bottom-right, links and the address note in one top stack.
- **Postbox and sound:** a strawberry pillar postbox beside Mochi's start opens the lost-letters guestbook; sound is off until the visible toggle is pressed.
- **Not done (ideas):** a lantern-light pass at night and an in-game credits line.
