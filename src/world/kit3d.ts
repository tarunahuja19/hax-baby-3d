// A small model builder for the solid 3D world.
// Shapes carry a vertex colour, a baked ambient-occlusion tint (dark near the ground and under
// overhangs) and texture coordinates in metres, and are merged per MATERIAL, so a whole village
// of beveled stones, roof tiles, boards and leaves is a handful of draw calls:
//   plaster - limewashed walls           clay  - roof tiles        brick - chimneys, café base
//   wood    - boards, beams, doors       bark  - tree trunks       stone - paving, footings, rocks
//   metal   - lamps, knobs, gutters      paint - glossy painted metal (mailboxes)      trim - painted joinery
//   leaf    - cut-out leaf cards         foliage - stems, the dark inside of a crown
//   cloth   - bunting, awnings           glass - window panes       water - ponds

import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { leafTexture, paneTexture, surfaceMaps } from "../lib/three/surfaceTextures";
import type { SurfaceKind } from "../lib/three/surfaceTextures";

export const INK = "#4a2a35";

export type MatKey = "plaster" | "clay" | "brick" | "wood" | "bark" | "metal" | "paint" | "trim" | "stone" | "foliage" | "leaf" | "cloth" | "glass" | "water";
type Frame = { x: number; z: number; rot: number; y: number };
type Col = string | THREE.Color;
type Opts = {
  /** bevel radius; left out = a small natural bevel, 0 = a sharp box (for tiny parts) */
  round?: number;
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  list?: "body" | "glass";
  m?: MatKey;
  /** false = no darkening near the ground (paving) */
  ao?: boolean;
};

/** One shared clock for the breeze (seconds; stays 0 under reduced motion). */
export const wind = { value: 0 };

const lin = new THREE.Color();
const mtx = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const euler = new THREE.Euler();
const vecP = new THREE.Vector3();
const vecS = new THREE.Vector3();
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Phones get fewer leaves and plainer tiles (about half the triangles). */
const LIGHT = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/** Texture tiles per metre. */
const DENSITY: Partial<Record<MatKey, number>> = { plaster: 0.45, clay: 1.1, brick: 1.0, wood: 1.0, bark: 1.2, stone: 0.9 };

export class Kit3D {
  groups = new Map<MatKey, THREE.BufferGeometry[]>();
  frame: Frame = { x: 0, z: 0, rot: 0, y: 0 };
  /** The material used by shapes that do not name one. */
  current: MatKey = "plaster";
  private seed = 1;

  /** Everything added after this is placed relative to (x, z), lifted by y and turned by rot (front = local +z). */
  at(x: number, z: number, rot = 0, y = 0) {
    this.frame = { x, z, rot, y };
    return this;
  }

