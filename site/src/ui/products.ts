import { MAX_LINE_QUANTITY } from '../lib/cart.ts';
import { addToCart } from '../lib/cart-store.ts';
import { formatRupees } from '../lib/format.ts';
import { getLocale, onLocaleChange, t } from '../i18n/index.ts';
import { PRODUCTS_BY_SLUG, findSize, localized, type Product } from '../data/products.ts';
import { showToast } from './toast.ts';

/** Product text, size pickers, quantity steppers and "Add to cart" for cards and product pages. */

function productOf(el: Element): Product | undefined {
  const slug = el.closest<HTMLElement>('[data-product]')?.dataset['product'];
  return slug ? PRODUCTS_BY_SLUG.get(slug) : undefined;
}

/** Re-renders product names, descriptions and size labels in the current language. */
export function localizeProducts(): void {
  const language = getLocale().code;
  for (const el of document.querySelectorAll<HTMLElement>('[data-pt]')) {
    const product = productOf(el);
    const field = el.dataset['pt'];
    if (product && (field === 'name' || field === 'desc'))
      el.textContent = localized(product[field], language);
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-psize]')) {
    const product = productOf(el);
    const size = product && findSize(product, el.dataset['psize'] ?? '');
    if (size)
      el.textContent =
        el.dataset['psizeLabel'] !== undefined
          ? localized(size.label, language) // compact chips on cards: the price is shown above
          : `${localized(size.label, language)} – ${formatRupees(size.priceInr)}`;
  }
  for (const img of document.querySelectorAll<HTMLElement>('img[data-pt-alt]')) {
    const alt = productOf(img)?.imageAlt;
    if (alt) img.setAttribute('alt', localized(alt, language));
  }
  if (document.querySelector('[data-product-title]')) {
    const main = document.querySelector<HTMLElement>('main [data-product]');
    const product = main && productOf(main);
    if (product) document.title = `${localized(product.name, language)} | ${t('brand.name')}`;
  }
}

function selectedSizeId(container: HTMLElement, product: Product): string {
  const select = container.querySelector<HTMLSelectElement>('select[data-size]');
  const radio = container.querySelector<HTMLInputElement>('input[type="radio"]:checked');
  return select?.value ?? radio?.value ?? product.sizes[0].id;
}

function quantity(container: HTMLElement): number {
  const input = container.querySelector<HTMLInputElement>('input[data-qty]');
  const n = Math.floor(Number(input?.value ?? 1));
  return Number.isFinite(n) ? Math.min(MAX_LINE_QUANTITY, Math.max(1, n)) : 1;
}

function updatePrice(container: HTMLElement, product: Product): void {
  const size = findSize(product, selectedSizeId(container, product));
  const price = container.querySelector<HTMLElement>('[data-price]');
  if (size && price) price.textContent = formatRupees(size.priceInr);
  // Once a size is picked, the price is exact, so "from" no longer applies.
  for (const from of container.querySelectorAll<HTMLElement>('[data-from]')) from.hidden = true;
}

export function initProducts(): void {
  for (const buy of document.querySelectorAll<HTMLElement>('[data-buy]')) buy.hidden = false;

  document.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const container = target.closest<HTMLElement>('[data-product]');
    const product = container && productOf(container);
    if (!container || !product) return;
    if (target instanceof HTMLInputElement && target.matches('[data-qty]')) {
      target.value = String(quantity(container));
    } else if (target.matches('select[data-size], input[type="radio"]')) {
      updatePrice(container, product);
    }
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const container = target.closest<HTMLElement>('[data-product]');
    const product = container && productOf(container);
    if (!container || !product) return;

    const step = target.closest<HTMLElement>('[data-qty-step]');
    if (step) {
      const input = container.querySelector<HTMLInputElement>('input[data-qty]');
      if (input)
        input.value = String(
          Math.min(
            MAX_LINE_QUANTITY,
            Math.max(1, quantity(container) + Number(step.dataset['qtyStep'])),
          ),
        );
      return;
    }

    if (target.closest('[data-add]')) {
      addToCart({
        slug: product.slug,
        sizeId: selectedSizeId(container, product),
        qty: quantity(container),
      });
      showToast(t('shop.added'), { href: '/cart/', label: t('shop.viewCart') });
    }
  });

  localizeProducts();
  onLocaleChange(localizeProducts);
}
