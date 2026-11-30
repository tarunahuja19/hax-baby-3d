import { SERVICEABLE_PINCODES } from '../config.ts';
import { onLocaleChange, t } from '../i18n/index.ts';
import { readStorage, writeStorage } from '../lib/storage.ts';
import { checkPincode, normalizePincode, type PincodeResult } from '../lib/pincode.ts';

/**
 * Pincode check: the "Delivering to" bar in the header plus any `form[data-pincode-check]`
 * (cart, delivery page). All output is set with textContent. The last pincode is remembered.
 */
const KEY = 'mochi.pincode';

let current = '';
let lastResult: PincodeResult | null = null;
/** Result for `current` (the last well-formed pincode), used for the header label. */
let currentResult: PincodeResult | null = null;

function message(result: PincodeResult, pincode: string): string {
  if (result === 'invalid') return t('pin.invalid');
  return t(result === 'serviceable' ? 'pin.ok' : 'pin.no', { pincode });
}

function render(typed?: string): void {
  for (const input of document.querySelectorAll<HTMLInputElement>('[data-pin-input]')) {
    if (typed !== undefined) continue; // leave what the visitor typed so they can fix it
    if (document.activeElement !== input) input.value = current;
  }
  for (const out of document.querySelectorAll<HTMLElement>('[data-pin-result]')) {
    out.textContent = lastResult ? message(lastResult, current) : '';
    out.dataset['state'] = lastResult ?? '';
  }
  // The location chip: "Check delivery / Enter pincode" until a pincode is known, then
  // "Delivering to 110001 / Change" (or "No delivery to ..." when we do not serve it).
  for (const label of document.querySelectorAll<HTMLElement>('[data-pin-label]')) {
    label.textContent =
      current === ''
        ? t('pin.chip.check')
        : t(currentResult === 'serviceable' ? 'pin.chip.to' : 'pin.chip.no', { pincode: current });
    label.dataset['state'] = currentResult ?? '';
  }
  for (const sub of document.querySelectorAll<HTMLElement>('[data-pin-sub]')) {
    sub.textContent = t(current === '' ? 'pin.chip.enter' : 'pin.chip.change');
  }
}

function check(raw: string): void {
  const pin = normalizePincode(raw);
  const result = checkPincode(pin, SERVICEABLE_PINCODES);
  lastResult = result;
  // Only a well-formed pincode is remembered and shown in the header; typos are not.
  if (result !== 'invalid') {
    current = pin;
    currentResult = result;
    writeStorage(KEY, pin);
  }
  render(result === 'invalid' ? raw : undefined);
}

export function initPincode(): void {
  for (const form of document.querySelectorAll<HTMLFormElement>('form[data-pincode-check]')) {
    form.hidden = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = form.querySelector<HTMLInputElement>('[data-pin-input]');
      check(input?.value ?? '');
    });
  }

  // The header's location chips (one in the tools, one in the phone drawer) open one shared panel.
  const toggles = document.querySelectorAll<HTMLAnchorElement>('[data-pin-toggle]');
  const panel = document.querySelector<HTMLElement>('[data-pin-panel]');
  if (panel && toggles.length > 0) {
    const setOpen = (open: boolean, focusToggle = false): void => {
      panel.hidden = !open;
      for (const toggle of toggles) toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        document.dispatchEvent(new CustomEvent('mochi:close-nav'));
        panel.querySelector<HTMLInputElement>('[data-pin-input]')?.focus();
      } else if (focusToggle) {
        for (const toggle of toggles) if (toggle.offsetParent !== null) toggle.focus();
      }
    };
    for (const toggle of toggles) {
      toggle.addEventListener('click', (event) => {
        event.preventDefault(); // without JS the chip is a link to the delivery page
        setOpen(Boolean(panel.hidden));
      });
    }
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false, true);
    });
    // After a successful check, the panel stays open so the answer can be read; a link is not needed.
  }

  const stored = readStorage(KEY);
  if (stored && checkPincode(stored, SERVICEABLE_PINCODES) !== 'invalid') {
    current = stored;
    lastResult = checkPincode(stored, SERVICEABLE_PINCODES);
    currentResult = lastResult;
  }
  render();
  onLocaleChange(() => render());
}
