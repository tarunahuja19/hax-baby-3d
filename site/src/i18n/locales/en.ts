import type { Locale } from '../types.ts';

/**
 * English: the source of truth for message keys. To add a language, copy this file to
 * `<code>.ts`, translate the values, and export `locale`. Nothing else needs to change;
 * src/i18n/index.ts discovers every file in this folder. (Product names and descriptions live
 * in src/data/products.ts and fall back to English until a language is added there too.)
 *
 * Tokens available in every message (see src/i18n/format.ts, values come from src/config.ts):
 * {state} {freeThreshold} {deliveryFee} {minOrder} {deliveryHours} {storeHours}.
 * Other tokens are documented next to the message that uses them.
 */
export const messages = {
  // ---- shared chrome ----
  'brand.name': "Mochi's Bakery",
  'a11y.skip': 'Skip to content',
  'a11y.mainNav': 'Main',
  'a11y.categories': 'Menu categories',
  'lang.label': 'Language',
  'nav.home': 'Home',
  'nav.about': 'About',
  'nav.menu': 'Menu',
  'nav.order': 'Order a loaf',
  'nav.delivery': 'Delivery',
  'nav.contact': 'Contact',
  'nav.cart': 'Cart',
  // Tokens: {count}
  'nav.cartCount': 'Cart, {count} items',
  'nav.allProducts': 'All products',

  // ---- pincode check ----
  'pin.label': 'Pincode',
  'pin.hint': '6 digits',
  'pin.check': 'Check',
  'pin.invalid': 'That does not look like a pincode. Please enter 6 digits.',
  // Tokens: {pincode}
  'pin.ok': 'Good news: we deliver to {pincode}.',
  'pin.no': 'Sorry, we do not deliver to {pincode} yet. We only deliver within {state}.',

  // ---- footer ----
  'footer.blurb':
    'A small neighbourhood bakery. One oven, two bakers and one cat who insists on doing the deliveries.',
  'footer.explore': 'Explore',
  'footer.hours': 'Opening hours',
  'footer.hours.v': 'Tuesday to Sunday, {storeHours}. Closed on Mondays.',
  'footer.contact': 'Contact',
  'footer.policies': 'Policies',
  'footer.privacy': 'No trackers, no cookies, no sound that plays by itself.',
  'footer.placeholder': 'Placeholder content: names, prices and contact details are examples.',
  'policy.shipping': 'Shipping',
  'policy.privacy': 'Privacy',
  'policy.terms': 'Terms',
  'policy.refund': 'Refunds',

  // ---- shop ----
  'shop.from': 'from',
  'shop.size': 'Size',
  'shop.qty': 'Quantity',
  'shop.add': 'Add to cart',
  'shop.added': 'Added to your cart.',
  'shop.viewCart': 'View cart',
  'shop.details': 'View details',
  'tag.eggless': 'Eggless',
  'tag.vegetarian': 'Vegetarian',
  'tag.vegan': 'Vegan',
  'tag.nuts': 'Contains nuts',
  'cat.sourdough.name': 'Sourdough',
  'cat.sourdough.desc': 'Slow-fermented loaves with a crackling crust.',
  'cat.milk-bread.name': 'Milk bread and buns',
  'cat.milk-bread.desc': 'Soft, pillowy bread, pav and buns.',
  'cat.multigrain.name': 'Multigrain and seeded',
  'cat.multigrain.desc': 'Hearty everyday loaves full of grains and seeds.',
  'cat.focaccia.name': 'Focaccia and flatbreads',
  'cat.focaccia.desc': 'Olive-oil trays and pockets for filling.',
  'cat.cookies-toast.name': 'Cookies and toast',
  'cat.cookies-toast.desc': 'Crisp things to dunk in chai.',
  'cat.gift-boxes.name': 'Gift boxes',
  'cat.gift-boxes.desc': 'Wrapped in paper and string, ready to give.',

  // ---- shop polish: announcement bar, header, home, menu search, product page ----
  'announce.label': 'Shop announcements',
  'announce.1': 'Free delivery on orders of {freeThreshold} or more',
  'announce.2': 'One fresh delivery run every morning, {deliveryHours}',
  'announce.3': 'Small batches, baked by two bakers and one cat',
  'announce.4': 'Minimum order {minOrder}',
  'announce.pause': 'Pause announcements',
  'announce.play': 'Play announcements',
  'brand.homeLabel': "Mochi's Bakery, home",
  'nav.menuOpen': 'Open menu',
  'nav.menuClose': 'Close menu',
  'nav.search': 'Search the menu',
  'nav.top': 'Back to top',
  // Tokens: {pincode}
  'pin.chip.to': 'Delivering to {pincode}',
  'pin.chip.no': 'No delivery to {pincode}',
  'pin.chip.check': 'Check delivery',
  'pin.chip.change': 'Change',
  'pin.chip.enter': 'Enter pincode',
  'home.hero.alt': 'Assorted bread rolls, some seeded, on a wooden board.',
  'home.hero.badge': 'Delivered by Mochi',
  'home.benefit.1.h': 'Baked in small batches',
  'home.benefit.1.p': 'One oven, two bakers, no rush.',
  'home.benefit.2.h': 'Delivered by Mochi',
  'home.benefit.2.p': 'One run each morning, {deliveryHours}.',
  'home.benefit.3.h': 'Free delivery',
  'home.benefit.3.p': 'On orders of {freeThreshold} or more.',
  'home.best.eyebrow': 'Fresh from the oven',
  'home.cats.eyebrow': 'Something for every table',
  'home.story.eyebrow': 'Meet the shopkeeper',
  'menu.eyebrow': 'Our menu',
  'menu.search.label': 'Search the menu',
  'menu.search.placeholder': 'Try "sourdough" or "cookies"',
  'menu.search.clear': 'Clear search',
  // Tokens: {shown}, {total}
  'menu.search.count': 'Showing {shown} of {total} products',
  // Tokens: {query}
  'menu.search.none': 'Nothing on the menu matches "{query}". Try another word.',
  'product.crumb': 'Breadcrumb',
  'product.promise.1': 'Delivered the next morning, {deliveryHours}',
  'product.promise.2': 'Free delivery on orders of {freeThreshold} or more',
  'product.promise.3': 'Baked in small batches',

  // ---- home ----
  'meta.home.title': "Mochi's Bakery: fresh loaves, baked small",
  'meta.home.desc':
    'A small neighbourhood bakery: sourdough, milk bread, multigrain, focaccia, cookies and gift boxes, delivered by a cat.',
  'home.eyebrow': 'Baked small, every morning',
  'home.h1': 'Fresh loaves, baked slowly, delivered by a cat.',
  'home.lede':
    'We bake sourdough, milk bread, multigrain, focaccia and more in small batches. Pick your loaves, send an order request, and Mochi brings them round the next morning.',
  'home.cta.menu': 'See the menu',
  'home.cta.delivery': 'How delivery works',
  'home.art.alt': 'A loaf of bread with cat ears and a wax stamp.',
  'home.best.h': 'Best sellers',
  'home.best.more': 'See everything on the menu',
  'home.cats.h': 'Shop by kind',
  'home.delivery.h': 'We deliver within {state}',
  'home.delivery.p':
    'One run each morning, between {deliveryHours}. Delivery is {deliveryFee}, and free on orders of {freeThreshold} or more.',
  'home.delivery.link': 'Delivery details',
  'home.story.h': 'Meet Mochi',
  'home.story.p1':
    'Mochi runs the counter, supervises the proving and is solely responsible for deliveries. She has opinions about sourdough and none about parcels.',
  'home.story.p2':
    'The bakers do the baking. Mochi does the sitting in the warmest spot in the shop, which is, she says, also work.',
  'home.story.link': 'More about us',
  'home.lost.h': 'Lost? Mochi can help.',
  'home.lost.p':
    'She gets lost a lot, so she is good at finding things. Wrong address? Follow her.',
  'home.lost.link': 'Visit a page that is not there',

  // ---- menu ----
  'meta.menu.title': "Menu: Mochi's Bakery",
  'meta.menu.desc':
    'Sourdough, milk bread, multigrain, focaccia, cookies, toast and gift boxes, with prices in rupees.',
  'menu.h1': 'Menu',
  'menu.lede': 'Baked fresh each morning. Prices are in rupees (₹).',
  'menu.allergens':
    'Allergens: every loaf contains gluten, and some contain nuts, milk or sesame. Please ask before you order.',

  // ---- product page ----
  'product.back': 'Back to the menu',
  'product.related': 'You might also like',
  'product.noscript':
    'Adding to the cart needs JavaScript. You can still order by getting in touch: see the Contact page.',
  'product.note':
    'Ingredients and allergens: please ask us before you order. The facts on this page are placeholders.',

  // ---- cart ----
  'meta.cart.title': "Your cart: Mochi's Bakery",
  'meta.cart.desc': 'The loaves you have picked, with delivery cost and a pincode check.',
  'cart.h1': 'Your cart',
  'cart.noscript':
    'The cart needs JavaScript. Without it, please get in touch to order: see the Contact page.',
  'cart.empty': 'Your cart is empty.',
  'cart.emptyCta': 'Pick something from the menu',
  // Tokens: {name}
  'cart.remove': 'Remove {name} from the cart',
  'cart.decrease': 'One fewer {name}',
  'cart.increase': 'One more {name}',
  'cart.removeShort': 'Remove',
  'cart.qtyOf': 'Quantity of {name}',
  'cart.subtotal': 'Subtotal',
  'cart.delivery': 'Delivery',
  'cart.free': 'Free',
  'cart.total': 'Total',
  // Tokens: {amount}
  'cart.freeHint': 'Add {amount} more to get free delivery.',
  'cart.freeYes': 'Your order gets free delivery.',
  // Tokens: {amount}
  'cart.minWarn': 'The minimum order is {minOrder}. Add {amount} more to continue.',
  'cart.note.label': 'Note for the bakers (optional)',
  'cart.note.hint': 'For example: no bell please, or ring twice.',
  'cart.pin.h': 'Do we deliver to you?',
  'cart.checkout': 'Continue to order request',

  // ---- order (checkout) ----
  'meta.order.title': "Order request: Mochi's Bakery",
  'meta.order.desc': 'Send us your order request. No payment online.',
  'order.h1': 'Order request',
  'order.lede':
    'This is an order request, not a payment and not a confirmed order. Check the details, then send it to us.',
  'order.region': 'We deliver only within {state}.',
  'order.noscript':
    'This page needs JavaScript. Without it, please get in touch to order: see the Contact page.',
  'order.empty': 'Your cart is empty, so there is nothing to order yet.',
  'order.summary.h': 'Your order',
  'order.summary.edit': 'Change items in the cart',
  'order.details.h': 'Delivery details',
  'order.name.label': 'Your name',
  'order.phone.label': 'Mobile number',
  'order.phone.hint': '10 digits, starting with 6, 7, 8 or 9',
  'order.address.label': 'Delivery address',
  'order.address.hint': 'House or flat, street, landmark',
  'order.pincode.label': 'Pincode',
  'order.pincode.hint': '6 digits',
  'order.slot.label': 'Preferred delivery slot',
  'order.slot.choose': 'Choose a slot',
  'order.note.label': 'Note for the bakers (optional)',
  'order.submit': 'Check my order request',
  'order.whatsapp': 'Send order on WhatsApp',
  'order.error.summary': 'Please fix the highlighted fields.',
  'order.error.name': 'Please tell us your name.',
  'order.error.phone': 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.',
  'order.error.address': 'Please enter your delivery address.',
  'order.error.pincode': 'Enter a 6-digit pincode.',
  'order.error.pincodeNo': 'We do not deliver to this pincode yet. We only deliver within {state}.',
  'order.error.slot': 'Please choose a delivery slot.',
  'order.error.min': 'The minimum order is {minOrder}. Please add more to your cart.',
  // Shown after a valid request while WhatsApp is not set up: nothing has been sent.
  'order.done.local':
    'Your request looks complete, but this website cannot send it yet, so we have NOT received it. Please contact us using the details on the Contact page.',
  // Shown after a valid request when WhatsApp is set up and the order is not yet sent.
  'order.done.whatsapp':
    'Your request is ready. We have NOT received it yet: press "Send order on WhatsApp" and then send the message there.',
  'order.sent.whatsapp':
    'WhatsApp should have opened with your order. We receive it only when you press send there.',

  // ---- delivery ----
  'meta.delivery.title': "Delivery: Mochi's Bakery",
  'meta.delivery.desc': 'We deliver within one state, once each morning, by cat.',
  'delivery.h1': 'Delivery',
  'delivery.lede': 'Our delivery cat, Mochi, makes one run each morning, between {deliveryHours}.',
  'delivery.where.h': 'Where we deliver',
  'delivery.where.p':
    'Only within {state}. We are a small kitchen and Mochi has short legs, so we cannot go further. Enter your pincode to check.',
  'delivery.how.h': 'How it works',
  'delivery.how.1': 'Put your loaves in the cart and send an order request.',
  'delivery.how.2': 'We confirm it with you and agree a slot.',
  'delivery.how.3': 'We bake the evening before.',
  'delivery.how.4': 'Mochi delivers the next morning.',
  'delivery.cost.h': 'Charges',
  'delivery.cost.p':
    'Delivery is {deliveryFee}, and free on orders of {freeThreshold} or more. The minimum order is {minOrder}.',
  'delivery.cta': 'See the menu',

  // ---- about ----
  'meta.about.title': "About: Mochi's Bakery",
  'meta.about.desc': 'A tiny neighbourhood bakery with one oven, two bakers and one cat.',
  'about.h1': 'About the bakery',
  'about.lede': 'One oven, two bakers and one cat.',
  'about.p1':
    'We are a tiny neighbourhood bakery. Mochi runs the counter, supervises the proving and is solely responsible for deliveries.',
  'about.p2':
    'We want to use flour from local mills and a sourdough starter we look after ourselves, and to always tell you what is in a loaf. This page is placeholder text until the owners write their own story.',
  'about.visit.link': 'Find us and get in touch',

  // ---- contact ----
  'meta.contact.title': "Contact: Mochi's Bakery",
  'meta.contact.desc': 'Where to find the bakery, when it is open, and how to reach us.',
  'contact.h1': 'Contact',
  'contact.lede': 'Come by, call, or send us a message.',
  'contact.address': 'Address',
  'contact.phone': 'Phone',
  'contact.whatsapp': 'WhatsApp',
  'contact.email': 'Email',
  'contact.hours': 'Opening hours',
  'contact.hours.v': 'Tuesday to Sunday, {storeHours}. Closed on Mondays (Mochi’s day off).',
  'contact.soon': 'coming soon',
  'contact.form.h': 'Send us a message',
  'contact.form.name': 'Your name',
  'contact.form.message': 'Your message',
  'contact.form.email': 'Send by email',
  'contact.form.whatsapp': 'Send on WhatsApp',
  'contact.form.error': 'Please write your name and a message.',
  'contact.form.noRoute':
    'We have not set up online messages yet. Please visit the shop during opening hours.',
  'contact.form.sent':
    'Your email app or WhatsApp should have opened with your message. We receive it only when you press send there.',

  // ---- policies (all placeholder text) ----
  // TODO(legal): every policy below is placeholder text, not reviewed by a lawyer.
  'policy.banner':
    'Placeholder text for layout only. This is not a real policy and has not been reviewed by a lawyer.',
  'meta.shipping.title': "Shipping: Mochi's Bakery",
  'meta.shipping.desc': 'Where, when and how much: our delivery policy (placeholder).',
  'shipping.h1': 'Shipping policy',
  'shipping.lede': 'Where, when and how much.',
  'shipping.s1.h': 'Where we deliver',
  'shipping.s1.p':
    'Only within {state}, to the pincodes we serve. You can check yours on the Delivery page.',
  'shipping.s2.h': 'When',
  'shipping.s2.p':
    'One delivery run each morning, between {deliveryHours}. You choose a preferred slot when you request an order, and we confirm it.',
  'shipping.s3.h': 'What it costs',
  'shipping.s3.p':
    'Delivery is {deliveryFee}. It is free on orders of {freeThreshold} or more. The minimum order is {minOrder}.',
  'meta.privacy.title': "Privacy: Mochi's Bakery",
  'meta.privacy.desc': 'What this website stores and what we receive (placeholder).',
  'privacy.h1': 'Privacy policy',
  'privacy.lede': 'The short version: very little.',
  'privacy.s1.h': 'Stored in your browser',
  'privacy.s1.p':
    'Your cart, your language and the pincode you checked are saved in this browser so they are there next time. They stay on your device until you send an order.',
  'privacy.s2.h': 'What you send us',
  'privacy.s2.p':
    'If you send an order or message by WhatsApp or email, we receive what you wrote, including your name, phone number and address. We use it only to deal with your order or question.',
  'privacy.s3.h': 'Trackers',
  'privacy.s3.p': 'This site has no analytics, no advertising trackers and no cookies.',
  'meta.terms.title': "Terms: Mochi's Bakery",
  'meta.terms.desc': 'The ground rules for ordering (placeholder).',
  'terms.h1': 'Terms of use',
  'terms.lede': 'The ground rules for ordering.',
  'terms.s1.h': 'Requests, not orders',
  'terms.s1.p':
    'Sending an order request is not a confirmed order. An order exists once we have confirmed it with you.',
  'terms.s2.h': 'Prices and availability',
  'terms.s2.p':
    'Prices are in rupees and may change. Bread is baked in small batches, so some items can sell out.',
  'terms.s3.h': 'Allergens',
  'terms.s3.p':
    'Our kitchen handles wheat, milk, nuts and sesame. If you have an allergy, please ask us before you order.',
  'meta.refund.title': "Refunds: Mochi's Bakery",
  'meta.refund.desc': 'What happens if something is wrong with your order (placeholder).',
  'refund.h1': 'Refund policy',
  'refund.lede': 'What happens if something is wrong.',
  'refund.s1.h': 'If something is wrong',
  'refund.s1.p':
    'Tell us on the day it arrives, and we will talk through a replacement or a refund with you.',
  'refund.s2.h': 'Cancelling',
  'refund.s2.p': 'You can cancel until we start baking, which is the evening before delivery.',
  'refund.s3.h': 'What we cannot refund',
  'refund.s3.p': 'Items baked specially for you, such as custom gift boxes, may not be refundable.',

  // ---- 404 ----
  'meta.404.title': "Page not found: Mochi's Bakery",
  'meta.404.desc': 'This page does not exist. Mochi is looking for it.',
  'nf.h1': 'Mochi is lost, and so is this page.',
  'nf.p1':
    'There is no page at the address below. Our delivery cat set off with the parcel, but the pencilled address has smudged.',
  'nf.path.label': 'The address on the parcel reads:',
  'nf.path.fallback': '(turn on JavaScript and we can show you the address you tried)',
  'nf.p2':
    'Most likely the link was mistyped, or we moved the page. Everything we really have is one tap away.',
  'nf.home': 'Home',
  'nf.order': 'Order a loaf',
  'nf.pages.h': 'Pages that do exist',

  // ---- 404 world (the optional 3D game; src/world) ----
  'nf.play.h': 'Help Mochi find the way',
  'nf.play.p':
    'Mochi can try to deliver the parcel in a tiny 3D village. It is optional: every link on this page works without it.',
  'nf.play.button': 'Help Mochi deliver',
  'nf.play.size': 'Downloads about {size} MB once, then works offline.',
  'nf.play.savedata':
    'Your browser asked to save data. The game downloads about {size} MB; start it only if that is fine.',
  'nf.play.loading': 'Loading the village: {pct}%',
  'nf.play.failed': 'The game could not load. The links above still work.',
  'world.region': 'Mochi’s village (optional game)',
  'world.skip': 'Skip the game: Go Home',
  'world.order': 'Order a loaf',
  'world.exit': 'Back to the page',
  'world.butterfly': 'Call the butterfly',
  'world.sound.on': 'Sound: on',
  'world.sound.off': 'Sound: off',
  'world.note.title': 'Deliver to:',
  'world.note.label': 'Address on the parcel: {path}',
  'world.hint':
    'Move with WASD or the arrow keys, hold Shift to run. Turn the camera by dragging or with Q and E. Knock with E or Enter. B calls the butterfly.',
  'world.hint.touch':
    'Drag the stick to walk; push it all the way to run. Drag anywhere else to look around. Tap Knock at a door.',
  'world.hint.close': 'Got it',
  'world.prompt': 'Press E to knock on the {house} door',
  'world.prompt.touch': '{house} door',
  'world.prompt.button': 'Knock',
  'world.house.home': 'Mochi’s Bakery',
  'world.house.menu': 'Menu',
  'world.house.order': 'Order',
  'world.house.delivery': 'Delivery',
  'world.house.about': 'About',
  'world.forward.match.h': 'This is the address!',
  'world.forward.match.p':
    'The smudged address matches the {house} house. The page you were looking for is probably this one:',
  'world.forward.other.h': 'Not quite this house',
  'world.forward.other.p':
    'The {house} house says the parcel is not theirs, but you are welcome to visit:',
  'world.forward.go': 'Go to {page}',
  'world.forward.close': 'Keep exploring',
  'world.home.h': 'Mochi is home!',
  'world.home.p':
    'The butterfly led Mochi back to the bakery. The parcel is safe and the oven is still warm.',
  'world.home.go': 'Go to the home page',
  'world.match.good': 'The address looks like {page}. Look for the {house} house.',
  'world.match.none': 'The address is too smudged to read. Wander about, or call the butterfly.',
  'world.guide.appear': 'A glowing butterfly appeared. Follow it home.',
  'world.guide.wait': 'The butterfly is waiting for Mochi.',
  'world.near': 'Mochi is near the {house} house.',
  'world.near.door': 'Mochi is at the {house} door. Press E to knock.',
  'world.postbox.prompt': 'Press E to open the lost-letters postbox',
  'world.postbox.touch': 'Lost-letters postbox',
  'world.secret.prompt': 'Press E to look behind the well',
  'world.secret.found': 'A star-shaped loaf! Mochi’s secret recipe: one pinch of moonlight.',
  'world.ready': 'Mochi is ready. The game is optional.',
  'world.error': 'Something went wrong with the game. The links still work.',
  // ---- guestbook: the lost-letters postbox (src/guestbook/panel.ts, 404.html) ----
  'gb.h': 'Lost letters',
  'gb.intro':
    'Leave a short note in the postbox for the next lost soul. Notes are public, so please be kind.',
  'gb.nojs': 'The postbox needs JavaScript. Turn it on to read and leave lost letters.',
  'gb.loading': 'Opening the postbox…',
  'gb.notes.label': 'Latest notes',
  'gb.empty': 'Be the first to leave a note for the next lost soul',
  'gb.anon': 'A lost visitor',
  'gb.form.label': 'Leave a note',
  'gb.name.label': 'Your name (optional)',
  'gb.text.label': 'Your note',
  'gb.text.placeholder': 'Say hello to the next lost soul…',
  'gb.counter': '{left} characters left',
  'gb.counter.aria': '{left} characters left in your note',
  'gb.send': 'Send',
  'gb.sending': 'Sending…',
  'gb.status.sent': 'Your note is in the postbox. Thank you!',
  'gb.status.rate': 'That is a lot of letters at once. Please wait a little before posting again.',
  'gb.status.invalid.text':
    'Please write a note of 1 to {max} characters, without links or unkind words.',
  'gb.status.invalid.name': 'Please check your name: up to {max} characters, no links.',
  'gb.status.closed': 'The postbox is closed for now. Please try again later.',
  'gb.status.offline':
    'You are offline. You can read saved notes, but posting is paused until you are back online.',
  'gb.status.saved': 'Showing the notes saved on this device.',
} as const satisfies Record<string, string>;

export const locale = {
  code: 'en',
  label: 'English',
  htmlLang: 'en',
  messages,
} satisfies Locale;
