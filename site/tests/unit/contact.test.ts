import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsAppUrl,
  isPlaceholderEmail,
  isPlaceholderPhone,
  isPlaceholderText,
  whatsappDigits,
} from '../../src/lib/contact.ts';
import { PHONE, WHATSAPP_NUMBER, EMAIL, STORE_ADDRESS } from '../../src/config.ts';

test('the shipped config values are all recognised as placeholders', () => {
  assert.equal(isPlaceholderPhone(PHONE), true);
  assert.equal(isPlaceholderPhone(WHATSAPP_NUMBER), true);
  assert.equal(isPlaceholderEmail(EMAIL), true);
  assert.equal(isPlaceholderText(STORE_ADDRESS), true);
});

test('real-looking values are not placeholders', () => {
  assert.equal(isPlaceholderPhone('+91 98765 43210'), false);
  assert.equal(isPlaceholderEmail('shop@mochi.example'), false);
  assert.equal(isPlaceholderText('12 Baker Street'), false);
  assert.equal(isPlaceholderPhone(''), true);
});

test('whatsappDigits strips formatting and adds the country code to 10-digit numbers', () => {
  assert.equal(whatsappDigits('+91 98765-43210'), '919876543210');
  assert.equal(whatsappDigits('98765 43210'), '919876543210');
});

test('buildWhatsAppUrl encodes the message and refuses placeholders', () => {
  const url = buildWhatsAppUrl('+91 98765 43210', 'Hi & bye\n2 x loaf = ₹440 <b>');
  assert.equal(
    url,
    'https://wa.me/919876543210?text=Hi%20%26%20bye%0A2%20x%20loaf%20%3D%20%E2%82%B9440%20%3Cb%3E',
  );
  assert.equal(buildWhatsAppUrl('+91 00000 00000', 'x'), null);
  assert.equal(buildWhatsAppUrl('', 'x'), null);
});

test('buildMailtoUrl and buildTelUrl', () => {
  assert.equal(
    buildMailtoUrl('a@b.example', 'Hi there', 'x&y'),
    'mailto:a@b.example?subject=Hi%20there&body=x%26y',
  );
  assert.equal(buildMailtoUrl('hello@example.invalid', 's', 'b'), null);
  assert.equal(buildTelUrl('+91 98765 43210'), 'tel:+919876543210');
  assert.equal(buildTelUrl('+91 00000 00000'), null);
});
