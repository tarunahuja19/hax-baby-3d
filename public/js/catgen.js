// One adopted cat per broken URL. Same URL -> same cat, forever.
import { C } from './toon.js';

export function hash(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const weighted = (r, entries) => { const sum = entries.reduce((s, e) => s + e[1], 0); let x = r() * sum; for (const [v, w] of entries) if ((x -= w) < 0) return v; return entries[0][0]; };

export const FURS = [
  { name: 'cream', fur: 0xf6dcb4, stripe: 0xd9a86c },
  { name: 'white', fur: 0xfffaf0, stripe: 0xd9cbbd },
  { name: 'ginger', fur: 0xe39a5a, stripe: 0xb8653a },
  { name: 'caramel', fur: 0xc98e5e, stripe: 0x8a5a44 },
  { name: 'cocoa', fur: 0x8a5a44, stripe: 0x5e3a2e },
  { name: 'grey', fur: 0xb7aca6, stripe: 0x7f736e },
  { name: 'blue-grey', fur: 0x9aa3ad, stripe: 0x6c7480 },
  { name: 'charcoal', fur: 0x55474a, stripe: 0x3a3033 },
];
const NAMES = ['Biscuit', 'Noodle', 'Tofu', 'Mango', 'Pudding', 'Dumpling', 'Ladoo', 'Peanut', 'Kulfi', 'Waffle', 'Sesame', 'Momo', 'Toast', 'Jalebi', 'Yuzu'];
const HOMES = [
  { id: 'sunny window', wall: C.butter, floor: C.apricot, line: 'The new sofa gets sun from two to four, and I have claimed all of it.' },
  { id: 'cushion fort', wall: C.apricot, floor: C.cream, line: 'My new human built me a cushion fort. I live in it now. I am the queen of it.' },
  { id: 'bookshelf', wall: C.sage, floor: C.cream, line: 'There is a bookshelf here with exactly one cat-sized gap. It was meant to be.' },
  { id: 'balcony garden', wall: 0xcfe0c4, floor: C.butter, line: 'We have a balcony with mint and pigeons. I watch the pigeons. They watch me back.' },
];

// "/deep/missing/route" -> "Route", "/adopt/biscuit" -> "Biscuit", "/123" -> a seeded name.
export function nameFromPath(pathname, r) {
  const segs = pathname.split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } })
    .map(s => s.replace(/\.(html?|php|aspx?)$/i, '')).filter(Boolean);
  const words = (segs.pop() || '').split(/[-_.\s+]+/).filter(w => /^[a-z]{2,14}$/i.test(w));
  const w = words.pop();
  return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : pick(r, NAMES);
}

export function catFromPath(pathname) {
  const key = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const seed = hash(key), r = rng(seed);
  for (let i = 0; i < 8; i++) r();
  const name = nameFromPath(pathname, r);
  const pattern = weighted(r, [['solid', 2], ['tabby', 3], ['tuxedo', 2], ['calico', 1], ['spots', 1]]);
  let fur = pick(r, FURS);
  if (pattern === 'calico') fur = FURS[1];
  if (pattern === 'tuxedo' && ['white', 'cream'].includes(fur.name)) fur = FURS[7];
  const calico = pick(r, [[0xe39a5a, 0x55474a], [0xc98e5e, 0x8a5a44], [0xf3c38a, 0x9aa3ad]]);
  const traits = {
    pattern, furName: fur.name, fur: fur.fur,
    fur2: pattern === 'tuxedo' ? 0xfffaf0 : pattern === 'calico' ? calico[0] : fur.stripe,
    fur3: calico[1],
    body: pick(r, ['round', 'slim', 'loaf']), ears: pick(r, ['pointy', 'round', 'folded']),
    tail: pick(r, ['curl', 'straight', 'fluffy']), acc: pick(r, ['none', 'bow', 'scarf', 'bell', 'hat']),
    eyes: weighted(r, [['open', 3], ['happy', 1]]), seedA: r() * 6.28, seedB: r() * 6.28,
  };
  const pronoun = r() < .5 ? { sub: 'she', obj: 'her', pos: 'her' } : { sub: 'he', obj: 'him', pos: 'his' };
  const home = pick(r, HOMES);
  return { key, seed, name, pronoun, traits, home };
}

export const MOCHI = { fur: 0xfff6e6, fur2: 0xfff6e6, fur3: 0xfff6e6, earR: 0xe39a5a, pattern: 'solid', body: 'round', ears: 'pointy', tail: 'curl', acc: 'cap', eyes: 'open' };

export function describe(t) {
  const acc = { none: '', bow: ' with a red bow', scarf: ' in a little sage scarf', bell: ' with a bell collar', hat: ' in a tiny hat' }[t.acc];
  const pat = { solid: '', tabby: ' tabby', tuxedo: ' tuxedo', calico: ' calico', spots: ' spotty' }[t.pattern];
  return `a ${t.pattern === 'calico' ? '' : t.furName}${pat} cat${acc}`.replace(/\s+/g, ' ');
}
