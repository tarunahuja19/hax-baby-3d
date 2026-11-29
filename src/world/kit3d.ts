// A tiny low-poly builder for the solid 3D world.
// Every shape is drawn with a flat vertex colour and (optionally) a thick ink outline made
// the classic way: the same shape slightly bigger, drawn inside-out in dark ink. Shapes are
// merged by kind, so a whole village is a handful of draw calls:
//   body  - toon-shaded, casts and receives shadows
//   hull  - the ink outlines
//   glass - window panes (warm at night)
//   cloth - flags and ribbons (double sided)

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const INK = "#4a2a35";
const OUTLINE = 0.05;

type Frame = { x: number; z: number; rot: number };
type Opts = { rotY?: number; rotX?: number; sx?: number; sy?: number; sz?: number; t?: number | false; list?: "body" | "glass" };

const lin = new THREE.Color();

export class Kit3D {
  body: THREE.BufferGeometry[] = [];
  hull: THREE.BufferGeometry[] = [];
  glass: THREE.BufferGeometry[] = [];
  cloth: THREE.BufferGeometry[] = [];
  frame: Frame = { x: 0, z: 0, rot: 0 };

  /** Everything added after this is placed relative to (x, z) and turned by rot (front = local +z). */
  at(x: number, z: number, rot = 0) {
    this.frame = { x, z, rot };
    return this;
  }

  private put(geo: THREE.BufferGeometry, color: string | null, lx: number, ly: number, lz: number, o: Opts, list: THREE.BufferGeometry[]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.getAttribute("color")) g.computeVertexNormals(); // flat, faceted shading
    g.deleteAttribute("uv");
    const f = this.frame;
    const cos = Math.cos(f.rot);
    const sin = Math.sin(f.rot);
    const m = new THREE.Matrix4()
      .makeTranslation(f.x + lx * cos + lz * sin, ly, f.z - lx * sin + lz * cos)
      .multiply(new THREE.Matrix4().makeRotationY(f.rot + (o.rotY ?? 0)))
      .multiply(new THREE.Matrix4().makeRotationX(o.rotX ?? 0))
      .multiply(new THREE.Matrix4().makeScale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    g.applyMatrix4(m);
    if (color) {
      lin.set(color);
      const n = g.getAttribute("position").count;
      const c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        c[i * 3] = lin.r;
        c[i * 3 + 1] = lin.g;
        c[i * 3 + 2] = lin.b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    }
    list.push(g);
  }

  private shape(make: (grow: number) => THREE.BufferGeometry, color: string, lx: number, cy: number, lz: number, o: Opts) {
    const t = o.t === undefined ? OUTLINE : o.t;
    this.put(make(0), color, lx, cy, lz, o, o.list === "glass" ? this.glass : this.body);
    if (t) this.put(make(t), INK, lx, cy, lz, o, this.hull);
  }

  /** A box standing on y = by, centred on (lx, lz). */
  box(lx: number, by: number, lz: number, w: number, h: number, d: number, color: string, o: Opts = {}) {
    this.shape((g) => new THREE.BoxGeometry(w + 2 * g, h + 2 * g, d + 2 * g), color, lx, by + h / 2, lz, o);
  }

  /** A cylinder (or a cone when rTop is 0) standing on y = by. */
  cyl(lx: number, by: number, lz: number, rTop: number, rBot: number, h: number, color: string, seg = 8, o: Opts = {}) {
    this.shape((g) => new THREE.CylinderGeometry(rTop + (rTop > 0 || g ? g : 0), rBot + g, h + 2 * g, seg), color, lx, by + h / 2, lz, o);
  }

  /** A faceted ball centred at height cy. */
  ball(lx: number, cy: number, lz: number, r: number, color: string, detail = 1, o: Opts = {}) {
    this.shape((g) => new THREE.IcosahedronGeometry(r + g, detail), color, lx, cy, lz, o);
  }

  /** A gable roof: a triangular prism. Cross-section width w (local x), ridge runs along local z (length d). */
  roof(lx: number, by: number, lz: number, w: number, h: number, d: number, color: string, cap: string = color, o: Opts = {}) {
    const t = o.t === undefined ? OUTLINE : o.t;
    this.put(prism(w, h, d, color, cap), null, lx, by, lz, o, this.body);
    if (t) this.put(prism(w + 2 * t, h + 1.6 * t, d + 2 * t, INK, INK), null, lx, by - t * 0.5, lz, o, this.hull);
  }

  /** A flat round patch on the ground. */
  disc(lx: number, y: number, lz: number, r: number, color: string, seg = 14) {
    this.put(new THREE.CircleGeometry(r, seg), color, lx, y, lz, { rotX: -Math.PI / 2 }, this.body);
  }

  /** A triangle of cloth in world space (flags, ribbons). */
  tri(a: [number, number, number], b: [number, number, number], c: [number, number, number], color: string) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    g.computeVertexNormals();
    lin.set(color);
    g.setAttribute("color", new THREE.Float32BufferAttribute([lin.r, lin.g, lin.b, lin.r, lin.g, lin.b, lin.r, lin.g, lin.b], 3));
    this.cloth.push(g);
  }

  /** Merge everything into a group of at most four meshes. */
  finish(ramp: THREE.Texture, glassColor: string): THREE.Group {
    const group = new THREE.Group();
    const add = (list: THREE.BufferGeometry[], make: (g: THREE.BufferGeometry) => THREE.Mesh) => {
      if (!list.length) return;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (merged) group.add(make(merged));
    };
    add(this.body, (g) => {
      const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }));
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    });
    add(this.hull, (g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })));
    add(this.glass, (g) => {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: glassColor }));
      m.name = "glass";
      return m;
    });
    add(this.cloth, (g) => {
      const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide }));
      m.castShadow = true;
      return m;
    });
    return group;
  }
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
  g.computeVertexNormals();
  return g;
}
