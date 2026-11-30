import { initI18n } from './i18n/index.ts';
import { initCartBadge } from './ui/cart-badge.ts';
import { initChrome } from './ui/chrome.ts';
import { initPincode } from './ui/pincode.ts';

// Every page: restore the saved language, reveal the toggle, and wire the cart badge and
// the "Delivering to" bar. (Heavier shop logic lives in src/pages/*.ts and only loads where needed.)
initI18n();
initCartBadge();
initPincode();
initChrome();

// WCAG 1.4.13: the CSS category dropdown can be dismissed with Escape.
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.closest('.submenu, .has-submenu')) active.blur();
});
