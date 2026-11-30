import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, MIN_ORDER } from '../config.ts';
import { PRODUCTS_BY_SLUG, findSize, localized, priceOf } from '../data/products.ts';
import { MAX_LINE_QUANTITY, computeTotals, priceLines, type PricedLine } from '../lib/cart.ts';
import {
  changeQuantity,
  getCart,
  pruneCart,
  removeFromCart,
  setNote,
  subscribeCart,
} from '../lib/cart-store.ts';
import { formatRupees } from '../lib/format.ts';
import { getLocale, onLocaleChange, t } from '../i18n/index.ts';
import { byId, h } from '../ui/dom.ts';
import { renderTotals } from '../ui/totals.ts';

/** The /cart/ page: static HTML that this script fills from localStorage. */
const RULES = { freeThreshold: FREE_DELIVERY_THRESHOLD, fee: DELIVERY_FEE, minOrder: MIN_ORDER };

const root = byId('cart-root', HTMLDivElement);
const emptyBox = byId('cart-empty', HTMLDivElement);
const filledBox = byId('cart-filled', HTMLDivElement);
const linesEl = byId('cart-lines', HTMLUListElement);
const totalsEl = byId('cart-totals', HTMLElement);
const hint = byId('cart-hint', HTMLParagraphElement);
const minEl = byId('cart-min', HTMLParagraphElement);
const note = byId('cart-note', HTMLTextAreaElement);
const checkout = byId('cart-checkout', HTMLAnchorElement);

function lineItem(line: PricedLine): HTMLElement {
  const product = PRODUCTS_BY_SLUG.get(line.slug);
  const size = product && findSize(product, line.sizeId);
  if (!product || !size) return h('li');
  const language = getLocale().code;
  const name = localized(product.name, language);
  const target = { slug: line.slug, sizeId: line.sizeId };
  const key = `${line.slug}:${line.sizeId}`;

  const qty = h('input', {
    type: 'number',
    inputmode: 'numeric',
    min: '1',
    max: String(MAX_LINE_QUANTITY),
    value: String(line.qty),
    'aria-label': t('cart.qtyOf', { name }),
    'data-focus': `${key}:qty`,
  });
  qty.addEventListener('change', () => changeQuantity(target, Number(qty.value)));

  const step = (
    delta: number,
    symbol: string,
    labelKey: 'cart.decrease' | 'cart.increase',
  ): HTMLButtonElement => {
    const button = h(
      'button',
      {
        type: 'button',
        class: 'stepper__btn',
        'aria-label': t(labelKey, { name }),
        'data-focus': `${key}:${delta}`,
      },
      symbol,
    );
    button.addEventListener('click', () => changeQuantity(target, line.qty + delta));
    return button;
  };

  const remove = h(
    'button',
    {
      type: 'button',
      class: 'link-button',
      'aria-label': t('cart.remove', { name }),
      'data-focus': `${key}:remove`,
    },
    t('cart.removeShort'),
  );
  remove.addEventListener('click', () => removeFromCart(target));

  return h(
    'li',
    { class: 'cart-line' },
    h('img', { src: product.image, alt: '', width: '80', height: '60' }),
    h(
      'div',
      { class: 'cart-line__info' },
      h('a', { href: `/product/${product.slug}/` }, name),
      h(
        'p',
        { class: 'muted' },
        `${localized(size.label, language)} · ${formatRupees(line.unitPrice)}`,
      ),
    ),
    h(
      'div',
      { class: 'stepper' },
      step(-1, '−', 'cart.decrease'),
      qty,
      step(1, '+', 'cart.increase'),
    ),
    h('p', { class: 'cart-line__total' }, formatRupees(line.lineTotal)),
    remove,
  );
}

function render(): void {
  const cart = getCart();
  const priced = priceLines(cart.lines, priceOf);
  const focusKey =
    document.activeElement instanceof HTMLElement
      ? document.activeElement.dataset['focus']
      : undefined;

  root.hidden = false;
  emptyBox.hidden = priced.length > 0;
  filledBox.hidden = priced.length === 0;
  if (priced.length === 0) return;

  const totals = computeTotals(priced, RULES);
  linesEl.replaceChildren(...priced.map(lineItem));
  renderTotals(totalsEl, totals);
  hint.textContent = totals.freeDelivery
    ? t('cart.freeYes')
    : t('cart.freeHint', { amount: formatRupees(totals.awayFromFree) });
  minEl.hidden = totals.meetsMinimum;
  minEl.textContent = totals.meetsMinimum
    ? ''
    : t('cart.minWarn', { amount: formatRupees(totals.minShortfall) });
  checkout.hidden = !totals.meetsMinimum;

  if (focusKey) {
    for (const el of linesEl.querySelectorAll<HTMLElement>('[data-focus]')) {
      if (el.dataset['focus'] === focusKey) el.focus();
    }
  }
}

pruneCart(priceOf);
note.value = getCart().note;
note.addEventListener('input', () => setNote(note.value));
subscribeCart(render);
onLocaleChange(render);
render();
