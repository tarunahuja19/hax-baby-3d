// Where the wildflowers grow (written by the meadow in Solid.tsx), so butterflies can land on them.
// A plain module list, read imperatively, like the rest of the world's shared state.

export type FlowerSpot = { x: number; y: number; z: number };

export const flowerSpots: FlowerSpot[] = [];

export function setFlowerSpots(list: FlowerSpot[]) {
  flowerSpots.length = 0;
  flowerSpots.push(...list);
}
