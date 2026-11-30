import {
  DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
  MIN_ORDER,
  SERVICEABLE_PINCODES,
  WHATSAPP_NUMBER,
} from '../config.ts';
import { PRODUCTS_BY_SLUG, findSize, localized, priceOf } from '../data/products.ts';
import { computeTotals, priceLines } from '../lib/cart.ts';
import { getCart, pruneCart, subscribeCart } from '../lib/cart-store.ts';
import { buildWhatsAppUrl } from '../lib/contact.ts';
import { formatRupees } from '../lib/format.ts';
import { buildOrderMessage, type OrderLineLabel } from '../lib/order-message.ts';
import { checkPincode, normalizePincode } from '../lib/pincode.ts';
import { readStorage } from '../lib/storage.ts';
import { getLocale, onLocaleChange, t } from '../i18n/index.ts';
import type { MessageKey } from '../i18n/types.ts';
import { byId, h } from '../ui/dom.ts';
import { renderTotals } from '../ui/totals.ts';

/**
 * Order REQUEST (no payment). It validates, shows the cart summary and, if a WhatsApp number is
 * configured, opens WhatsApp with the order prefilled. Nothing is sent to a server.
 *
 * TODO(endpoint): when the owner picks a way to receive requests (a Vercel function, a form
 * service, an email relay), POST the details in `readRequest()` from `finish()`, and only then
 * show a message that says the shop has received the order. Until then every message below
 * says honestly that we have NOT received it.
 */
const RULES = { freeThreshold: FREE_DELIVERY_THRESHOLD, fee: DELIVERY_FEE, minOrder: MIN_ORDER };
const FIELDS = ['name', 'phone', 'address', 'pincode', 'slot'] as const;
type FieldName = (typeof FIELDS)[number];
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const PHONE_PATTERN = /^[6-9][0-9]{9}$/;
const ERROR_KEYS = {
  name: 'order.error.name',
  phone: 'order.error.phone',
  address: 'order.error.address',
  pincode: 'order.error.pincode',
  slot: 'order.error.slot',
} as const satisfies Record<FieldName, MessageKey>;

const root = byId('order-root', HTMLDivElement);
const emptyBox = byId('order-empty', HTMLDivElement);
const filledBox = byId('order-filled', HTMLDivElement);
const linesEl = byId('order-lines', HTMLUListElement);
const totalsEl = byId('order-totals', HTMLElement);
const form = byId('order-form', HTMLFormElement);
const summaryError = byId('order-summary-error', HTMLParagraphElement);
const status = byId('order-status', HTMLParagraphElement);
const noteField = byId('order-note', HTMLTextAreaElement);
const whatsappButton = document.querySelector<HTMLButtonElement>('[data-whatsapp]');

const controls = Object.fromEntries(
  FIELDS.map((name) => {
    const el = document.getElementById(`order-${name}`);
    if (!(
      el instanceof HTMLInputElement ||
      el instanceof HTMLSelectElement ||
      el instanceof HTMLTextAreaElement
    )) {
      throw new Error(`order page: #order-${name} is missing`);
    }
    return [name, el];
  }),
) as Record<FieldName, Control>;

type Problem = { field: FieldName; key: MessageKey } | { field: null; key: 'order.error.min' };
let problems: Problem[] = [];
let doneKey: MessageKey | null = null;

function lineData(): { lines: OrderLineLabel[]; totals: ReturnType<typeof computeTotals> } {
  const priced = priceLines(getCart().lines, priceOf);
  const lines = priced.flatMap((line) => {
    const product = PRODUCTS_BY_SLUG.get(line.slug);
    const size = product && findSize(product, line.sizeId);
    // The message is read by the shop, so it is always in English.
    return product && size
      ? [{ line, productName: product.name.en, sizeLabel: size.label.en }]
      : [];
  });
  return { lines, totals: computeTotals(priced, RULES) };
}

