import { formatRupees } from './format.ts';
import type { PricedLine, Totals } from './cart.ts';

export interface OrderDetails {
  readonly name: string;
  readonly phone: string;
  readonly address: string;
  readonly pincode: string;
  readonly slot: string;
  readonly note: string;
}

export interface OrderLineLabel {
  readonly line: PricedLine;
  readonly productName: string;
  readonly sizeLabel: string;
}

/**
 * Plain-text order summary for WhatsApp. Always English: it is read by the shop, not the customer.
 * Callers encode it with encodeURIComponent (see buildWhatsAppUrl); nothing here is HTML.
 */
export function buildOrderMessage(
  details: OrderDetails,
  lines: readonly OrderLineLabel[],
  totals: Totals,
): string {
  const items = lines.map(
    ({ line, productName, sizeLabel }) =>
      `- ${line.qty} x ${productName} (${sizeLabel}) = ${formatRupees(line.lineTotal)}`,
  );
  const delivery = totals.freeDelivery ? 'Free' : formatRupees(totals.deliveryFee);
  return [
    'New order request from the website',
    '',
    `Name: ${details.name}`,
    `Phone: ${details.phone}`,
    `Address: ${details.address}`,
    `Pincode: ${details.pincode}`,
    `Delivery slot: ${details.slot}`,
    '',
    'Items:',
    ...items,
    '',
    `Subtotal: ${formatRupees(totals.subtotal)}`,
    `Delivery: ${delivery}`,
    `Total: ${formatRupees(totals.total)}`,
    ...(details.note.trim() ? ['', `Note: ${details.note.trim()}`] : []),
  ].join('\n');
}
