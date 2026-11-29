// A tiny low-poly builder for the solid 3D world.
// Shapes carry a flat vertex colour, a baked ambient-occlusion tint (dark near the ground and
// under overhangs) and box-projected UVs, and are merged per MATERIAL, so a whole village is
// a handful of draw calls:
//   plaster - painted walls            (rough, matte)
//   clay    - roof tiles, brick         (rough)
//   wood    - doors, benches, awnings   (satin)
//   metal   - knobs, bells              (shiny, needs the environment map)
//   stone   - cobbles, curbs, steps     (rough, bumpy)
//   foliage - tree crowns, bushes       (rough)
//   cloth   - bunting, ribbons          (double sided)
//   glass   - window panes              (glossy, warm inside at sunset and night)

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { surfaceMaps } from "../lib/three/surfaceTextures";
import type { SurfaceKind } from "../lib/three/surfaceTextures";

export const INK = "#4a2a35";

export type MatKey = "plaster" | "clay" | "wood" | "metal" | "stone" | "foliage" | "cloth" | "glass" | "water";
type Frame = { x: number; z: number; rot: number };
/** `t` is accepted for backwards compatibility (the old ink outline) and ignored. */
type Opts = { round?: number; rotY?: number; rotX?: number; rotZ?: number; sx?: number; sy?: number; sz?: number; t?: number | false; list?: "body" | "glass"; m?: MatKey };

/** One shared clock for the breeze (seconds; stays 0 under reduced motion). */
export const wind = { value: 0 };

const lin = new THREE.Color();
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Kit3D {
  groups = new Map<MatKey, THREE.BufferGeometry[]>();
  frame: Frame = { x: 0, z: 0, rot: 0 };
  /** The material used by shapes that do not name one. */
  current: MatKey = "plaster";

  /** Everything added after this is placed relative to (x, z) and turned by rot (front = local +z). */
  at(x: number, z: number, rot = 0) {
    this.frame = { x, z, rot };
    return this;
  }

  private list(m: MatKey) {
    let l = this.groups.get(m);
    if (!l) this.groups.set(m, (l = []));
    return l;
  }

  private put(geo: THREE.BufferGeometry, color: string | null, lx: number, ly: number, lz: number, o: Opts, m: MatKey, ao = true) {
    const smoothNormals = geo.userData.smooth === true; // rounded shapes keep their own soft normals
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!smoothNormals) g.computeVertexNormals(); // flat, faceted shading
    const f = this.frame;
    const cos = Math.cos(f.rot);
    const sin = Math.sin(f.rot);
    const mat = new THREE.Matrix4()
      .makeTranslation(f.x + lx * cos + lz * sin, ly, f.z - lx * sin + lz * cos)
      .multiply(new THREE.Matrix4().makeRotationY(f.rot + (o.rotY ?? 0)))
      .multiply(new THREE.Matrix4().makeRotationX(o.rotX ?? 0))
      .multiply(new THREE.Matrix4().makeRotationZ(o.rotZ ?? 0))
      .multiply(new THREE.Matrix4().makeScale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    g.applyMatrix4(mat);

    const pos = g.getAttribute("position");
    const nor = g.getAttribute("normal");
    const n = pos.count;
    const colors = new Float32Array(n * 3);
    const uvs = new Float32Array(n * 2);
    const base = g.getAttribute("color");
    if (color) lin.set(color);
    for (let i = 0; i < n; i++) {
      const y = pos.getY(i);
      let r = color ? lin.r : base.getX(i);
      let gg = color ? lin.g : base.getY(i);
      let b = color ? lin.b : base.getZ(i);
      if (ao) {
        // baked ambient occlusion: darker near the ground and on faces that look down (eaves, awnings)
        const ground = 0.6 + 0.4 * smooth(0.0, 0.9, y);
        const under = nor.getY(i) < -0.5 ? 0.62 : 1;
        const k = ground * under;
        r *= k;
        gg *= k;
        b *= k;
      }
      colors[i * 3] = r;
      colors[i * 3 + 1] = gg;
      colors[i * 3 + 2] = b;
      // box-projected UVs from the world position: no stretching, one texture tile per two metres
      const ax = Math.abs(nor.getX(i));
      const ay = Math.abs(nor.getY(i));
      const az = Math.abs(nor.getZ(i));
      const x = pos.getX(i);
      const z = pos.getZ(i);
      if (ay >= ax && ay >= az) {
        uvs[i * 2] = x * 0.5;
        uvs[i * 2 + 1] = z * 0.5;
      } else if (ax >= az) {
        uvs[i * 2] = z * 0.5;
        uvs[i * 2 + 1] = y * 0.5;
      } else {
        uvs[i * 2] = x * 0.5;
        uvs[i * 2 + 1] = y * 0.5;
      }
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.list(m).push(g);
  }

  private matOf(o: Opts): MatKey {
    return o.list === "glass" ? "glass" : o.m ?? this.current;
  }

  /** A box standing on y = by, centred on (lx, lz). */
  box(lx: number, by: number, lz: number, w: number, h: number, d: number, color: string, o: Opts = {}) {
    let geo: THREE.BufferGeometry;
    if (o.round && o.round > 0) {
      // soft, beveled edges (never wider than a third of the thinnest side)
      geo = new RoundedBoxGeometry(w, h, d, 2, Math.min(o.round, Math.min(w, h, d) / 3));
      geo.userData.smooth = true;
    } else geo = new THREE.BoxGeometry(w, h, d);
    this.put(geo, color, lx, by + h / 2, lz, o, this.matOf(o));
  }

  /** A cylinder (or a cone when rTop is 0) standing on y = by. */
  cyl(lx: number, by: number, lz: number, rTop: number, rBot: number, h: number, color: string, seg = 8, o: Opts = {}) {
    this.put(new THREE.CylinderGeometry(rTop, rBot, h, seg), color, lx, by + h / 2, lz, o, this.matOf(o));
  }

  /** A faceted ball centred at height cy. */
  ball(lx: number, cy: number, lz: number, r: number, color: string, detail = 1, o: Opts = {}) {
    this.put(new THREE.IcosahedronGeometry(r, detail), color, lx, cy, lz, o, this.matOf(o));
  }

  /** A gable roof: a triangular prism. Cross-section width w (local x), ridge runs along local z (length d). */
  roof(lx: number, by: number, lz: number, w: number, h: number, d: number, color: string, cap: string = color, o: Opts = {}) {
    this.put(prism(w, h, d, color, cap), null, lx, by, lz, o, o.m ?? "clay");
  }

  /** A flat round patch on the ground. */
  disc(lx: number, y: number, lz: number, r: number, color: string, seg = 14) {
    this.put(new THREE.CircleGeometry(r, seg), color, lx, y, lz, { rotX: -Math.PI / 2 }, this.current === "water" ? "water" : "stone", false);
  }

  /** A triangle of cloth in world space (flags, ribbons). */
  tri(a: [number, number, number], b: [number, number, number], c: [number, number, number], color: string) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    this.put(g, color, 0, 0, 0, {}, "cloth", false);
  }

  /** Merge everything into one mesh per material. `glow` is the colour inside the windows ("#000000" = none). */
  finish(glassColor: string, glow: number): THREE.Group {
    const group = new THREE.Group();
    for (const [key, list] of this.groups) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, material(key, glassColor, glow));
      mesh.name = key;
      mesh.castShadow = key !== "glass";
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

// ---------------------------------------------------------------------------- materials
const TEX: Partial<Record<MatKey, SurfaceKind>> = { plaster: "plaster", clay: "clay", wood: "wood", stone: "stone", foliage: "foliage" };

function material(key: MatKey, glassColor: string, glow: number): THREE.Material {
  if (key === "glass") {
    return new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      color: glassColor,
      roughness: 0.08,
      metalness: 0.12,
      emissive: glassColor,
      emissiveIntensity: glow, // warm interior glow at sunset and night
      clearcoat: 0.6,
    });
  }
  if (key === "water") return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05 });
  const p: Record<Exclude<MatKey, "glass" | "water">, { roughness: number; metalness: number; bump: number }> = {
    plaster: { roughness: 0.86, metalness: 0, bump: 0.35 },
    clay: { roughness: 0.78, metalness: 0, bump: 0.5 },
    wood: { roughness: 0.55, metalness: 0, bump: 0.4 },
    metal: { roughness: 0.22, metalness: 0.85, bump: 0 },
    stone: { roughness: 0.86, metalness: 0, bump: 0.8 },
    foliage: { roughness: 0.8, metalness: 0, bump: 0.5 },
    cloth: { roughness: 0.9, metalness: 0, bump: 0 },
  };
  const q = p[key];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: q.roughness, metalness: q.metalness, side: key === "cloth" ? THREE.DoubleSide : THREE.FrontSide });
  if (key === "foliage" || key === "cloth") {
    // a gentle breeze: crowns and flags sway more the higher they are (flags: the lower their tips)
    const sway = key === "foliage" ? "smoothstep(1.0, 3.2, transformed.y) * 0.05" : "clamp((2.7 - transformed.y) * 3.0, 0.0, 1.0) * 0.07";
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWind = wind;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uWind;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n float sw = " + sway + " * sin(uWind * 1.7 + transformed.x * 0.9 + transformed.z * 0.7);\n transformed.x += sw;\n transformed.z += sw * 0.6;",
        );
    };
    mat.customProgramCacheKey = () => "wind-" + key;
  }
  const kind = TEX[key];
  if (kind) {
    const maps = surfaceMaps(kind);
    mat.map = maps.color;
    mat.bumpMap = maps.bump;
    mat.bumpScale = q.bump;
    mat.roughnessMap = maps.rough;
  }
  return mat;
}