  /** Steady little random numbers (0..1) for variety between stones, tiles and leaves. */
  rnd() {
    this.seed = (Math.imul(this.seed ^ (this.seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0;
    let h = this.seed;
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }
  /** The same colour, a touch lighter or darker and warmer or cooler. */
  vary(color: Col, amount = 0.08): THREE.Color {
    return new THREE.Color(color).offsetHSL((this.rnd() - 0.5) * amount * 0.25, (this.rnd() - 0.5) * amount * 0.8, (this.rnd() - 0.5) * amount);
  }

  private list(m: MatKey) {
    let l = this.groups.get(m);
    if (!l) this.groups.set(m, (l = []));
    return l;
  }

  /** Add any geometry (its own frame: centred where it says it is). */
  put(geo: THREE.BufferGeometry, color: Col | null, lx: number, ly: number, lz: number, o: Opts = {}, m: MatKey = this.matOf(o)) {
    const keepNormals = geo.userData.smooth === true; // rounded shapes keep their own soft normals
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!keepNormals) g.computeVertexNormals();
    const pos = g.getAttribute("position");
    const n = pos.count;
    const uvs = new Float32Array(n * 2);
    const dens = DENSITY[m] ?? 0.5;

    // boards and trunks: the grain follows the longest side of each piece, and no two pieces match
    if (m === "wood" || m === "bark") {
      g.computeBoundingBox();
      const s = g.boundingBox!.getSize(new THREE.Vector3());
      const along = s.y >= s.x && s.y >= s.z ? 1 : s.x >= s.z ? 0 : 2;
      const ou = this.rnd();
      const ov = this.rnd();
      for (let i = 0; i < n; i++) {
        const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
        uvs[i * 2] = (along === 0 ? p[1] + p[2] : along === 1 ? p[0] + p[2] : p[0] + p[1]) * dens + ou;
        uvs[i * 2 + 1] = p[along] * dens + ov;
      }
    } else if (m === "glass") {
      g.computeBoundingBox();
      const b = g.boundingBox!;
      for (let i = 0; i < n; i++) {
        uvs[i * 2] = (pos.getX(i) - b.min.x) / (b.max.x - b.min.x || 1);
        uvs[i * 2 + 1] = (pos.getY(i) - b.min.y) / (b.max.y - b.min.y || 1);
      }
    }

    const f = this.frame;
    const cos = Math.cos(f.rot);
    const sin = Math.sin(f.rot);
    quat.setFromEuler(euler.set(o.rotX ?? 0, f.rot + (o.rotY ?? 0), o.rotZ ?? 0, "YXZ"));
    g.applyMatrix4(mtx.compose(vecP.set(f.x + lx * cos + lz * sin, ly + f.y, f.z - lx * sin + lz * cos), quat, vecS.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)));

    const nor = g.getAttribute("normal");
    const colors = new Float32Array(n * 3);
    const base = g.getAttribute("color");
    if (color) lin.set(color);
    const ao = o.ao !== false;
    for (let i = 0; i < n; i++) {
      let r = color ? lin.r : base.getX(i);
      let gg = color ? lin.g : base.getY(i);
      let b = color ? lin.b : base.getZ(i);
      if (ao) {
        // baked ambient occlusion: darker near the ground and on faces that look down (eaves, awnings)
        const k = (0.62 + 0.38 * smooth(0.0, 0.8, pos.getY(i) - f.y)) * (nor.getY(i) < -0.5 ? 0.6 : 1);
        r *= k;
        gg *= k;
        b *= k;
      }
      colors[i * 3] = r;
      colors[i * 3 + 1] = gg;
      colors[i * 3 + 2] = b;
    }
    if (m !== "wood" && m !== "bark" && m !== "glass") {
      // box projection in metres, one direction per triangle, so round shapes do not smear
      for (let t = 0; t < n; t += 3) {
        const ax = Math.abs(nor.getX(t) + nor.getX(t + 1) + nor.getX(t + 2));
        const ay = Math.abs(nor.getY(t) + nor.getY(t + 1) + nor.getY(t + 2));
        const az = Math.abs(nor.getZ(t) + nor.getZ(t + 1) + nor.getZ(t + 2));
        for (let i = t; i < t + 3 && i < n; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          uvs[i * 2] = (ay >= ax && ay >= az ? x : ax >= az ? z : x) * dens;
          uvs[i * 2 + 1] = (ay >= ax && ay >= az ? z : y) * dens;
        }
      }
    }
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.list(m).push(g);
  }

  private matOf(o: Opts): MatKey {
    return o.list === "glass" ? "glass" : o.m ?? this.current;
  }

  /** A box standing on y = by, centred on (lx, lz). Edges are softly beveled unless the part is tiny. */
  box(lx: number, by: number, lz: number, w: number, h: number, d: number, color: Col, o: Opts = {}) {
    const thin = Math.min(w, h, d);
    const m = this.matOf(o);
    const r = m === "glass" ? 0 : o.round ?? (thin < 0.045 ? 0 : Math.min(0.03, thin * 0.22));
    let geo: THREE.BufferGeometry;
    if (r > 0) {
      geo = bevelBox(w, h, d, Math.min(r, thin / 2.2));
      geo.userData.smooth = true;
    } else geo = new THREE.BoxGeometry(w, h, d);
    this.put(geo, color, lx, by + h / 2, lz, o, m);
  }

  /** A smooth cylinder (or a cone when rTop is 0) standing on y = by. */
  cyl(lx: number, by: number, lz: number, rTop: number, rBot: number, h: number, color: Col, seg = 12, o: Opts = {}) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, h, Math.max(seg, 5));
    geo.userData.smooth = seg >= 8;
    this.put(geo, color, lx, by + h / 2, lz, o);
  }

  /** A turned shape: a list of [radius, height] points spun around the middle. */
  lathe(lx: number, by: number, lz: number, profile: [number, number][], color: Col, seg = 14, o: Opts = {}) {
    const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    geo.userData.smooth = true;
    this.put(geo, color, lx, by, lz, o);
  }

  /** A soft ball centred at height cy. detail 0 = tiny. */
  ball(lx: number, cy: number, lz: number, r: number, color: Col, detail = 1, o: Opts = {}) {
    const geo = new THREE.IcosahedronGeometry(r, detail === 0 ? (r < 0.06 || LIGHT ? 0 : 1) : 3);
    geo.userData.smooth = true;
    this.put(geo, color, lx, cy, lz, o);
  }

  /** A field stone: a lumpy ball, flattened, never the same twice. */
  rock(lx: number, cy: number, lz: number, r: number, color: Col, o: Opts = {}) {
    let geo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 2);
    geo.deleteAttribute("normal");
    geo.deleteAttribute("uv");
    geo = mergeVertices(geo, 1e-3);
    const p = geo.getAttribute("position");
    const s = this.rnd() * 40;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const k = 1 + 0.16 * Math.sin(x * 2.3 + s) * Math.cos(z * 2.1 - s) + 0.1 * Math.sin(y * 4.1 + x * 3 + s) + 0.07 * Math.cos(z * 5.3 - y * 2 + s * 2);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    geo.computeVertexNormals();
    geo.userData.smooth = true;
    geo.scale(r, r * 0.68, r * 0.86);
    this.put(geo, this.vary(color, 0.1), lx, cy, lz, { rotY: this.rnd() * 6, m: "stone", ...o });
  }

  /** One paving stone: a lumpy rounded tile with a domed top and sloping edges (24 triangles). */
  cobble(lx: number, y: number, lz: number, w: number, d: number, h: number, color: Col) {
    const pos: number[] = [];
    const cut = 0.3 + this.rnd() * 0.1; // how much the corners are worn off
    const shape: [number, number][] = [[0.5, cut], [cut, 0.5], [-cut, 0.5], [-0.5, cut], [-0.5, -cut], [-cut, -0.5], [cut, -0.5], [0.5, -cut]];
    const ring = (k: number, yy: number) => shape.map(([x, z]) => [x * k * w, yy, z * k * d] as [number, number, number]);
    const jit = Array.from({ length: 8 }, () => 0.94 + this.rnd() * 0.1);
    const mk = (k: number, yy: number) => ring(k, yy).map((p, i) => [p[0] * jit[i], p[1], p[2] * jit[i]] as [number, number, number]);
    const a = mk(1, 0);
    const b = mk(0.84, h * 0.8);
    const top: [number, number, number] = [0, h, 0];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      pos.push(...a[i], ...b[i], ...b[j], ...a[i], ...b[j], ...a[j], ...b[i], ...top, ...b[j]);
    }
    let g: THREE.BufferGeometry = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g = mergeVertices(g, 1e-4);
    g.computeVertexNormals();
    g.userData.smooth = true;
    this.put(g, color, lx, y, lz, { m: "stone", ao: false });
  }

  /** A round bar through a list of points (ropes, rails, downpipes, branches). Points are in the current frame. */
  tube(points: [number, number, number][], r: number, color: Col, o: Opts = {}, seg = 12, radial = 6) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, seg, r, radial);
    geo.userData.smooth = true;
    this.put(geo, color, 0, 0, 0, o);
  }

  /**
   * Leaves: cut-out cards standing out from an (invisible) ball, lit as if the crown were one soft
   * round thing, dark inside and underneath and bright on top.
   */
  leaves(lx: number, cy: number, lz: number, rx: number, ry: number, rz: number, color: Col, count: number, size: number, core = true) {
    if (LIGHT) {
      count = Math.ceil(count * 0.5);
      size *= 1.3;
    }
    const f = this.frame;
    const cos = Math.cos(f.rot);
    const sin = Math.sin(f.rot);
    const X = f.x + lx * cos + lz * sin;
    const Z = f.z - lx * sin + lz * cos;
    const Y = cy + f.y;
    const baseC = new THREE.Color(color);
    if (core) this.ball(lx, cy, lz, 1, baseC.clone().multiplyScalar(0.28), 0, { m: "foliage", sx: rx * 0.64, sy: ry * 0.64, sz: rz * 0.64, ao: false });
    const pos = new Float32Array(count * 18);
    const nor = new Float32Array(count * 18);
    const col = new Float32Array(count * 18);
    const uv = new Float32Array(count * 12);
    const dir = new THREE.Vector3();
    const u = new THREE.Vector3();
    const v = new THREE.Vector3();
    const face = new THREE.Vector3();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // evenly over the ball (golden spiral) with a little disorder
      const t = (i + 0.5) / count;
      const phi = Math.acos(1 - 2 * t) + (this.rnd() - 0.5) * 0.3;
      const th = i * 2.399963 + (this.rnd() - 0.5) * 0.5;
      dir.set(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
      const depth = 0.72 + this.rnd() * 0.32;
      const px = X + dir.x * rx * depth;
      const py = Y + dir.y * ry * depth;
      const pz = Z + dir.z * rz * depth;
      face.set(dir.x + (this.rnd() - 0.5) * 1.1, dir.y + (this.rnd() - 0.5) * 1.1, dir.z + (this.rnd() - 0.5) * 1.1).normalize();
      u.set(this.rnd() - 0.5, this.rnd() - 0.5, this.rnd() - 0.5).cross(face).normalize();
      v.crossVectors(face, u);
      const s = size * (0.75 + this.rnd() * 0.5) * 0.5;
      const lift = 0.5 + 0.5 * dir.y;
      c.copy(baseC)
        .offsetHSL((this.rnd() - 0.5) * 0.035, 0, (this.rnd() - 0.5) * 0.07)
        .multiplyScalar((0.5 + 0.62 * lift) * (0.6 + 0.45 * ((depth - 0.72) / 0.32)));
      const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      corners.forEach(([a, b], k) => {
        const j = i * 18 + k * 3;
        pos[j] = px + (u.x * a + v.x * b) * s;
        pos[j + 1] = py + (u.y * a + v.y * b) * s;
        pos[j + 2] = pz + (u.z * a + v.z * b) * s;
        nor[j] = dir.x;
        nor[j + 1] = dir.y * 0.8 + 0.25;
        nor[j + 2] = dir.z;
        col[j] = c.r;
        col[j + 1] = c.g;
        col[j + 2] = c.b;
        uv[i * 12 + k * 2] = (a + 1) / 2;
        uv[i * 12 + k * 2 + 1] = (b + 1) / 2;
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.list("leaf").push(g);
  }

  /** A clipped hedge: a dark block inside, leaf cards all over the outside. */
  hedge(lx: number, lz: number, w: number, h: number, d: number, color: Col) {
    this.box(lx, 0, lz, w * 0.86, h * 0.92, d * 0.95, new THREE.Color(color).multiplyScalar(0.36), { m: "foliage", round: 0.08 });
    const n = Math.max(2, Math.round(d / 0.42));
    for (let i = 0; i < n; i++) this.leaves(lx, h * 0.5, lz + ((i + 0.5) / n - 0.5) * d, w * 0.62, h * 0.56, (d / n) * 0.72, color, 40, 0.3, false);
  }

  /** A gable roof of overlapping clay tiles on a boarded deck. Span w (local x), ridge along local z (length d). */
  roof(lx: number, by: number, lz: number, w: number, h: number, d: number, color: string, cap: string = color, o: Opts = {}) {
    const a = w / 2;
    const L = Math.hypot(a, h);
    const cs = a / L;
    const sn = h / L;
    const add = (geo: THREE.BufferGeometry, color2: Col, m: MatKey, opts: Opts = {}) => this.put(geo, color2, lx, by, lz, { rotY: o.rotY, ...opts }, m);

    // the gable wall under the roof (plaster like the house, set in from the overhang)
    const inset = Math.min(0.25, a * 0.2);
    const e = (h * inset) / a;
    const gw = w - inset * 2;
    const gd = d - 0.52;
    add(new THREE.BoxGeometry(gw, e, gd).translate(0, e / 2 - 0.01, 0), cap, "plaster");
    add(prism(gw, h - e, gd).translate(0, e - 0.02, 0), cap, "plaster");

    for (const side of [1, -1]) {
      // slope frame: X along the ridge, Y up the slope, Z away from the roof
      const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(cs, sn, 0), new THREE.Vector3(-sn, cs, 0));
      basis.setPosition(-a, 0, 0);
      const M = (side === 1 ? new THREE.Matrix4() : new THREE.Matrix4().makeRotationY(Math.PI)).multiply(basis);
      // the deck
      add(new THREE.BoxGeometry(d, L, 0.07).translate(0, L / 2, 0).applyMatrix4(M), "#8a6248", "wood");
      // rafter tails peeping out under the eaves
      const tails = Math.max(3, Math.round(d / 0.55));
      for (let i = 0; i < tails; i++) add(new THREE.BoxGeometry(0.07, 0.34, 0.1).translate(((i + 0.5) / tails - 0.5) * (d - 0.2), 0.15, -0.07).applyMatrix4(M), "#7a543d", "wood");
      // tiles, course by course from the eaves, each row half a tile along
      const rows = Math.max(4, Math.round(L / 0.2));
      const cols = Math.max(5, Math.round((d + 0.06) / 0.25));
      const tw = (d + 0.06) / cols;
      const th = L / rows;
      for (let r = 0; r < rows; r++) {
        const n = r % 2 ? cols + 1 : cols;
        for (let c = 0; c < n; c++) {
          const x = ((c + 0.5) / cols - 0.5) * (d + 0.06) - (r % 2 ? tw / 2 : 0);
          if (Math.abs(x) > d / 2 + 0.06) continue;
          const g = tile(tw * 0.97, th * 1.5);
          const tilt = 0.1 + (this.rnd() - 0.5) * 0.05;
          const T = new THREE.Matrix4()
            .makeTranslation(x, r * th - 0.05, 0.075)
            .multiply(new THREE.Matrix4().makeRotationX(-tilt))
            .multiply(new THREE.Matrix4().makeRotationZ((this.rnd() - 0.5) * 0.05));
          g.applyMatrix4(M.clone().multiply(T));
          add(g, this.vary(color, 0.09), "clay", { ao: false });
        }
      }
      // gutter along the eaves
      const gut = new THREE.CylinderGeometry(0.055, 0.055, d + 0.06, 8).rotateZ(Math.PI / 2).translate(0, -0.06, -0.01).applyMatrix4(M);
      gut.userData.smooth = true;
      add(gut, "#6d6670", "metal");
      // boards up the gable edges
      for (const zz of [-1, 1]) add(new THREE.BoxGeometry(0.06, L + 0.04, 0.2).translate((zz * d) / 2, L / 2, -0.04).applyMatrix4(M), "#f3e6cf", "trim");
    }
    // ridge tiles
    const rn = Math.max(4, Math.round(d / 0.34));
    for (let i = 0; i < rn; i++) {
      const g = new THREE.CylinderGeometry(0.1, 0.112, (d + 0.08) / rn + 0.03, 10).rotateX(Math.PI / 2).translate(0, h + 0.07, ((i + 0.5) / rn - 0.5) * (d + 0.08));
      g.userData.smooth = true;
      add(g, this.vary(color, 0.12), "clay", { ao: false });
    }
  }

  /** A pointed round roof with rings of tiles. */
  coneRoof(lx: number, by: number, lz: number, r: number, h: number, color: string) {
    const L = Math.hypot(r, h);
    this.cyl(lx, by, lz, 0, r * 0.97, h * 0.97, new THREE.Color(color).multiplyScalar(0.5), 28, { m: "clay", ao: false });
    this.cyl(lx, by - 0.06, lz, r, r * 0.96, 0.08, "#8a6248", 28, { m: "wood" });
    const rows = Math.max(5, Math.round(L / 0.2));
    const th = L / rows;
    for (let i = 0; i < rows; i++) {
      const rr = r * (1 - i / rows);
      const n = Math.max(5, Math.round((2 * Math.PI * rr) / 0.25));
      for (let c = 0; c < n; c++) {
        const a = ((c + (i % 2) * 0.5) / n) * Math.PI * 2;
        const g = tile(((2 * Math.PI * rr) / n) * 1.06, th * 1.5);
        g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0.05).multiply(new THREE.Matrix4().makeRotationX(-0.1 + (this.rnd() - 0.5) * 0.04)));
        // lean back along the cone, then turn around it
        g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.atan2(r, h)));
        g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, (h * i) / rows - 0.04, rr));
        g.applyMatrix4(new THREE.Matrix4().makeRotationY(a));
        this.put(g, this.vary(color, 0.09), lx, by, lz, { ao: false }, "clay");
      }
    }
  }

  /** A flat round patch on the ground. */
  disc(lx: number, y: number, lz: number, r: number, color: Col, seg = 28) {
    this.put(new THREE.CircleGeometry(r, seg), color, lx, y, lz, { rotX: -Math.PI / 2, ao: false }, this.current === "water" ? "water" : "stone");
  }

  /** A triangle of cloth in world space (flags, ribbons). */
  tri(a: [number, number, number], b: [number, number, number], c: [number, number, number], color: Col) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    this.put(g, color, 0, 0, 0, { ao: false }, "cloth");
  }

  /** Merge everything into one mesh per material. `glow` is how warmly the windows shine from inside. */
  finish(glassColor: string, glow: number): THREE.Group {
    const group = new THREE.Group();
    for (const [key, list] of this.groups) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, material(key, glassColor, glow));
      mesh.name = key;
      mesh.castShadow = key !== "glass" && key !== "water";
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

