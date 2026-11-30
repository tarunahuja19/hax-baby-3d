// Visit memory: how many times this browser has seen the 404, so the second
// visit is a sunset and the third is a night. Stored ONLY on this device
// (localStorage), holds game state and never a URL (URLs can carry tokens or
// emails), and can be erased with the "Forget me" button.
//
// A visit only COUNTS after 30 s on the page or after the door is opened, so a
// quick reload does not skip ahead. For demos and judges, adding ?visit=2 or
// ?visit=3 to the missing URL previews that visit without changing the memory.

import { useEffect, useState } from "react";

export type TimeOfDay = "day" | "sunset" | "night";
export type Flags = Record<string, string | number | boolean>;
export type Memory = { visits: number; flags: Flags; lettersEver: string[] };

const KEY = "kk.memory.v1";
export const COUNT_AFTER_MS = 30_000;

export const emptyMemory = (): Memory => ({ visits: 0, flags: {}, lettersEver: [] });

/** Visit 1 is day, visit 2 sunset, visit 3 and later night. */
export const todFor = (visit: number): TimeOfDay => (visit >= 3 ? "night" : visit === 2 ? "sunset" : "day");

/** ?visit=1..3 in a query string, or null. */
export function visitOverride(search: string): number | null {
  const v = Number(new URLSearchParams(search).get("visit"));
  return Number.isInteger(v) && v >= 1 && v <= 3 ? v : null;
}

/** ?tod=day|sunset|night: the time of day picked on the error page, or null. (Unlike ?visit= it does not change the visit.) */
export function todOverride(search: string): TimeOfDay | null {
  const t = new URLSearchParams(search).get("tod");
  return t === "day" || t === "sunset" || t === "night" ? t : null;
}

/** Make anything read from storage safe: right types, small sizes. */
export function sanitizeMemory(raw: unknown): Memory {
  const m = emptyMemory();
  if (!raw || typeof raw !== "object") return m;
  const o = raw as Record<string, unknown>;
  const visits = Number(o.visits);
  if (Number.isInteger(visits) && visits > 0) m.visits = Math.min(visits, 999);
  if (o.flags && typeof o.flags === "object") {
    for (const [k, v] of Object.entries(o.flags as Record<string, unknown>).slice(0, 30)) {
      if (/^[a-z0-9_]{1,40}$/i.test(k) && (typeof v === "boolean" || typeof v === "number" || (typeof v === "string" && v.length <= 40))) {
        m.flags[k] = v;
      }
    }
  }
  if (Array.isArray(o.lettersEver)) m.lettersEver = o.lettersEver.filter((l): l is string => typeof l === "string" && /^[HOME]$/.test(l)).slice(0, 4);
  return m;
}

export function readMemory(): Memory {
  try {
    return sanitizeMemory(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return emptyMemory(); // private mode or blocked storage: behave like a first visit
  }
}

export function writeMemory(m: Memory) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* ignore */
  }
}

export function forgetMemory() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

// ---- this page load -------------------------------------------------------
let current: { visit: number; preview: boolean } | null = null;
let counted = false;

/** The visit number of THIS page load (fixed once read, so the sky does not change mid-visit). */
export function currentVisit(): number {
  if (!current) {
    const preview = visitOverride(window.location.search);
    current = { visit: preview ?? readMemory().visits + 1, preview: preview !== null };
  }
  return current.visit;
}

/** Count this visit, once per page load (never for ?visit= previews). */
export function markVisit() {
  if (counted) return;
  const visit = currentVisit();
  counted = true;
  if (current?.preview) return;
  const m = readMemory();
  writeMemory({ ...m, visits: Math.max(m.visits, visit) });
}

/** Remember a story fact such as "teased_mochi" (small flags only). */
export function rememberFlags(flags: Flags) {
  if (current?.preview) return;
  const m = readMemory();
  writeMemory({ ...m, flags: sanitizeMemory({ flags: { ...m.flags, ...flags } }).flags });
}

/** React: the visit of this page load. Starts as a first visit so server and client markup agree. */
export function useVisit(): { visit: number; tod: TimeOfDay } {
  const [visit, setVisit] = useState(1);
  const [picked, setPicked] = useState<TimeOfDay | null>(null);
  useEffect(() => {
    setVisit(currentVisit());
    setPicked(todOverride(window.location.search));
  }, []);
  return { visit, tod: picked ?? todFor(visit) };
}
