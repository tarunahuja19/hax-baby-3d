/** Pure cart logic: no DOM, no storage, no config imports, so plain node can test it. */

export const MAX_LINE_QUANTITY = 20;

export interface CartLine {
  readonly slug: string;
  readonly sizeId: string;
  readonly qty: number;
}

export interface PricedLine extends CartLine {
  readonly unitPrice: number;
  readonly lineTotal: number;
}

export interface DeliveryRules {
  readonly freeThreshold: number;
  readonly fee: number;
  readonly minOrder: number;
}

export interface Totals {
  readonly subtotal: number;
  readonly deliveryFee: number;
  readonly total: number;
  readonly freeDelivery: boolean;
  /** Rupees still needed for free delivery; 0 when already free or the cart is empty. */
  readonly awayFromFree: number;
  readonly meetsMinimum: boolean;
  readonly minShortfall: number;
}

export type PriceLookup = (slug: string, sizeId: string) => number | undefined;

const clampQty = (qty: number): number => Math.min(MAX_LINE_QUANTITY, Math.max(0, Math.floor(qty)));
const sameLine = (a: CartLine, b: { slug: string; sizeId: string }): boolean =>
  a.slug === b.slug && a.sizeId === b.sizeId;

/** Adds to an existing line of the same product and size, or starts a new one. */
export function addLine(lines: readonly CartLine[], line: CartLine): CartLine[] {
  const qty = clampQty(line.qty);
  if (qty === 0) return [...lines];
  if (!lines.some((l) => sameLine(l, line))) return [...lines, { ...line, qty }];
  return lines.map((l) => (sameLine(l, line) ? { ...l, qty: clampQty(l.qty + qty) } : l));
}

/** Sets an exact quantity; zero or less removes the line. */
export function setQuantity(
  lines: readonly CartLine[],
  target: { slug: string; sizeId: string },
  qty: number,
): CartLine[] {
  const next = clampQty(qty);
  if (next === 0) return removeLine(lines, target);
  return lines.map((l) => (sameLine(l, target) ? { ...l, qty: next } : l));
}

export function removeLine(
  lines: readonly CartLine[],
  target: { slug: string; sizeId: string },
): CartLine[] {
  return lines.filter((l) => !sameLine(l, target));
}

export function itemCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}

/** Attaches prices; lines whose product or size no longer exists are dropped. */
export function priceLines(lines: readonly CartLine[], lookup: PriceLookup): PricedLine[] {
  return lines.flatMap((line) => {
    const unitPrice = lookup(line.slug, line.sizeId);
    return unitPrice === undefined ? [] : [{ ...line, unitPrice, lineTotal: unitPrice * line.qty }];
  });
}

export function computeTotals(lines: readonly PricedLine[], rules: DeliveryRules): Totals {
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const empty = subtotal === 0;
  const freeDelivery = !empty && subtotal >= rules.freeThreshold;
  const deliveryFee = empty || freeDelivery ? 0 : rules.fee;
  return {
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    freeDelivery,
    awayFromFree: empty || freeDelivery ? 0 : rules.freeThreshold - subtotal,
    meetsMinimum: subtotal >= rules.minOrder,
    minShortfall: Math.max(0, rules.minOrder - subtotal),
  };
}

/** Defensive parse of whatever localStorage gave us: anything malformed is ignored. */
export function parseStoredLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  let lines: CartLine[] = [];
  for (const item of raw as unknown[]) {
    if (typeof item !== 'object' || item === null) continue;
    const { slug, sizeId, qty } = item as Record<string, unknown>;
    if (typeof slug !== 'string' || typeof sizeId !== 'string' || typeof qty !== 'number') continue;
    if (!Number.isFinite(qty)) continue;
    lines = addLine(lines, { slug, sizeId, qty });
  }
  return lines;
}
