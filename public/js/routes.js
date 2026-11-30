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
  { t: 'Menu', u: '/menu', k: 'menu food eat prices shop products bakery मेन्यू मेनू खाना पीना ऑर्डर メニュー のみもの たべもの ごはん' },
  { t: "Country sourdough", hi: "कंट्री सोरडो", u: '/product/country-sourdough/', k: "country sourdough bread loaf कंट्री सोरडो" },
  { t: "Whole-wheat sourdough", hi: "साबुत गेहूँ का सोरडो", u: '/product/whole-wheat-sourdough/', k: "whole wheat sourdough bread loaf साबुत गेहूँ का सोरडो" },
  { t: "Walnut and raisin sourdough", hi: "अखरोट-किशमिश सोरडो", u: '/product/walnut-raisin-sourdough/', k: "walnut raisin sourdough bread loaf अखरोट-किशमिश सोरडो" },
  { t: "Milk bread", hi: "मिल्क ब्रेड", u: '/product/milk-bread/', k: "milk bread bread soft मिल्क ब्रेड" },
  { t: "Soft pav", hi: "नरम पाव", u: '/product/soft-pav/', k: "soft pav bread soft नरम पाव" },
  { t: "Butter buns", hi: "बटर बन", u: '/product/butter-buns/', k: "butter buns bread soft बटर बन" },
  { t: "Multigrain loaf", hi: "मल्टीग्रेन ब्रेड", u: '/product/multigrain-loaf/', k: "multigrain loaf bread healthy grain मल्टीग्रेन ब्रेड" },
  { t: "Ragi and oat loaf", hi: "रागी-ओट्स ब्रेड", u: '/product/ragi-oat-loaf/', k: "ragi oat loaf bread healthy grain रागी-ओट्स ब्रेड" },
  { t: "Sunflower and flax loaf", hi: "सूरजमुखी-अलसी ब्रेड", u: '/product/sunflower-flax-loaf/', k: "sunflower flax loaf bread healthy grain सूरजमुखी-अलसी ब्रेड" },
  { t: "Rosemary focaccia", hi: "रोज़मेरी फ़ोकाशिया", u: '/product/rosemary-focaccia/', k: "rosemary focaccia bread रोज़मेरी फ़ोकाशिया" },
  { t: "Tomato and olive focaccia", hi: "टमाटर-ज़ैतून फ़ोकाशिया", u: '/product/tomato-olive-focaccia/', k: "tomato olive focaccia bread टमाटर-ज़ैतून फ़ोकाशिया" },
  { t: "Whole-wheat pita", hi: "साबुत गेहूँ का पीटा", u: '/product/whole-wheat-pita/', k: "whole wheat pita bread साबुत गेहूँ का पीटा" },
  { t: "Jaggery cookies", hi: "गुड़ की कुकीज़", u: '/product/jaggery-cookies/', k: "jaggery cookies cookie biscuit tea गुड़ की कुकीज़" },
  { t: "Oat and raisin cookies", hi: "ओट्स-किशमिश कुकीज़", u: '/product/oat-raisin-cookies/', k: "oat raisin cookies cookie biscuit tea ओट्स-किशमिश कुकीज़" },
  { t: "Cardamom tea toast", hi: "इलायची टी टोस्ट", u: '/product/cardamom-tea-toast/', k: "cardamom tea toast cookie biscuit tea इलायची टी टोस्ट" },
  { t: "Tea-time box", hi: "टी-टाइम बॉक्स", u: '/product/tea-time-box/', k: "tea time box gift box present hamper टी-टाइम बॉक्स" },
  { t: "Loaf trio box", hi: "तीन ब्रेड का डिब्बा", u: '/product/loaf-trio-box/', k: "loaf trio box gift box present hamper तीन ब्रेड का डिब्बा" },
  { t: 'Sourdough', hi: 'सोरडो', u: '/menu/#sourdough', k: 'sourdough loaf loaves bread breads' },
  { t: 'Cookies and toast', hi: 'कुकीज़ और टोस्ट', u: '/menu/#cookies-toast', k: 'cookies toast biscuits snack' },
  { t: 'Gift boxes', hi: 'गिफ्ट बॉक्स', u: '/menu/#gift-boxes', k: 'gift gifts box boxes present' },
  { t: 'Your cart', hi: 'आपका कार्ट', ja: 'カート', u: '/cart/', k: 'cart basket bag checkout कार्ट カート' },
  { t: 'Order', hi: 'ऑर्डर', ja: '注文', u: '/order/', k: 'order buy request whatsapp ऑर्डर 注文' },
  { t: 'Delivery', hi: 'डिलीवरी', ja: 'おとどけ', u: '/delivery/', k: 'delivery deliver pincode area डिलीवरी おとどけ' },
  { t: 'About Mochi', hi: 'मोची के बारे में', ja: 'モチについて', u: '/about/', k: 'about story mochi team who परिचय' },
  { t: 'Contact', hi: 'संपर्क', ja: 'おといあわせ', u: '/contact/', k: 'contact phone email call message संपर्क おといあわせ' },
  { t: 'Shipping', hi: 'शिपिंग', u: '/shipping/', k: 'shipping ship post courier' },
  { t: 'Refunds', hi: 'रिफंड', u: '/refund/', k: 'refund refunds return returns money back' },
  { t: 'Privacy', hi: 'गोपनीयता', u: '/privacy/', k: 'privacy data policy cookies-policy' },
  { t: 'Terms', hi: 'शर्तें', u: '/terms/', k: 'terms conditions legal' },
  { t: 'Our Cats', u: '/cats', k: 'cats cat kitten kittens adopt adoption meet residents बिल्ली बिल्लियाँ बिल्लियां कैट गोद अपनाना ねこ ネコ 猫 ようし' },
  { t: 'Adopt a cat', u: '/cats#adopt', k: 'adopt adoption apply home rehome गोद अपनाना ようし むかえる' },
  { t: 'Pepper (tuxedo)', u: '/cats#pepper', k: 'pepper tuxedo' },
  { t: 'Sage (grey tabby)', u: '/cats#sage', k: 'sage grey tabby' },
  { t: 'Marmalade (ginger)', u: '/cats#marmalade', k: 'marmalade ginger orange' },
  { t: 'Clover (calico)', u: '/cats#clover', k: 'clover calico' },
  { t: 'Bao (colourpoint)', u: '/cats#bao', k: 'bao colourpoint siamese' },
  { t: 'Earl Grey (blue-grey)', u: '/cats#earl-grey', k: 'earl grey blue grumpy' },
  { t: 'Visit us', u: '/visit', k: 'visit find location address map directions आइए पता मिलने ほうもん あそびにきて ばしょ アクセス' },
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

// Best guess for a lost pathname, e.g. "/menu/sourdoh" -> Sourdough.
export function guess(pathname) {
  const parts = pathname.toLowerCase().split('/').filter(Boolean);
  return search(parts.join(' '), 1, parts[0] || '')[0] || null;
}
