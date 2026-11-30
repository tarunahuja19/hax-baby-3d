/**
 * The shop's catalogue: single source of truth for the menu, home-page cards, category tiles,
 * product pages (generated at build time into /product/<slug>/), the cart and the order message.
 *
 * ALL names, descriptions, prices and tags are placeholders written for this project.
 * TODO(owner): replace with the real range, prices and ingredient/allergen facts before launch.
 * TODO(review-hi): the Hindi strings were written by an AI model and need a native reader.
 */

/** Text in every supported language. English is required and is the fallback for new languages. */
export interface Localized {
  readonly en: string;
  readonly hi: string;
  readonly [languageCode: string]: string;
}

export const CATEGORY_IDS = [
  'sourdough',
  'milk-bread',
  'multigrain',
  'focaccia',
  'cookies-toast',
  'gift-boxes',
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

/** Category names live in the i18n messages under `cat.<id>.name` and `cat.<id>.desc`. */
export const TAGS = ['eggless', 'vegetarian', 'vegan', 'nuts'] as const;
export type Tag = (typeof TAGS)[number];

export interface Size {
  readonly id: string;
  readonly label: Localized;
  readonly priceInr: number;
}

export interface Product {
  readonly slug: string;
  readonly category: CategoryId;
  readonly name: Localized;
  readonly desc: Localized;
  /** Price of the default (first) size, in whole rupees. */
  readonly priceInr: number;
  /** At least one; the first is the default. A single size hides the picker. */
  readonly sizes: readonly [Size, ...Size[]];
  /** TODO(owner): verify every tag against the real recipe. */
  readonly tags: readonly Tag[];
  /**
   * Image path under /public. A photo is `/img/photos/<slug>-800.webp` (its 400 px twin is
   * `-400.webp`, see `smallImage`); an illustration is a small SVG. Swap one for the other by
   * changing this field (and `imageAlt`).
   */
  readonly image: string;
  /** Alt text for a photo. Leave out for an illustration, which is then decorative. */
  readonly imageAlt?: Localized;
  readonly bestSeller?: true;
}

const g = (grams: number): Localized => ({ en: `${grams} g`, hi: `${grams} ग्राम` });
const pack = (n: number): Localized => ({ en: `Pack of ${n}`, hi: `${n} का पैकेट` });

export const PRODUCTS: readonly Product[] = [
  {
    slug: 'country-sourdough',
    category: 'sourdough',
    name: { en: 'Country sourdough', hi: 'कंट्री सोरडो' },
    desc: {
      en: 'Fermented slowly for 24 hours, with a crackling crust and a soft, tangy crumb.',
      hi: '24 घंटे धीरे-धीरे खमीर उठाई गई, कुरकुरी परत और अंदर से मुलायम, हल्की खट्टी ब्रेड।',
    },
    priceInr: 220,
    sizes: [
      { id: '400g', label: g(400), priceInr: 220 },
      { id: '800g', label: g(800), priceInr: 410 },
    ],
    tags: ['eggless', 'vegan', 'vegetarian'],
    image: '/img/photos/country-sourdough-800.webp',
    imageAlt: {
      en: 'A round country sourdough loaf with a dark, crackling crust.',
      hi: 'गहरी, कुरकुरी परत वाली गोल कंट्री सोरडो ब्रेड।',
    },
    bestSeller: true,
  },
  {
    slug: 'whole-wheat-sourdough',
    category: 'sourdough',
    name: { en: 'Whole-wheat sourdough', hi: 'साबुत गेहूँ का सोरडो' },
    desc: {
      en: 'Stone-ground whole wheat with a nutty depth. Good with butter, better with soup.',
      hi: 'चक्की के पिसे साबुत गेहूँ का सोरडो, हल्के मेवे जैसे स्वाद वाला। मक्खन के साथ अच्छा, सूप के साथ और भी अच्छा।',
    },
    priceInr: 240,
    sizes: [
      { id: '400g', label: g(400), priceInr: 240 },
      { id: '800g', label: g(800), priceInr: 450 },
    ],
    tags: ['eggless', 'vegan', 'vegetarian'],
    image: '/img/photos/whole-wheat-sourdough-800.webp',
    imageAlt: {
      en: 'A sliced whole-wheat loaf on a round wooden board.',
      hi: 'गोल लकड़ी के तख़्ते पर कटी हुई साबुत गेहूँ की ब्रेड।',
    },
  },
  {
    slug: 'walnut-raisin-sourdough',
    category: 'sourdough',
    name: { en: 'Walnut and raisin sourdough', hi: 'अखरोट-किशमिश सोरडो' },
    desc: {
      en: 'A chewy tea-time loaf with toasted walnuts and plump raisins.',
      hi: 'भुने अखरोट और मोटी किशमिश वाली चबाने लायक ब्रेड, चाय के समय के लिए।',
    },
    priceInr: 290,
    sizes: [{ id: '400g', label: g(400), priceInr: 290 }],
    tags: ['eggless', 'vegan', 'vegetarian', 'nuts'],
    image: '/img/photos/walnut-raisin-sourdough-800.webp',
    imageAlt: {
      en: 'Slices of a dark fruit and nut loaf lined up on a floured cloth.',
      hi: 'आटे लगे कपड़े पर क़तार में रखे मेवे और सूखे फल वाली गहरी ब्रेड के टुकड़े।',
    },
  },
  {
    slug: 'milk-bread',
    category: 'milk-bread',
    name: { en: 'Milk bread', hi: 'मिल्क ब्रेड' },
    desc: {
      en: 'Soft, pillowy and lightly sweet. Made for toast and for jam.',
      hi: 'मुलायम, रुई जैसी और हल्की मीठी। टोस्ट और जैम के लिए एकदम सही।',
    },
    priceInr: 120,
    sizes: [
      { id: '350g', label: g(350), priceInr: 120 },
      { id: '700g', label: g(700), priceInr: 225 },
    ],
    tags: ['eggless', 'vegetarian'],
    image: '/img/photos/milk-bread-800.webp',
    imageAlt: {
      en: 'Thick slices of soft white milk bread in a wooden tray.',
      hi: 'लकड़ी की ट्रे में रखे नरम सफ़ेद मिल्क ब्रेड के मोटे टुकड़े।',
    },
    bestSeller: true,
  },
  {
    slug: 'soft-pav',
    category: 'milk-bread',
    name: { en: 'Soft pav', hi: 'नरम पाव' },
    desc: {
      en: 'Buttery pav, ready for bhaji, vada or a late-night snack.',
      hi: 'मक्खन वाला पाव, भाजी, वड़ा या देर रात की भूख के लिए तैयार।',
    },
    priceInr: 90,
    sizes: [
      { id: 'pack-6', label: pack(6), priceInr: 90 },
      { id: 'pack-12', label: pack(12), priceInr: 170 },
    ],
    tags: ['eggless', 'vegetarian'],
    image: '/img/photos/soft-pav-800.webp',
    imageAlt: {
      en: 'Soft round pav buns with a cross cut, in a basket lined with linen.',
      hi: 'लिनन बिछी टोकरी में बीच से कटे नरम गोल पाव।',
    },
    bestSeller: true,
  },
  {
    slug: 'butter-buns',
    category: 'milk-bread',
    name: { en: 'Butter buns', hi: 'बटर बन' },
    desc: {
      en: 'Four small buns glazed with butter. Warm them for two minutes and they taste fresh again.',
      hi: 'मक्खन की परत वाले चार छोटे बन। दो मिनट गरम करें, फिर से ताज़े लगेंगे।',
    },
    priceInr: 110,
    sizes: [{ id: 'pack-4', label: pack(4), priceInr: 110 }],
    tags: ['eggless', 'vegetarian'],
    image: '/img/photos/butter-buns-800.webp',
    imageAlt: {
      en: 'Golden butter buns on a wooden serving board.',
      hi: 'लकड़ी के तख़्ते पर रखे सुनहरे बटर बन।',
    },
  },
  {
    slug: 'multigrain-loaf',
    category: 'multigrain',
    name: { en: 'Multigrain loaf', hi: 'मल्टीग्रेन ब्रेड' },
    desc: {
      en: 'Wheat, oats, flax and sunflower seeds in a hearty loaf for every day.',
      hi: 'गेहूँ, ओट्स, अलसी और सूरजमुखी के बीजों से बनी, रोज़ खाने लायक पौष्टिक ब्रेड।',
    },
    priceInr: 180,
    sizes: [
      { id: '400g', label: g(400), priceInr: 180 },
      { id: '800g', label: g(800), priceInr: 340 },
    ],
    tags: ['eggless', 'vegan', 'vegetarian'],
    image: '/img/photos/multigrain-loaf-800.webp',
    imageAlt: {
      en: 'A seeded multigrain loaf, cut open to show the crumb.',
      hi: 'बीजों वाली मल्टीग्रेन ब्रेड, कटी हुई, अंदर का नरम हिस्सा दिखता हुआ।',
    },
    bestSeller: true,
  },
  {
    slug: 'ragi-oat-loaf',
    category: 'multigrain',
    name: { en: 'Ragi and oat loaf', hi: 'रागी-ओट्स ब्रेड' },
    desc: {
      en: 'Finger millet and rolled oats make this dark loaf dense, earthy and filling.',
      hi: 'रागी और ओट्स से बनी गहरे रंग की घनी, मिट्टी जैसी सोंधी और पेट भरने वाली ब्रेड।',
    },
    priceInr: 200,
    sizes: [{ id: '400g', label: g(400), priceInr: 200 }],
    tags: ['eggless', 'vegan', 'vegetarian'],
    image: '/img/photos/ragi-oat-loaf-800.webp',
    imageAlt: {
      en: 'A sliced loaf scattered with oat flakes on a pale surface.',
      hi: 'हल्की सतह पर ओट्स के फ्लेक्स से सजी कटी हुई ब्रेड।',
    },
  },
  {
    slug: 'sunflower-flax-loaf',
    category: 'multigrain',
    name: { en: 'Sunflower and flax loaf', hi: 'सूरजमुखी-अलसी ब्रेड' },
    desc: {
      en: 'Crunchy with toasted seeds on the crust and all the way through.',
      hi: 'भुने बीजों से ऊपर से नीचे तक कुरकुरी ब्रेड।',
    },
    priceInr: 210,
    sizes: [{ id: '400g', label: g(400), priceInr: 210 }],
    tags: ['eggless', 'vegan', 'vegetarian'],
    image: '/img/photos/sunflower-flax-loaf-800.webp',
    imageAlt: {
      en: 'A dark, seeded round loaf dusted with flour.',
      hi: 'आटे की परत वाली बीजों से भरी गहरी गोल ब्रेड।',
    },
  },
  {
    slug: 'rosemary-focaccia',
    category: 'focaccia',
    name: { en: 'Rosemary focaccia', hi: 'रोज़मेरी फ़ोकाशिया' },
    desc: {
      en: 'Olive oil, rosemary and sea salt, baked in a deep tray. Best eaten warm.',
      hi: 'जैतून के तेल, रोज़मेरी और समुद्री नमक के साथ गहरी ट्रे में सेंकी हुई। गरमागरम सबसे अच्छी लगती है।',
    },
    priceInr: 260,
    sizes: [
      { id: 'half', label: { en: 'Half tray', hi: 'आधी ट्रे' }, priceInr: 260 },
      { id: 'full', label: { en: 'Full tray', hi: 'पूरी ट्रे' }, priceInr: 480 },
    ],
    tags: ['eggless', 'vegan', 'vegetarian'],
    image: '/img/photos/rosemary-focaccia-800.webp',
    imageAlt: {
      en: 'Golden focaccia scattered with rosemary and flaky salt.',
      hi: 'रोज़मेरी और मोटे नमक से सजी सुनहरी फ़ोकाशिया।',
    },
    bestSeller: true,
  },
  {
    slug: 'tomato-olive-focaccia',
    category: 'focaccia',
    name: { en: 'Tomato and olive focaccia', hi: 'टमाटर-ज़ैतून फ़ोकाशिया' },
    desc: {
      en: 'Roasted cherry tomatoes and black olives pressed into a soft, oily dough.',
      hi: 'भुने चेरी टमाटर और काले ज़ैतून, नरम और तेल से तर आटे में दबाए हुए।',
    },
    priceInr: 280,
    sizes: [
      { id: 'half', label: { en: 'Half tray', hi: 'आधी ट्रे' }, priceInr: 280 },
      { id: 'full', label: { en: 'Full tray', hi: 'पूरी ट्रे' }, priceInr: 520 },
    ],
    tags: ['eggless', 'vegan', 'vegetarian'],
    image: '/img/photos/tomato-olive-focaccia-800.webp',
    imageAlt: {
      en: 'Focaccia with black olives and herbs, cut into pieces.',
      hi: 'काले ज़ैतून और जड़ी-बूटियों वाली फ़ोकाशिया, टुकड़ों में कटी हुई।',
    },
  },
  {
    slug: 'whole-wheat-pita',
    category: 'focaccia',
    name: { en: 'Whole-wheat pita', hi: 'साबुत गेहूँ का पीटा' },
    desc: {
      en: 'Puffy pockets that split open for falafel, hummus or leftover sabzi.',
      hi: 'फूली हुई जेब वाली रोटियाँ, जिनमें फ़लाफ़ल, हमस या बची हुई सब्ज़ी भर सकते हैं।',
    },
    priceInr: 120,
    sizes: [{ id: 'pack-6', label: pack(6), priceInr: 120 }],
    tags: ['eggless', 'vegan', 'vegetarian'],
    image: '/img/photos/whole-wheat-pita-800.webp',
    imageAlt: {
      en: 'A stack of soft pita breads with toasted spots.',
      hi: 'हल्के सिंके दाग़ों वाले नरम पीटा की एक के ऊपर एक रखी परत।',
    },
  },
  {
    slug: 'jaggery-cookies',
    category: 'cookies-toast',
    name: { en: 'Jaggery cookies', hi: 'गुड़ की कुकीज़' },
    desc: {
      en: 'Crumbly cookies sweetened with jaggery and a pinch of cardamom.',
      hi: 'गुड़ और चुटकी भर इलायची से मीठी, भुरभुरी कुकीज़।',
    },
    priceInr: 160,
    sizes: [{ id: '200g', label: g(200), priceInr: 160 }],
    tags: ['eggless', 'vegetarian'],
    image: '/img/photos/jaggery-cookies-800.webp',
    imageAlt: {
      en: 'Round brown cookies on a patterned plate beside a teacup.',
      hi: 'चाय के कप के पास नक़्क़ाशीदार प्लेट में रखी गोल भूरी कुकीज़।',
    },
    bestSeller: true,
  },
  {
    slug: 'oat-raisin-cookies',
    category: 'cookies-toast',
    name: { en: 'Oat and raisin cookies', hi: 'ओट्स-किशमिश कुकीज़' },
    desc: {
      en: 'Chewy in the middle, crisp at the edge, and not too sweet.',
      hi: 'बीच से चबाने लायक, किनारों से कुरकुरी, और ज़्यादा मीठी नहीं।',
    },
    priceInr: 150,
    sizes: [{ id: '200g', label: g(200), priceInr: 150 }],
    tags: ['eggless', 'vegetarian'],
    image: '/img/photos/oat-raisin-cookies-800.webp',
    imageAlt: {
      en: 'A pile of chunky oat cookies studded with raisins.',
      hi: 'किशमिश जड़ी मोटी ओट्स कुकीज़ का ढेर।',
    },
  },
  {
    slug: 'cardamom-tea-toast',
    category: 'cookies-toast',
    name: { en: 'Cardamom tea toast', hi: 'इलायची टी टोस्ट' },
    desc: {
      en: 'Twice-baked slices that stay crisp in a cup of chai.',
      hi: 'दो बार सेंके हुए स्लाइस, जो चाय में डुबोने पर भी कुरकुरे रहते हैं।',
    },
    priceInr: 130,
    sizes: [{ id: '250g', label: g(250), priceInr: 130 }],
    tags: ['eggless', 'vegetarian'],
    image: '/img/cookies.svg',
  },
  {
    slug: 'tea-time-box',
    category: 'gift-boxes',
    name: { en: 'Tea-time box', hi: 'टी-टाइम बॉक्स' },
    desc: {
      en: 'Jaggery cookies, cardamom toast and a small fig loaf, packed for sharing.',
      hi: 'गुड़ की कुकीज़, इलायची टोस्ट और एक छोटी अंजीर ब्रेड, बाँटकर खाने के लिए पैक।',
    },
    priceInr: 450,
    sizes: [
      { id: 'small', label: { en: 'Small box', hi: 'छोटा डिब्बा' }, priceInr: 450 },
      { id: 'large', label: { en: 'Large box', hi: 'बड़ा डिब्बा' }, priceInr: 800 },
    ],
    tags: ['eggless', 'vegetarian', 'nuts'],
    image: '/img/photos/tea-time-box-800.webp',
    imageAlt: {
      en: 'A round tin of assorted butter biscuits in paper cups.',
      hi: 'काग़ज़ के कपों में रखे तरह-तरह के बटर बिस्कुट का गोल डिब्बा।',
    },
  },
  {
    slug: 'loaf-trio-box',
    category: 'gift-boxes',
    name: { en: 'Loaf trio box', hi: 'तीन ब्रेड का डिब्बा' },
    desc: {
      en: 'A country sourdough, a milk bread and a multigrain loaf, wrapped in paper and string.',
      hi: 'एक कंट्री सोरडो, एक मिल्क ब्रेड और एक मल्टीग्रेन ब्रेड, काग़ज़ और धागे में लिपटी हुई।',
    },
    priceInr: 480,
    sizes: [{ id: 'box', label: { en: 'One box', hi: 'एक डिब्बा' }, priceInr: 480 }],
    tags: ['eggless', 'vegetarian'],
    image: '/img/photos/loaf-trio-box-800.webp',
    imageAlt: {
      en: 'Two crusty loaves resting in a woven basket.',
      hi: 'बुनी हुई टोकरी में रखी दो कुरकुरी ब्रेड।',
    },
  },
];

/** The 400 px twin of a photo (cards, tiles, cart), or the image itself for an illustration. */
export function smallImage(product: Product): string {
  return product.image.replace(/-800\.webp$/, '-400.webp');
}

export const PRODUCTS_BY_SLUG: ReadonlyMap<string, Product> = new Map(
  PRODUCTS.map((product) => [product.slug, product]),
);

/** Text in `language`, falling back to English for languages without a translation yet. */
export function localized(text: Localized, language: string): string {
  return text[language] ?? text.en;
}

export function findSize(product: Product, sizeId: string): Size | undefined {
  return product.sizes.find((size) => size.id === sizeId);
}

/** Price lookup for the cart. */
export function priceOf(slug: string, sizeId: string): number | undefined {
  const product = PRODUCTS_BY_SLUG.get(slug);
  return product ? findSize(product, sizeId)?.priceInr : undefined;
}

/** Lowest size price, and whether sizes differ (so the UI shows "from"). */
export function fromPrice(product: Product): { price: number; isFrom: boolean } {
  const prices = product.sizes.map((size) => size.priceInr);
  const price = Math.min(...prices);
  return { price, isFrom: prices.some((p) => p !== price) };
}

export function productsIn(category: CategoryId): Product[] {
  return PRODUCTS.filter((product) => product.category === category);
}

/** "You might also like": same category first, then best sellers, never the product itself. */
export function relatedProducts(product: Product, count = 4): Product[] {
  const others = PRODUCTS.filter((p) => p.slug !== product.slug);
  const ranked = [
    ...others.filter((p) => p.category === product.category),
    ...others.filter((p) => p.category !== product.category && p.bestSeller),
    ...others.filter((p) => p.category !== product.category && !p.bestSeller),
  ];
  return ranked.slice(0, count);
}
