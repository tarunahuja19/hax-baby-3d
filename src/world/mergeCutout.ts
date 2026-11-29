import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Jemin's loadCutout() makes one Mesh per path per layer (dozens per piece).
// That is great for editing but too many draw calls for a phone. These helpers
// merge a cutout's meshes by material (a handful of draw calls per piece) and
// keep chosen layers (windows that go dark at night, the door seal) separate so
// they can still be recoloured or hidden.

type LayerInfo = { layer?: string; data?: Record<string, string> };

export function mergeCutout(
  group: THREE.Group,
  keep: (layer: string, data: Record<string, string>) => boolean = () => false,
): THREE.Group {
  group.updateMatrixWorld(true);
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const out = new THREE.Group();
  out.name = group.name;
  out.userData = { ...group.userData };

  for (const layer of group.children) {
    const info = layer.userData as LayerInfo;
    if (keep(info.layer ?? layer.name, info.data ?? {})) {
      out.add(layer.clone(true)); // shares geometry and material
      continue;
    }
    layer.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = (o.geometry as THREE.BufferGeometry).clone();
      g.applyMatrix4(o.matrixWorld);
      const list = byMat.get(o.material as THREE.Material) ?? [];
      list.push(g);
      byMat.set(o.material as THREE.Material, list);
    });
  }

  for (const [mat, geos] of byMat) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = "merged";
    out.add(mesh);
  }
  return out;
}

/** Many copies of one merged piece as ONE merged piece (same draw calls as a single copy). */
export function mergeInstances(src: THREE.Group, matrices: THREE.Matrix4[]): THREE.Group {
  const out = new THREE.Group();
  out.userData = { ...src.userData };
  for (const child of src.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    const geos = matrices.map((m) => (child.geometry as THREE.BufferGeometry).clone().applyMatrix4(m));
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (merged) out.add(new THREE.Mesh(merged, child.material));
  }
  return out;
}

/** A lightweight copy (geometry and materials are shared) placed in the world. */
export function cloneAt(
  src: THREE.Group,
  pos: [number, number, number],
  rotY = 0,
  scale = 1,
): THREE.Group {
  const g = src.clone(true);
  g.position.set(...pos);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  return g;
}

export const matrixAt = (x: number, y: number, z: number, rotY: number, scale: number) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
    new THREE.Vector3(scale, scale, scale),
  );
