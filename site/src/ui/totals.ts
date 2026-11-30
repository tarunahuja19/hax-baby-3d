import { formatRupees } from '../lib/format.ts';
import type { Totals } from '../lib/cart.ts';
import { t } from '../i18n/index.ts';
import { h } from './dom.ts';

/** Subtotal / delivery / total rows, shared by the cart and the order request. */
export function renderTotals(list: HTMLElement, totals: Totals): void {
  const row = (label: string, value: string, strong = false): HTMLElement =>
    h(
      'div',
      strong ? { class: 'totals__row totals__row--strong' } : { class: 'totals__row' },
      h('dt', {}, label),
      h('dd', {}, value),
    );
  list.replaceChildren(
    row(t('cart.subtotal'), formatRupees(totals.subtotal)),
    row(
      t('cart.delivery'),
      totals.freeDelivery ? t('cart.free') : formatRupees(totals.deliveryFee),
    ),
    row(t('cart.total'), formatRupees(totals.total), true),
  );
}