/** Triangular prism, ridge along z, base on y = 0. Slopes use `main`, the two gable ends use `cap`. */
function prism(w: number, h: number, d: number, main: string, cap: string): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const A: [number, number, number] = [-w / 2, 0, -d / 2];
  const B: [number, number, number] = [w / 2, 0, -d / 2];
  const C: [number, number, number] = [0, h, -d / 2];
  const A2: [number, number, number] = [-w / 2, 0, d / 2];
  const B2: [number, number, number] = [w / 2, 0, d / 2];
  const C2: [number, number, number] = [0, h, d / 2];
  const cm = new THREE.Color(main);
  const cc = new THREE.Color(cap);
  const tri = (a: number[], b: number[], c: number[], outward: [number, number, number], color: THREE.Color) => {
    const u = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const v = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const n = u.cross(v);
    const flip = n.x * outward[0] + n.y * outward[1] + n.z * outward[2] < 0;
    const order = flip ? [a, c, b] : [a, b, c];
    for (const p of order) {
      pos.push(p[0], p[1], p[2]);
      col.push(color.r, color.g, color.b);
    }
  };
  tri(A2, B2, C2, [0, 0, 1], cc); // front gable
  tri(A, B, C, [0, 0, -1], cc); // back gable
  tri(A, A2, C2, [-h, w / 2, 0], cm); // left slope (two triangles)
  tri(A, C2, C, [-h, w / 2, 0], cm);
  tri(B, B2, C2, [h, w / 2, 0], cm); // right slope
  tri(B, C2, C, [h, w / 2, 0], cm);
  tri(A, B, B2, [0, -1, 0], cm); // underside
  tri(A, B2, A2, [0, -1, 0], cm);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
}
