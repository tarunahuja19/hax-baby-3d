// Solid things in the world: the visitor (and Mochi) cannot walk through them.
// Flat 2D shapes on the ground plane: boxes (houses, hedges) and circles (trees, lamps,
// props). The world registers them when it builds; the first-person controller asks
// resolve() every frame. No physics engine.

export type Collider =
  | { kind: "box"; x: number; z: number; hw: number; hd: number } // centre, half width (x), half depth (z)
  | { kind: "circle"; x: number; z: number; r: number };

let list: Collider[] = [];

export function setColliders(next: Collider[]) {
  list = next;
}

export const getColliders = () => list;

/** Push a circle (centre x,z, radius r) out of everything it overlaps. Sliding along walls falls out of this. */
export function resolve(x: number, z: number, r: number): { x: number; z: number } {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const c of list) {
      if (c.kind === "circle") {
        const dx = x - c.x;
        const dz = z - c.z;
        const min = c.r + r;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 0.0001;
          x = c.x + (dx / d) * min;
          z = c.z + (dz / d) * min;
          moved = true;
        }
      } else {
        // nearest point of the box to the circle's centre
        const nx = Math.max(c.x - c.hw, Math.min(x, c.x + c.hw));
        const nz = Math.max(c.z - c.hd, Math.min(z, c.z + c.hd));
        const dx = x - nx;
        const dz = z - nz;
        const d2 = dx * dx + dz * dz;
        if (d2 > 0) {
          if (d2 < r * r) {
            const d = Math.sqrt(d2);
            x = nx + (dx / d) * r;
            z = nz + (dz / d) * r;
            moved = true;
          }
        } else {
          // the centre is inside the box: leave by the shortest way
          const left = x - (c.x - c.hw);
          const right = c.x + c.hw - x;
          const near = z - (c.z - c.hd);
          const far = c.z + c.hd - z;
          const m = Math.min(left, right, near, far);
          if (m === left) x = c.x - c.hw - r;
          else if (m === right) x = c.x + c.hw + r;
          else if (m === near) z = c.z - c.hd - r;
          else z = c.z + c.hd + r;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return { x, z };
}
