import { EMAIL, PHONE, STORE_ADDRESS, WHATSAPP_NUMBER, DELIVERY_HOURS } from '../src/config.ts';
import {
  CATEGORY_IDS,
  PRODUCTS,
  PRODUCTS_BY_SLUG,
  fromPrice,
  productsIn,
  relatedProducts,
  smallImage,
  type CategoryId,
  type Product,
} from '../src/data/products.ts';
import {
  isPlaceholderEmail,
  isPlaceholderPhone,
  isPlaceholderText,
  whatsappDigits,
} from '../src/lib/contact.ts';
import { deliverySlots, formatRupees } from '../src/lib/format.ts';

/**
 * HTML generators for the build-time template tokens (see tools/html-templates.ts).
 * They emit English text and `data-i18n` / `data-pt` attributes; src/i18n and src/ui/products.ts
 * swap in other languages at run time. Every dynamic string goes through `esc`.
 */
export const esc = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const i18n = (key: string, tag = 'span', attrs = ''): string =>
  `<${tag}${attrs ? ` ${attrs}` : ''} data-i18n="${key}"></${tag}>`;

function tags(product: Product): string {
  if (product.tags.length === 0) return '';
  const items = product.tags.map((tag) => `<li>${i18n(`tag.${tag}`)}</li>`).join('');
  return `<ul class="tags">${items}</ul>`;
}

const icon = (name: string, cls = 'icon'): string =>
  `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}" /></svg>`;

const isPhoto = (product: Product): boolean => product.image.endsWith('.webp');

interface ImgOptions {
  readonly sizes: string;
  readonly eager?: boolean;
  /** Real alt text (product page); cards use empty alt because the name sits right next to it. */
  readonly withAlt?: boolean;
  readonly className?: string;
}

/** An <img> with explicit size (no layout shift), srcset for photos and lazy loading. */
function productImg(product: Product, { sizes, eager, withAlt, className }: ImgOptions): string {
  const photo = isPhoto(product);
  const small = smallImage(product);
  const alt = withAlt && photo && product.imageAlt ? esc(product.imageAlt.en) : '';
  const attrs = [
    className ? `class="${className}"` : '',
    `src="${esc(photo && !withAlt ? small : product.image)}"`,
    photo ? `srcset="${esc(small)} 400w, ${esc(product.image)} 800w" sizes="${sizes}"` : '',
    `alt="${alt}"`,
    withAlt && photo ? 'data-pt-alt' : '',
    `width="${photo ? (withAlt ? 800 : 400) : 200}" height="${photo ? (withAlt ? 800 : 400) : 150}"`,
    eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"',
  ].filter(Boolean);
  return `<img ${attrs.join(' ')} />`;
}

const CARD_SIZES = '(min-width: 64rem) 22vw, (min-width: 40rem) 30vw, 46vw';

function sizePicker(product: Product, compact: boolean): string {
  if (product.sizes.length < 2) return '';
  const slug = esc(product.slug);
  const options = product.sizes
    .map(
      (size, index) =>
        `<label class="size-option"><input type="radio" name="size-${slug}" value="${esc(size.id)}"${index === 0 ? ' checked' : ''} />` +
        `<span data-psize="${esc(size.id)}"${compact ? ' data-psize-label' : ''}>${esc(size.label.en)}${compact ? '' : ` – ${formatRupees(size.priceInr)}`}</span></label>`,
    )
    .join('');
  const legend = `<legend ${compact ? 'class="visually-hidden" ' : ''}data-i18n="shop.size"></legend>`;
  return `<fieldset class="sizes${compact ? ' sizes--compact' : ''}">${legend}${options}</fieldset>`;
}

export function productCard(product: Product): string {
  const { price, isFrom } = fromPrice(product);
  const slug = esc(product.slug);
  return (
    `<li class="product-card" data-product="${slug}">` +
    `<a class="product-card__image" href="/product/${slug}/" tabindex="-1" aria-hidden="true">` +
    `${productImg(product, { sizes: CARD_SIZES })}</a>` +
    `<div class="product-card__body">` +
    `<h3><a href="/product/${slug}/" data-pt="name">${esc(product.name.en)}</a></h3>` +
    `<p class="price">${isFrom ? `${i18n('shop.from', 'span', 'data-from')} ` : ''}<span data-price>${formatRupees(price)}</span></p>` +
    `<p class="product-card__desc" data-pt="desc">${esc(product.desc.en)}</p>` +
    tags(product) +
    `<div class="buy" data-buy hidden>${sizePicker(product, true)}` +
    `<button type="button" class="button button--small" data-add data-i18n="shop.add"></button></div>` +
    `</div></li>`
  );
}

