import { onLocaleChange, t } from '../i18n/index.ts';
import { PRODUCTS_BY_SLUG } from '../data/products.ts';

/**
 * Client-side filter for the menu page. Matches the typed words against each product's name and
 * description in every language, so a Hindi visitor can type English and vice versa. The search
 * field is hidden until this runs (the menu is fully usable without it).
 */
const normalize = (text: string): string => text.toLocaleLowerCase().normalize('NFC');

function haystack(slug: string): string {
  const product = PRODUCTS_BY_SLUG.get(slug);
  if (!product) return '';
  return normalize(
    [...Object.values(product.name), ...Object.values(product.desc), product.category].join(' '),
  );
}

export function initMenuSearch(): void {
  const root = document.querySelector<HTMLElement>('[data-menu-search]');
  const input = root?.querySelector<HTMLInputElement>('input[type="search"]');
  const status = root?.querySelector<HTMLElement>('[data-search-status]');
  const clear = root?.querySelector<HTMLButtonElement>('[data-search-clear]');
  const none = document.querySelector<HTMLElement>('[data-search-none]');
  if (!root || !input || !status || !clear || !none) return;

  const cards = [...document.querySelectorAll<HTMLElement>('.product-card[data-product]')].map(
    (card) => ({ card, text: haystack(card.dataset['product'] ?? '') }),
  );
  const sections = [...document.querySelectorAll<HTMLElement>('[data-menu-section]')];

  const apply = (): void => {
    const query = input.value.trim();
    const words = normalize(query).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const { card, text } of cards) {
      const match = words.every((word) => text.includes(word));
      card.hidden = !match;
      if (match) shown += 1;
    }
    for (const section of sections) {
      section.hidden = section.querySelectorAll('.product-card:not([hidden])').length === 0;
    }
    clear.hidden = query === '';
    none.hidden = shown > 0;
    none.textContent = shown > 0 ? '' : t('menu.search.none', { query });
    status.textContent = query === '' ? '' : t('menu.search.count', { shown, total: cards.length });
  };

  root.hidden = false;
  input.addEventListener('input', apply);
  clear.addEventListener('click', () => {
    input.value = '';
    apply();
    input.focus();
  });
  root.querySelector('form')?.addEventListener('submit', (event) => event.preventDefault());
  onLocaleChange(apply);

  // The header's search icon links to /menu/#search: focus the field when we arrive that way.
  const focusFromHash = (): void => {
    if (location.hash === '#search') input.focus();
  };
  focusFromHash();
  window.addEventListener('hashchange', focusFromHash);
  apply();
}
