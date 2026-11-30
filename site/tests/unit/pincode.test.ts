import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkPincode, isValidPincode, normalizePincode } from '../../src/lib/pincode.ts';

const list = ['110001', '110002'];

test('six digits not starting with zero are valid', () => {
  assert.equal(isValidPincode('110001'), true);
  assert.equal(isValidPincode('010001'), false);
  assert.equal(isValidPincode('11000'), false);
  assert.equal(isValidPincode('1100011'), false);
  assert.equal(isValidPincode('11000a'), false);
  assert.equal(isValidPincode(''), false);
});

test('spaces and dashes are forgiven', () => {
  assert.equal(normalizePincode(' 110 001 '), '110001');
  assert.equal(checkPincode('110-001', list), 'serviceable');
});

test('checkPincode distinguishes invalid, serviceable and not serviceable', () => {
  assert.equal(checkPincode('abc', list), 'invalid');
  assert.equal(checkPincode('110002', list), 'serviceable');
  assert.equal(checkPincode('560001', list), 'not-serviceable');
  assert.equal(checkPincode('110001', []), 'not-serviceable');
});