const grid = (products: readonly Product[]): string =>
  `<ul class="grid product-grid">${products.map(productCard).join('')}</ul>`;

export function productsMenu(): string {
  return CATEGORY_IDS.map(
    (id) =>
      `<section class="menu-section" id="${id}" aria-labelledby="h-${id}" data-menu-section>` +
      `<div class="menu-section__head">${icon(`cat-${id}`, 'icon icon--lg')}<div>` +
      `${i18n(`cat.${id}.name`, 'h2', `id="h-${id}"`)}` +
      `${i18n(`cat.${id}.desc`, 'p', 'class="muted"')}</div></div>` +
      `${grid(productsIn(id))}</section>`,
  ).join('');
}

export function productsBest(): string {
  return grid(PRODUCTS.filter((p) => p.bestSeller).slice(0, 4));
}

const categoryProduct = (id: CategoryId): Product | undefined => productsIn(id)[0];

export function categoryTiles(): string {
  return CATEGORY_IDS.map((id) => {
    const product = categoryProduct(id);
    const img = product
      ? productImg(product, {
          sizes: '(min-width: 64rem) 22vw, (min-width: 48rem) 30vw, 46vw',
          className: 'tile__photo',
        })
      : '';
    return (
      `<li><a class="tile" href="/menu/#${id}">` +
      `<span class="tile__top">${icon(`cat-${id}`, 'icon icon--lg')}` +
      `<span class="tile__arrow">${icon('arrow')}</span></span>` +
      `${i18n(`cat.${id}.name`, 'span', 'class="tile__name"')}` +
      `${i18n(`cat.${id}.desc`, 'span', 'class="tile__desc"')}${img}</a></li>`
    );
  }).join('');
}

export function categoryTabs(): string {
  return CATEGORY_IDS.map(
    (id) =>
      `<li><a href="#${id}">${icon(`cat-${id}`)}<span data-i18n="cat.${id}.name"></span></a></li>`,
  ).join('');
}

export function categorySubmenu(): string {
  const links = CATEGORY_IDS.map(
    (id) => `<li><a href="/menu/#${id}" data-i18n="cat.${id}.name"></a></li>`,
  );
  return [`<li><a href="/menu/" data-i18n="nav.allProducts"></a></li>`, ...links].join('');
}

export function productDetail(slug: string): string {
  const product = PRODUCTS_BY_SLUG.get(slug);
  if (!product) throw new Error(`html-templates: unknown product "${slug}"`);
  const safe = esc(slug);
  const price = product.sizes[0].priceInr;
  const crumb =
    `<nav class="crumbs" data-i18n-attr="aria-label:product.crumb"><ol>` +
    `<li><a href="/" data-i18n="nav.home"></a></li>` +
    `<li><a href="/menu/" data-i18n="nav.menu"></a></li>` +
    `<li><a href="/menu/#${product.category}" data-i18n="cat.${product.category}.name"></a></li>` +
    `<li><span aria-current="page" data-pt="name">${esc(product.name.en)}</span></li></ol></nav>`;
  const promise = (n: number, name: string): string =>
    `<li>${icon(name)}<span data-i18n="product.promise.${n}"></span></li>`;
  return (
    `<div class="wrap">${crumb}` +
    // data-product sits on the article only: the related cards below carry their own.
    `<article class="product" data-product="${safe}">` +
    `<div class="product__media">${productImg(product, { sizes: '(min-width: 48rem) 45vw, 100vw', eager: true, withAlt: true, className: 'product__image' })}</div>` +
    `<div class="product__info">` +
    `${i18n(`cat.${product.category}.name`, 'p', 'class="eyebrow-serif"')}` +
    `<h1 data-pt="name">${esc(product.name.en)}</h1>` +
    `<p class="price price--big"><span data-price>${formatRupees(price)}</span></p>` +
    `<p class="lede" data-pt="desc">${esc(product.desc.en)}</p>` +
    tags(product) +
    `<div class="buy buy--detail" data-buy hidden>${sizePicker(product, false)}` +
    `<div class="qty"><label for="qty-${safe}" data-i18n="shop.qty"></label>` +
    `<div class="stepper"><button type="button" class="stepper__btn" data-qty-step="-1" aria-controls="qty-${safe}">−</button>` +
    `<input id="qty-${safe}" data-qty type="number" inputmode="numeric" min="1" max="20" value="1" />` +
    `<button type="button" class="stepper__btn" data-qty-step="1" aria-controls="qty-${safe}">+</button></div></div>` +
    `<button type="button" class="button button--wide" data-add data-i18n="shop.add"></button></div>` +
    `<noscript><p class="panel" data-i18n="product.noscript"></p></noscript>` +
    `<ul class="promises">${promise(1, 'truck')}${promise(2, 'tag')}${promise(3, 'oven')}</ul>` +
    `${i18n('product.note', 'p', 'class="muted"')}` +
    `</div></article>` +
    `<section class="section" aria-labelledby="related-h">` +
    `${i18n('product.related', 'h2', 'id="related-h"')}${grid(relatedProducts(product))}</section></div>`
  );
}

