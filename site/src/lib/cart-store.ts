import {
  addLine,
  parseStoredLines,
  removeLine,
  setQuantity,
  type CartLine,
  type PriceLookup,
} from './cart.ts';
import { readStorage, writeStorage } from './storage.ts';

/** The browser-side cart: lines plus the order note, persisted in localStorage. */
const KEY = 'mochi.cart';
const MAX_NOTE = 300;

export interface CartState {
  readonly lines: readonly CartLine[];
  readonly note: string;
}

const EMPTY: CartState = { lines: [], note: '' };

function load(): CartState {
  const raw = readStorage(KEY);
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return EMPTY;
    const { lines, note } = data as Record<string, unknown>;
    return {
      lines: parseStoredLines(lines),
      note: typeof note === 'string' ? note.slice(0, MAX_NOTE) : '',
    };
  } catch {
    return EMPTY; // corrupted JSON: start with an empty cart
  }
}

let state: CartState = load();
const listeners = new Set<() => void>();
const notify = (): void => {
  for (const listener of listeners) listener();
};

function save(next: CartState): void {
  state = next;
  writeStorage(KEY, JSON.stringify(state));
}

export const getCart = (): CartState => state;

export function subscribeCart(listener: () => void): void {
  listeners.add(listener);
}

export function addToCart(line: CartLine): void {
  save({ ...state, lines: addLine(state.lines, line) });
  notify();
}

export function changeQuantity(target: { slug: string; sizeId: string }, qty: number): void {
  save({ ...state, lines: setQuantity(state.lines, target, qty) });
  notify();
}

export function removeFromCart(target: { slug: string; sizeId: string }): void {
  save({ ...state, lines: removeLine(state.lines, target) });
  notify();
}

/** Typing a note does not re-render anything, so this does not notify. */
export function setNote(note: string): void {
  save({ ...state, note: note.slice(0, MAX_NOTE) });
}

/** Drops lines for products or sizes that no longer exist (e.g. after the catalogue changed). */
export function pruneCart(lookup: PriceLookup): void {
  const kept = state.lines.filter((line) => lookup(line.slug, line.sizeId) !== undefined);
  if (kept.length !== state.lines.length) save({ ...state, lines: kept });
}

// Another tab changed the cart.
window.addEventListener('storage', (event) => {
  if (event.key === KEY) {
    state = load();
    notify();
  }
});
