import {
  DELIVERY_FEE,
  DELIVERY_HOURS,
  DELIVERY_STATE,
  FREE_DELIVERY_THRESHOLD,
  MIN_ORDER,
  STORE_HOURS,
} from '../config.ts';
import { formatHourRange, formatRupees } from '../lib/format.ts';

export type MessageVars = Readonly<Record<string, string | number>>;

/** Tokens every message may use, all derived from src/config.ts. */
const CONFIG_VARS: MessageVars = {
  state: DELIVERY_STATE,
  freeThreshold: formatRupees(FREE_DELIVERY_THRESHOLD),
  deliveryFee: formatRupees(DELIVERY_FEE),
  minOrder: formatRupees(MIN_ORDER),
  deliveryHours: formatHourRange(DELIVERY_HOURS.from, DELIVERY_HOURS.to),
  storeHours: formatHourRange(STORE_HOURS.open, STORE_HOURS.close),
};

/**
 * Fills `{token}` placeholders in a message. Config tokens are always available; other tokens
 * come from `vars`. Unknown tokens are left visible so mistakes show up.
 * Pure and DOM-free so the build step (tools/) can reuse it.
 */
export function formatMessage(template: string, vars: MessageVars = {}): string {
  const all: MessageVars = { ...CONFIG_VARS, ...vars };
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = all[name];
    return value === undefined ? whole : String(value);
  });
}