// ---------------------------------------------------------------------------- materials
type Solid = Exclude<MatKey, "glass" | "water" | "leaf">;
const LOOK: Record<Solid, { roughness: number; metalness: number; bump: number; tex?: SurfaceKind }> = {
  plaster: { roughness: 0.95, metalness: 0, bump: 0.5, tex: "plaster" },
  clay: { roughness: 0.85, metalness: 0, bump: 0.5, tex: "clay" },
  brick: { roughness: 0.95, metalness: 0, bump: 1.4, tex: "brick" },
  wood: { roughness: 0.8, metalness: 0, bump: 0.7, tex: "wood" },
  bark: { roughness: 1, metalness: 0, bump: 2.2, tex: "bark" },
  stone: { roughness: 0.95, metalness: 0, bump: 0.9, tex: "stone" },
  metal: { roughness: 0.42, metalness: 0.7, bump: 0 },
  paint: { roughness: 0.32, metalness: 0.05, bump: 0 },
  trim: { roughness: 0.62, metalness: 0, bump: 0.25, tex: "plaster" },
  foliage: { roughness: 0.9, metalness: 0, bump: 0 },
  cloth: { roughness: 0.95, metalness: 0, bump: 0 },
};

/** Leaves and flags move in the breeze: crowns the higher they are, flags the lower their tips. */
function addWind(mat: THREE.Material, sway: string, key: string, softNormals = false) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uWind;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n float sw = " + sway + ";\n transformed.x += sw;\n transformed.z += sw * 0.6;",
      );
    // cut-out leaves are lit like one soft round crown, whichever side of the card we see
    if (softNormals) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <normal_fragment_begin>",
        THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"),
      );
    }
  };
  mat.customProgramCacheKey = () => "wind-" + key;
}

