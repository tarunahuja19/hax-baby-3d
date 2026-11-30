import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import {
  CATEGORY_IDS,
  PRODUCTS,
  fromPrice,
  localized,
  priceOf,
  productsIn,
  smallImage,
  relatedProducts,
} from '../../src/data/products.ts';

const publicFile = (path: string): string =>
  fileURLToPath(new URL(`../../../public${path}`, import.meta.url));

function find(slug: string): (typeof PRODUCTS)[number] {
  const product = PRODUCTS.find((p) => p.slug === slug);
  assert.ok(product, slug);
  return product;
}

test('the catalogue has 14 to 18 products with unique, URL-safe slugs', () => {
  assert.ok(PRODUCTS.length >= 14 && PRODUCTS.length <= 18, `got ${PRODUCTS.length}`);
  const slugs = PRODUCTS.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test('every category has products, and every product has English and Hindi text', () => {
  for (const category of CATEGORY_IDS) assert.ok(productsIn(category).length > 0, category);
  for (const p of PRODUCTS) {
    for (const text of [p.name, p.desc, ...p.sizes.map((s) => s.label)]) {
      assert.ok(text.en.trim() && text.hi.trim(), `${p.slug} is missing a translation`);
    }
  }
});

test('base price equals the default size price, and size ids are unique', () => {
  for (const p of PRODUCTS) {
    assert.equal(p.priceInr, p.sizes[0].priceInr, p.slug);
    assert.equal(new Set(p.sizes.map((s) => s.id)).size, p.sizes.length, p.slug);
    for (const s of p.sizes) assert.ok(Number.isInteger(s.priceInr) && s.priceInr > 0, p.slug);
  }
});

test('images exist and stay within budget; photos have alt text and a 400 px twin', () => {
  for (const p of PRODUCTS) {
    const file = publicFile(p.image);
    assert.ok(existsSync(file), `${p.image} is missing`);
    if (p.image.endsWith('.svg')) {
      assert.ok(statSync(file).size < 3 * 1024, `${p.image} is over 3 KB`);
      continue;
    }
    assert.ok(statSync(file).size <= 60 * 1024, `${p.image} is over 60 KB`);
    const small = publicFile(smallImage(p));
    assert.notEqual(small, file, `${p.slug}: no 400 px twin`);
    assert.ok(existsSync(small), `${smallImage(p)} is missing`);
    assert.ok(statSync(small).size <= 24 * 1024, `${smallImage(p)} is over 24 KB`);
    assert.ok(p.imageAlt?.en && p.imageAlt.hi, `${p.slug}: photo needs EN and HI alt text`);
  }
});

test('priceOf, fromPrice and localized behave', () => {
  assert.equal(priceOf('country-sourdough', '800g'), 410);
  assert.equal(priceOf('country-sourdough', 'nope'), undefined);
  assert.equal(priceOf('nope', '800g'), undefined);
  const sourdough = find('country-sourdough');
  assert.deepEqual(fromPrice(sourdough), { price: 220, isFrom: true });
  const single = find('butter-buns');
  assert.equal(fromPrice(single).isFrom, false);
  assert.equal(localized(single.name, 'hi'), 'बटर बन');
  assert.equal(localized(single.name, 'gu'), 'Butter buns');
});

test('relatedProducts never includes the product and returns the requested count', () => {
  for (const p of PRODUCTS) {
    const related = relatedProducts(p, 4);
    assert.equal(related.length, 4);
    assert.ok(!related.some((r) => r.slug === p.slug));
  }
});

test('at least four best sellers exist for the home page', () => {
  assert.ok(PRODUCTS.filter((p) => p.bestSeller).length >= 4);
});
