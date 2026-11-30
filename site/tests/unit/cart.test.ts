import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_LINE_QUANTITY,
  addLine,
  computeTotals,
  itemCount,
  parseStoredLines,
  priceLines,
  removeLine,
  setQuantity,
  type CartLine,
  type DeliveryRules,
} from '../../src/lib/cart.ts';

const rules: DeliveryRules = { freeThreshold: 500, fee: 40, minOrder: 150 };
const prices: Record<string, number> = { 'a:400g': 220, 'a:800g': 410, 'b:std': 100 };
const lookup = (slug: string, sizeId: string): number | undefined => prices[`${slug}:${sizeId}`];
const line = (slug: string, sizeId: string, qty: number): CartLine => ({ slug, sizeId, qty });

test('addLine merges the same product and size, keeps sizes separate', () => {
  let lines = addLine([], line('a', '400g', 1));
  lines = addLine(lines, line('a', '400g', 2));
  lines = addLine(lines, line('a', '800g', 1));
  assert.deepEqual(lines, [line('a', '400g', 3), line('a', '800g', 1)]);
});

test('addLine ignores zero quantities and clamps to the maximum', () => {
  assert.deepEqual(addLine([], line('a', '400g', 0)), []);
  assert.equal(addLine([line('a', '400g', 19)], line('a', '400g', 5))[0]?.qty, MAX_LINE_QUANTITY);
});

test('setQuantity updates, and removes at zero', () => {
  const lines = [line('a', '400g', 2), line('b', 'std', 1)];
  assert.equal(setQuantity(lines, { slug: 'a', sizeId: '400g' }, 5)[0]?.qty, 5);
  assert.deepEqual(setQuantity(lines, { slug: 'a', sizeId: '400g' }, 0), [line('b', 'std', 1)]);
});

test('removeLine removes only the matching size', () => {
  const lines = [line('a', '400g', 1), line('a', '800g', 1)];
  assert.deepEqual(removeLine(lines, { slug: 'a', sizeId: '400g' }), [line('a', '800g', 1)]);
});

test('itemCount sums quantities', () => {
  assert.equal(itemCount([line('a', '400g', 2), line('b', 'std', 3)]), 5);
  assert.equal(itemCount([]), 0);
});

test('priceLines computes line totals and drops unknown products or sizes', () => {
  const priced = priceLines(
    [line('a', '400g', 2), line('gone', 'x', 1), line('a', 'huge', 1)],
    lookup,
  );
  assert.equal(priced.length, 1);
  assert.equal(priced[0]?.lineTotal, 440);
});

test('delivery fee applies below the free-delivery threshold', () => {
  const totals = computeTotals(priceLines([line('a', '400g', 1)], lookup), rules);
  assert.equal(totals.subtotal, 220);
  assert.equal(totals.deliveryFee, 40);
  assert.equal(totals.total, 260);
  assert.equal(totals.freeDelivery, false);
  assert.equal(totals.awayFromFree, 280);
});

test('delivery is free at exactly the threshold and above', () => {
  const at = computeTotals(priceLines([line('b', 'std', 5)], lookup), rules);
  assert.equal(at.subtotal, 500);
  assert.equal(at.freeDelivery, true);
  assert.equal(at.deliveryFee, 0);
  assert.equal(at.awayFromFree, 0);
  const below = computeTotals(
    priceLines([line('b', 'std', 4), line('b', 'std', 0)], lookup),
    rules,
  );
  assert.equal(below.deliveryFee, 40);
});

test('an empty cart has no delivery fee and misses the minimum order', () => {
  const totals = computeTotals([], rules);
  assert.equal(totals.total, 0);
  assert.equal(totals.deliveryFee, 0);
  assert.equal(totals.meetsMinimum, false);
  assert.equal(totals.minShortfall, 150);
});

test('minimum order check reports the shortfall', () => {
  const totals = computeTotals(priceLines([line('b', 'std', 1)], lookup), rules);
  assert.equal(totals.meetsMinimum, false);
  assert.equal(totals.minShortfall, 50);
  assert.equal(computeTotals(priceLines([line('b', 'std', 2)], lookup), rules).meetsMinimum, true);
});

test('parseStoredLines survives garbage from localStorage', () => {
  assert.deepEqual(parseStoredLines('nope'), []);
  assert.deepEqual(parseStoredLines(null), []);
  const parsed = parseStoredLines([
    { slug: 'a', sizeId: '400g', qty: 2 },
    { slug: 'a', sizeId: '400g', qty: 1 },
    { slug: 3, sizeId: 'x', qty: 1 },
    { slug: 'b', sizeId: 'std', qty: Number.NaN },
    null,
    'x',
  ]);
  assert.deepEqual(parsed, [line('a', '400g', 3)]);
});