function material(key: MatKey, glassColor: string, glow: number): THREE.Material {
  if (key === "glass") {
    const pane = paneTexture();
    return new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      map: pane,
      roughness: 0.12,
      metalness: 0,
      emissive: glassColor,
      emissiveMap: pane,
      emissiveIntensity: glow, // warm interior glow at sunset and night
      clearcoat: 1,
      clearcoatRoughness: 0.04,
    });
  }
  if (key === "water") return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05 });
  if (key === "leaf") {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: leafTexture(), alphaTest: 0.42, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
    addWind(mat, "(0.012 + smoothstep(0.8, 3.2, transformed.y) * 0.045) * sin(uWind * 1.7 + transformed.x * 0.9 + transformed.z * 0.7) + 0.012 * sin(uWind * 4.3 + transformed.x * 7.0 + transformed.y * 5.0)", "leaf", true);
    return mat;
  }
  const q = LOOK[key];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: q.roughness, metalness: q.metalness, side: key === "cloth" ? THREE.DoubleSide : THREE.FrontSide });
  if (key === "cloth") addWind(mat, "clamp((2.7 - transformed.y) * 3.0, 0.0, 1.0) * step(1.95, transformed.y) * 0.05 * sin(uWind * 1.9 + transformed.x * 0.9 + transformed.z * 0.7)", "cloth");
  if (q.tex) {
    const maps = surfaceMaps(q.tex);
    mat.map = maps.color;
    mat.bumpMap = maps.bump;
    mat.bumpScale = q.bump;
    mat.roughnessMap = maps.rough;
  }
  return mat;
}

