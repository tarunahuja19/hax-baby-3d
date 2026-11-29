// The shape of one neighbourhood (made from the URL in Scene.tsx) and where its street lamps stand.

export type PaperLayout = {
  seed: number;
  scale: number; // houses shrink when the street gets long
  houses: { x: number; z: number; name?: string }[]; // name = the URL segment this house stands for
  lotZ: number;
  trees: { x: number; z: number; s: number }[];
};

/** Where the street lamps stand (alternating sides, every 4.5 m, never right at the lot). */
export function lampSpots(L: PaperLayout): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let z = 0.5, i = 0; z > L.lotZ + 2; z -= 4.5, i++) out.push({ x: i % 2 ? 2.1 : -2.1, z });
  return out.slice(0, 4);
}
