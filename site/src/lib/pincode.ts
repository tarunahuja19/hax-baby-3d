export type PincodeResult = 'invalid' | 'serviceable' | 'not-serviceable';

/** Indian PIN codes are six digits and never start with 0. */
export const PINCODE_PATTERN = /^[1-9][0-9]{5}$/;

/** Strips spaces and dashes people type ("110 001"). */
export function normalizePincode(input: string): string {
  return input.replace(/[\s-]/g, '');
}

export function isValidPincode(input: string): boolean {
  return PINCODE_PATTERN.test(normalizePincode(input));
}

export function checkPincode(input: string, serviceable: readonly string[]): PincodeResult {
  const pin = normalizePincode(input);
  if (!PINCODE_PATTERN.test(pin)) return 'invalid';
  return serviceable.includes(pin) ? 'serviceable' : 'not-serviceable';
}