function validate(): Problem[] {
  const found: Problem[] = [];
  const bad = (field: FieldName, key: MessageKey = ERROR_KEYS[field]): void => {
    found.push({ field, key });
  };
  if (controls.name.value.trim() === '') bad('name');
  if (!PHONE_PATTERN.test(controls.phone.value.trim())) bad('phone');
  if (controls.address.value.trim().length < 6) bad('address');
  const pin = checkPincode(controls.pincode.value, SERVICEABLE_PINCODES);
  if (pin === 'invalid') bad('pincode');
  else if (pin === 'not-serviceable') bad('pincode', 'order.error.pincodeNo');
  if (controls.slot.value === '') bad('slot');
  if (!lineData().totals.meetsMinimum) found.push({ field: null, key: 'order.error.min' });
  return found;
}

function showProblems(): void {
  for (const name of FIELDS) {
    const problem = problems.find((p) => p.field === name);
    const message = byId(`order-${name}-error`, HTMLParagraphElement);
    controls[name].setAttribute('aria-invalid', String(problem !== undefined));
    message.hidden = problem === undefined;
    message.textContent = problem ? t(problem.key) : '';
  }
  const minProblem = problems.find((p) => p.field === null);
  const fieldProblems = problems.filter((p) => p.field !== null);
  summaryError.hidden = problems.length === 0;
  summaryError.textContent = minProblem
    ? t('order.error.min')
    : fieldProblems.length > 0
      ? t('order.error.summary')
      : '';
}

function showDone(): void {
  status.textContent = doneKey ? t(doneKey) : '';
}

function request(): {
  details: Parameters<typeof buildOrderMessage>[0];
  lines: OrderLineLabel[];
  totals: ReturnType<typeof computeTotals>;
} {
  const { lines, totals } = lineData();
  return {
    details: {
      name: controls.name.value.trim(),
      phone: controls.phone.value.trim(),
      address: controls.address.value.trim(),
      pincode: normalizePincode(controls.pincode.value),
      slot: controls.slot.value,
      note: noteField.value,
    },
    lines,
    totals,
  };
}

/** Validates; on success returns the prepared request, otherwise focuses the first problem. */
function prepare(): ReturnType<typeof request> | null {
  problems = validate();
  showProblems();
  const first = problems.find((p) => p.field !== null);
  if (first?.field) controls[first.field].focus();
  else if (problems.length > 0) summaryError.focus();
  if (problems.length > 0) {
    doneKey = null;
    showDone();
    return null;
  }
  return request();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!prepare()) return;
  doneKey = buildWhatsAppUrl(WHATSAPP_NUMBER, '') ? 'order.done.whatsapp' : 'order.done.local';
  showDone();
  status.focus();
});

whatsappButton?.addEventListener('click', () => {
  const prepared = prepare();
  if (!prepared) return;
  const text = buildOrderMessage(prepared.details, prepared.lines, prepared.totals);
  const url = buildWhatsAppUrl(WHATSAPP_NUMBER, text);
  if (!url) return;
  window.open(url, '_blank', 'noopener');
  doneKey = 'order.sent.whatsapp';
  showDone();
});

function render(): void {
  const priced = priceLines(getCart().lines, priceOf);
  root.hidden = false;
  emptyBox.hidden = priced.length > 0;
  filledBox.hidden = priced.length === 0;
  if (priced.length === 0) return;

  const language = getLocale().code;
  linesEl.replaceChildren(
    ...priced.flatMap((line) => {
      const product = PRODUCTS_BY_SLUG.get(line.slug);
      const size = product && findSize(product, line.sizeId);
      return product && size
        ? [
            h(
              'li',
              {},
              h(
                'span',
                {},
                `${line.qty} × ${localized(product.name, language)} (${localized(size.label, language)})`,
              ),
              h('span', {}, formatRupees(line.lineTotal)),
            ),
          ]
        : [];
    }),
  );
  renderTotals(totalsEl, computeTotals(priced, RULES));
  showProblems();
  showDone();
}

pruneCart(priceOf);
noteField.value = getCart().note;
const storedPin = readStorage('mochi.pincode');
if (storedPin) controls.pincode.value = storedPin;
subscribeCart(render);
onLocaleChange(render);
render();