// ---- contact ----
const phoneReal = !isPlaceholderPhone(PHONE);
const whatsappReal = !isPlaceholderPhone(WHATSAPP_NUMBER);
const emailReal = !isPlaceholderEmail(EMAIL);
const addressReal = !isPlaceholderText(STORE_ADDRESS);
const soon = i18n('contact.soon', 'span', 'class="muted"');

const addressValue = addressReal ? esc(STORE_ADDRESS) : soon;
const phoneValue = phoneReal ? `<a href="tel:+${whatsappDigits(PHONE)}">${esc(PHONE)}</a>` : soon;
const whatsappValue = whatsappReal
  ? `<a href="https://wa.me/${whatsappDigits(WHATSAPP_NUMBER)}" rel="noopener">${esc(WHATSAPP_NUMBER)}</a>`
  : soon;
const emailValue = emailReal
  ? `<a href="mailto:${esc(EMAIL.trim())}">${esc(EMAIL.trim())}</a>`
  : soon;

export function contactDetails(): string {
  return (
    `<dl class="facts">` +
    `<dt data-i18n="contact.address"></dt><dd>${addressValue}</dd>` +
    `<dt data-i18n="contact.phone"></dt><dd>${phoneValue}</dd>` +
    `<dt data-i18n="contact.whatsapp"></dt><dd>${whatsappValue}</dd>` +
    `<dt data-i18n="contact.email"></dt><dd>${emailValue}</dd>` +
    `<dt data-i18n="contact.hours"></dt><dd data-i18n="contact.hours.v"></dd></dl>`
  );
}

export function contactFooter(): string {
  const row = (key: string, value: string): string =>
    `<li><span class="muted" data-i18n="${key}"></span> ${value}</li>`;
  return (
    `<ul class="footer-list">${row('contact.address', addressValue)}${row('contact.phone', phoneValue)}` +
    `${row('contact.whatsapp', whatsappValue)}${row('contact.email', emailValue)}</ul>`
  );
}

/** The contact form exists only when at least one route (email or WhatsApp) is configured. */
export function contactForm(): string {
  if (!emailReal && !whatsappReal) return i18n('contact.form.noRoute', 'p', 'class="panel"');
  const buttons =
    (emailReal
      ? `<button type="button" class="button" data-contact-via="email" data-i18n="contact.form.email"></button>`
      : '') +
    (whatsappReal
      ? `<button type="button" class="button secondary" data-contact-via="whatsapp" data-i18n="contact.form.whatsapp"></button>`
      : '');
  return (
    `<form id="contact-form" class="form" hidden>` +
    `<p id="contact-error" class="field-error" role="alert" hidden></p>` +
    `<div class="field"><label for="contact-name" data-i18n="contact.form.name"></label>` +
    `<input id="contact-name" name="name" type="text" autocomplete="name" maxlength="80" required /></div>` +
    `<div class="field"><label for="contact-message" data-i18n="contact.form.message"></label>` +
    `<textarea id="contact-message" name="message" rows="5" maxlength="1000" required></textarea></div>` +
    `<div class="actions">${buttons}</div>` +
    `<p id="contact-status" class="status" role="status" tabindex="-1"></p></form>`
  );
}

export function orderWhatsappButton(): string {
  return whatsappReal
    ? `<button type="button" class="button secondary" data-whatsapp data-i18n="order.whatsapp"></button>`
    : '';
}

export function deliverySlotOptions(): string {
  return deliverySlots(DELIVERY_HOURS.from, DELIVERY_HOURS.to)
    .map((slot) => `<option value="${esc(slot)}">${esc(slot)}</option>`)
    .join('');
}
