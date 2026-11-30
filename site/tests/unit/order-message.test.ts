import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeTotals, priceLines } from '../../src/lib/cart.ts';
import { buildOrderMessage } from '../../src/lib/order-message.ts';

function first<T>(items: readonly T[]): T {
  const item = items[0];
  assert.ok(item !== undefined);
  return item;
}

test('order message lists items, totals and the note', () => {
  const lines = priceLines([{ slug: 'a', sizeId: '400g', qty: 2 }], () => 220);
  const totals = computeTotals(lines, { freeThreshold: 500, fee: 40, minOrder: 150 });
  const message = buildOrderMessage(
    {
      name: 'Asha',
      phone: '9876543210',
      address: '1 Lane',
      pincode: '110001',
      slot: '07:00–08:00',
      note: 'No bell',
    },
    [{ line: first(lines), productName: 'Country sourdough', sizeLabel: '400 g' }],
    totals,
  );
  assert.match(message, /- 2 x Country sourdough \(400 g\) = ₹440/);
  assert.match(message, /Subtotal: ₹440\nDelivery: ₹40\nTotal: ₹480/);
  assert.match(message, /Note: No bell/);
});

test('free delivery is stated, and an empty note is omitted', () => {
  const lines = priceLines([{ slug: 'a', sizeId: 'x', qty: 3 }], () => 200);
  const totals = computeTotals(lines, { freeThreshold: 500, fee: 40, minOrder: 150 });
  const message = buildOrderMessage(
    { name: 'A', phone: '1', address: 'B', pincode: '110001', slot: 's', note: '  ' },
    [{ line: first(lines), productName: 'X', sizeLabel: 'y' }],
    totals,
  );
  assert.match(message, /Delivery: Free/);
  assert.doesNotMatch(message, /Note:/);
});
