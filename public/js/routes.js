// Every real place on the site. The 404 matches lost URLs against these, and pages use the anchors.
export const SECTIONS = [
  { path: '/', label: 'Home', stamp: '/assets/mail/stamp-home.svg', blurb: 'the café front' },
  { path: '/menu', label: 'Menu', stamp: '/assets/mail/stamp-menu.svg', blurb: 'drinks & bakes' },
  { path: '/cats', label: 'Our Cats', stamp: '/assets/mail/stamp-cats.svg', blurb: 'meet & adopt' },
  { path: '/visit', label: 'Visit', stamp: '/assets/mail/stamp-visit.svg', blurb: 'hours & booking' },
];

// Searchable destinations (title, url, words people type).
export const PLACES = [
  { t: 'Home', u: '/', k: 'home index cafe front start welcome kettle kitten होम घर शुरू ホーム' },
  { t: 'Menu', u: '/menu', k: 'menu food drinks eat order prices मेन्यू मेनू खाना पीना ऑर्डर メニュー のみもの たべもの ごはん' },
  { t: 'Matcha Latte', u: '/menu#matcha-latte', k: 'matcha macha latte green tea' },
  { t: 'Masala Chai', u: '/menu#chai', k: 'chai tea masala kulhad spice' },
  { t: 'Flat White', u: '/menu#coffee', k: 'coffee flat white espresso latte cappuccino americano' },
  { t: 'Hot Chocolate', u: '/menu#hot-chocolate', k: 'hot chocolate cocoa marshmallow' },
  { t: 'Bakery counter', u: '/menu#bakery', k: 'bakery bake bakes pastry pastries bread' },
  { t: 'Butter Croissant', u: '/menu#croissant', k: 'croissant butter pastry viennoiserie' },
  { t: 'Cinnamon Swirl', u: '/menu#cinnamon-swirl', k: 'cinnamon bun roll swirl' },
  { t: 'Melon Pan', u: '/menu#melon-pan', k: 'melon pan bun japanese' },
  { t: 'Cat-Ear Cookies', u: '/menu#cookies', k: 'cookie cookies choc chip' },
  { t: 'Strawberry Shortcake', u: '/menu#cake', k: 'cake shortcake strawberry slice dessert' },
  { t: 'Carrot Cake', u: '/menu#carrot-cake', k: 'carrot cake walnut' },
  { t: 'Sourdough Loaf', u: '/menu#sourdough', k: 'sourdough loaf bread' },
  { t: 'Our Cats', u: '/cats', k: 'cats cat kitten kittens adopt adoption meet residents बिल्ली बिल्लियाँ बिल्लियां कैट गोद अपनाना ねこ ネコ 猫 ようし' },
  { t: 'Adopt a cat', u: '/cats#adopt', k: 'adopt adoption apply home rehome गोद अपनाना ようし むかえる' },
  { t: 'Pepper (tuxedo)', u: '/cats#pepper', k: 'pepper tuxedo' },
  { t: 'Sage (grey tabby)', u: '/cats#sage', k: 'sage grey tabby' },
  { t: 'Marmalade (ginger)', u: '/cats#marmalade', k: 'marmalade ginger orange' },
  { t: 'Clover (calico)', u: '/cats#clover', k: 'clover calico' },
  { t: 'Bao (colourpoint)', u: '/cats#bao', k: 'bao colourpoint siamese' },
  { t: 'Earl Grey (blue-grey)', u: '/cats#earl-grey', k: 'earl grey blue grumpy' },
  { t: 'Visit us', u: '/visit', k: 'visit find location address map directions contact आइए पता मिलने संपर्क ほうもん あそびにきて ばしょ アクセス' },
  { t: 'Opening hours', u: '/visit#hours', k: 'hours open opening times closed when समय खुलने घंटे えいぎょう じかん' },
  { t: 'Book a table', u: '/visit#book', k: 'book booking reserve reservation table बुक बुकिंग टेबल よやく' },
];

const norm = s => s.toLowerCase().normalize('NFKD').replace(/([a-z])\p{M}+/gu, '$1').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

export function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

// Score how well a query (a lost path or typed words) fits a place. Lower is better.
function score(words, place) {
  const keys = norm(place.k + ' ' + place.t).split(' ');
  let total = 0, hits = 0, misses = 0;
  for (const w of words) {
    if (w.length < 2) continue;
    let best = Infinity;
    for (const k of keys) {
      if (k === w) { best = 0; break; }
      if (k.startsWith(w) || (w.length > 3 && w.startsWith(k) && k.length > 3)) best = Math.min(best, .3);
      else best = Math.min(best, lev(w, k) / Math.max(w.length, k.length));
    }
    if (best <= .34) { hits++; total += best; } else misses++;
  }
  return hits ? total / hits - hits * .25 + misses * .05 - (place.u.includes('#') ? .01 : 0) : Infinity;
}

export function search(query, limit = 4, section = '') {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const near = p => section && p.u !== '/' && lev(section, p.u.slice(1).split('#')[0]) <= 1 ? .1 : 0;
  return PLACES.map(p => ({ p, s: score(words, p) - near(p) }))
    .filter(x => x.s < .5).sort((a, b) => a.s - b.s).slice(0, limit).map(x => x.p);
}

// Best guess for a lost pathname, e.g. "/menu/macha" -> Matcha Latte.
export function guess(pathname) {
  const parts = pathname.toLowerCase().split('/').filter(Boolean);
  return search(parts.join(' '), 1, parts[0] || '')[0] || null;
}