/**
 * A box with soft edges in 44 triangles: every corner has one point per face, carrying that face's own
 * normal, so faces stay flat and the narrow strips between them shade as if they were round.
 */
function bevelBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const H = [w / 2, h / 2, d / 2];
  const pos = new Float32Array(44 * 9);
  const nor = new Float32Array(44 * 9);
  let n = 0;
  // the point of corner (sx, sy, sz) that lies on the face whose axis is a
  const put = (sg: number[], a: number) => {
    for (let i = 0; i < 3; i++) {
      pos[n + i] = sg[i] * (i === a ? H[i] : H[i] - r);
      nor[n + i] = i === a ? sg[i] : 0;
    }
    n += 3;
  };
  const tri = (p: [number[], number][], out: number[]) => {
    // keep the winding facing outward
    const v = p.map(([sg, a]) => [0, 1, 2].map((i) => sg[i] * (i === a ? H[i] : H[i] - r)));
    const e1 = [0, 1, 2].map((i) => v[1][i] - v[0][i]);
    const e2 = [0, 1, 2].map((i) => v[2][i] - v[0][i]);
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const flip = c[0] * out[0] + c[1] * out[1] + c[2] * out[2] < 0;
    for (const k of flip ? [0, 2, 1] : [0, 1, 2]) put(p[k][0], p[k][1]);
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3;
    const c = (a + 2) % 3;
    const at = (sa: number, sb: number, sc: number) => {
      const o = [0, 0, 0];
      o[a] = sa;
      o[b] = sb;
      o[c] = sc;
      return o;
    };
    for (const sa of S) {
      const out = at(sa, 0, 0);
      tri([[at(sa, -1, -1), a], [at(sa, 1, -1), a], [at(sa, 1, 1), a]], out);
      tri([[at(sa, -1, -1), a], [at(sa, 1, 1), a], [at(sa, -1, 1), a]], out);
      // the strip between this face and the next one
      for (const sb of S) {
        const o2 = at(sa, sb, 0);
        tri([[at(sa, sb, -1), a], [at(sa, sb, 1), a], [at(sa, sb, 1), b]], o2);
        tri([[at(sa, sb, -1), a], [at(sa, sb, 1), b], [at(sa, sb, -1), b]], o2);
      }
    }
  }
  for (const x of S) for (const y of S) for (const z of S) tri([[[x, y, z], 0], [[x, y, z], 1], [[x, y, z], 2]], [x, y, z]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return g;
}

const tiles = new Map<string, THREE.BufferGeometry>();
/** One clay tile: scalloped lower edge at y = 0, flat on z, thickness toward +z. */
function tile(w: number, h: number): THREE.BufferGeometry {
  const id = `${w.toFixed(3)}|${h.toFixed(3)}`;
  const hit = tiles.get(id);
  if (hit) return hit.clone();
  const s = new THREE.Shape();
  const r = w / 2;
  const drop = Math.min(r * 0.75, h * 0.4);
  s.moveTo(-r, h);
  s.lineTo(-r, drop);
  s.quadraticCurveTo(-r, 0, 0, 0);
  s.quadraticCurveTo(r, 0, r, drop);
  s.lineTo(r, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: LIGHT ? 1 : 3, steps: 1 });
  tiles.set(id, g);
  return g.clone();
}

/** Triangular prism, ridge along z, base on y = 0. */
function prism(w: number, h: number, d: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}
