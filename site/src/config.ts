/**
 * Site-wide constants: the single place the owner edits to make the shop real.
 * Everything marked TODO(owner) is a PLACEHOLDER. Copy and build tooling read from here, and the
 * UI hides any contact route whose value is still a placeholder (see src/lib/contact.ts).
 */

export const SITE_NAME = "Mochi's Bakery";

/**
 * The one state we deliver to. TODO(owner): the real state has not been chosen yet, so this is
 * a visible placeholder. Copy refers to it with the `{state}` token (src/i18n/format.ts).
 */
export const DELIVERY_STATE = '<STATE>';

// ---- ordering rules (rupees) ----
/** Orders at or above this subtotal get free delivery. TODO(owner): confirm. */
export const FREE_DELIVERY_THRESHOLD = 500;
/** Delivery fee below the free-delivery threshold. TODO(owner): confirm. */
export const DELIVERY_FEE = 40;
/** Smallest subtotal we accept. TODO(owner): confirm. */
export const MIN_ORDER = 150;

// ---- hours (24-hour clock, whole hours) ----
/** Mochi's one delivery run each morning; also the choices in the order form's slot picker. */
export const DELIVERY_HOURS = { from: 7, to: 10 } as const;
/** Shop opening hours. The copy says "closed on Mondays": change both if that changes. */
export const STORE_HOURS = { open: 7, close: 19 } as const;

/**
 * Pincodes we deliver to. TODO(owner): PLACEHOLDER SAMPLE. Replace with the real list for
 * {DELIVERY_STATE}; until you do, the pincode check answers for these sample codes only.
 */
export const SERVICEABLE_PINCODES: readonly string[] = ['110001', '110002', '110003', '110004'];

// ---- contact (placeholders: the UI hides a route while its value is a placeholder) ----
/** TODO(owner): WhatsApp number with country code, e.g. '+91 98765 43210'. */
export const WHATSAPP_NUMBER = '+91 00000 00000';
/** TODO(owner): shop phone number, e.g. '+91 98765 43210'. */
export const PHONE = '+91 00000 00000';
/** TODO(owner): shop email address. A `.invalid` address counts as a placeholder. */
export const EMAIL = 'hello@example.invalid';
/** TODO(owner): street address. 'TODO' anywhere in the value counts as a placeholder. */
export const STORE_ADDRESS = 'TODO: shop address';
