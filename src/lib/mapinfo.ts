// What the map needs to know that is not a wall: the names on the houses (the pieces of the missing URL)
// and the sides they stand on. Written once by the world when it is laid out; read by the map.
export const mapInfo: { houses: { name: string; side: 1 | -1; z: number }[] } = { houses: [] };

export function setMapHouses(houses: { name: string; x: number; z: number }[]) {
  mapInfo.houses = houses.map((h) => ({ name: h.name, side: h.x > 0 ? 1 : -1, z: h.z }));
}
