import { itemCount } from '../lib/cart.ts';
import { getCart, subscribeCart } from '../lib/cart-store.ts';
import { onLocaleChange, t } from '../i18n/index.ts';

/** Keeps the header cart icon's count and accessible name current. */
export function initCartBadge(): void {
  const render = (): void => {
    const count = itemCount(getCart().lines);
    for (const badge of document.querySelectorAll<HTMLElement>('[data-cart-count]')) {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    }
    for (const link of document.querySelectorAll<HTMLElement>('[data-cart-link]')) {
      link.setAttribute('aria-label', t('nav.cartCount', { count }));
    }
  };
  render();
  subscribeCart(render);
  onLocaleChange(render);
}
