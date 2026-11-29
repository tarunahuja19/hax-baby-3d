/**
 * Example loader for the paper-diorama cutouts in /public/assets/world/*.svg.
 *
 * SVG contract (see design/STYLE.md + public/assets/world/index.md):
 *   <svg viewBox="0 0 W H" data-units-per-world="100" ...>
 *     <g data-layer="walls" data-z="1" fill="#f8c9ba" [data-part data-pivot data-axis data-night]>
 *       <path d="M..L..Z"/> ...
 *
 * Each <g data-layer> becomes a THREE.Group (name = layer) of extruded card-stock meshes,
 * pushed forward by data-z * zStep. The result is a THREE.Group whose origin sits at the
 * bottom-centre of the art (the base), standing upright in the XY plane, facing +Z.
 * For flat pieces (island-top, street-tile) rotate the returned group by -PI/2 about X.
 */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { createPencilTexture } from './pencilTexture';

export interface CutoutOptions {
  /** card thickness per layer, world units. Default 0.02. */
  depth?: number;
  /** z distance between data-z steps, world units. Default = depth (layers touch, no z-fighting). */
  zStep?: number;
  /** world units covered by one repeat of the pencil texture. Default 1. */
  grainSize?: number;
  /** optional toon gradient map (e.g. a 3-step DataTexture with NearestFilter). */
  gradientMap?: THREE.Texture | null;
  /** override the shared pencil texture. */
  pencil?: THREE.Texture | null;
  /** curveSegments for ExtrudeGeometry (paths are polylines, so low is fine). Default 1. */
  curveSegments?: number;
}

export interface CutoutLayerInfo {
  layer: string;
  z: number;
  fill: string;
  /** every data-* attribute of the <g>, e.g. part, pivot, axis, night, slot */
  data: Record<string, string>;
}

let sharedPencil: THREE.CanvasTexture | null = null;

/** One grain texture for the whole world (all cutouts share 100 SVG units = 1 world unit). */
export function getPencilTexture(): THREE.CanvasTexture {
  if (!sharedPencil) {
    sharedPencil = new THREE.CanvasTexture(createPencilTexture({ size: 256, seed: 404 }));
    sharedPencil.wrapS = sharedPencil.wrapT = THREE.RepeatWrapping;
    sharedPencil.colorSpace = THREE.SRGBColorSpace;
    sharedPencil.anisotropy = 4;
  }
  return sharedPencil;
}

/** How much more saturated the cutout fills are drawn than in the SVG (1 = as drawn). */
export const COLOR_BOOST = 1.8;

const materialCache = new Map<string, THREE.MeshToonMaterial>();

function materialFor(fill: string, map: THREE.Texture, gradientMap: THREE.Texture | null): THREE.MeshToonMaterial {
  const key = `${fill}|${map.uuid}|${gradientMap ? gradientMap.uuid : '-'}`;
  let m = materialCache.get(key);
  if (!m) {
    // bolder, more cartoon colour: push the saturation of every fill (in sRGB, so it looks even)
    const color = new THREE.Color(fill);
    const hsl = { h: 0, s: 0, l: 0 };
    color.getHSL(hsl, THREE.SRGBColorSpace);
    color.setHSL(hsl.h, Math.min(1, hsl.s * COLOR_BOOST), hsl.l, THREE.SRGBColorSpace);
    m = new THREE.MeshToonMaterial({ color, map, gradientMap });
    m.name = `cutout-${fill}`;
    materialCache.set(key, m);
  }
  return m;
}

function dataOf(el: Element): Record<string, string> {
  const out: Record<string, string> = {};
  for (const attr of Array.from(el.attributes)) {
    if (attr.name.startsWith('data-')) out[attr.name.slice(5)] = attr.value;
  }
  return out;
}

/** Parse SVG text (already fetched) into an extruded cutout group. */
export function buildCutout(svgText: string, opts: CutoutOptions = {}): THREE.Group {
  const depth = opts.depth ?? 0.02;
  const zStep = opts.zStep ?? depth;
  const grainSize = opts.grainSize ?? 1;
  const curveSegments = opts.curveSegments ?? 1;

  const data = new SVGLoader().parse(svgText);
  const svgRoot: Element = data.xml;
  const unitsPerWorld = Number(svgRoot.getAttribute('data-units-per-world') ?? '100') || 100;
  const vb = (svgRoot.getAttribute('viewBox') ?? '0 0 100 100').split(/[\s,]+/).map(Number);
  const [vbX, vbY, vbW, vbH] = vb;
  const s = 1 / unitsPerWorld;

  const pencil = opts.pencil ?? getPencilTexture();
  // ExtrudeGeometry UVs are in shape (SVG) units: one repeat per grainSize world units.
  pencil.repeat.set(1 / (grainSize * unitsPerWorld), 1 / (grainSize * unitsPerWorld));

  // y-down SVG -> y-up world. scale(s, -s, -s) keeps a positive determinant (winding stays
  // front-facing); the -z flip is undone by the +depth translate so each card spans [0, depth].
  const toWorld = new THREE.Matrix4().makeScale(s, -s, -s);
  const recentre = new THREE.Matrix4().makeTranslation(-(vbX + vbW / 2) * s, (vbY + vbH) * s, depth);

  const root = new THREE.Group();
  root.name = svgRoot.querySelector('title')?.textContent ?? 'cutout';
  root.userData = { ...dataOf(svgRoot), worldWidth: vbW * s, worldHeight: vbH * s };
  const layers = new Map<string, THREE.Group>();

  for (const path of data.paths) {
    const node = (path.userData?.node ?? null) as Element | null;
    const g = node?.closest('g[data-layer]');
    if (!g) continue;
    const name = g.getAttribute('data-layer') ?? 'layer';
    const z = parseInt(g.getAttribute('data-z') ?? '0', 10) || 0;
    const fill = g.getAttribute('fill') ?? '#ffffff';

    const key = `${name}@${z}`;
    let layerGroup = layers.get(key);
    if (!layerGroup) {
      layerGroup = new THREE.Group();
      layerGroup.name = name;
      layerGroup.position.z = z * zStep;
      const info: CutoutLayerInfo = { layer: name, z, fill, data: dataOf(g) };
      layerGroup.userData = info;
      layers.set(key, layerGroup);
      root.add(layerGroup);
    }

    for (const shape of path.toShapes()) {
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: depth / s,
        bevelEnabled: false,
        curveSegments,
      });
      geo.applyMatrix4(toWorld);
      geo.applyMatrix4(recentre);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, materialFor(fill, pencil, opts.gradientMap ?? null));
      mesh.name = name;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      layerGroup.add(mesh);
    }
  }
  return root;
}

/** fetch + build. `url` like "/assets/world/cafe-building.svg". */
export async function loadCutout(url: string, opts: CutoutOptions = {}): Promise<THREE.Group> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`loadCutout: ${url} -> HTTP ${res.status}`);
  return buildCutout(await res.text(), opts);
}

/** Recolour night-lit layers (e.g. every data-layer="window" carries data-night="#ffd98a"). */
export function applyNight(group: THREE.Object3D, on: boolean): void {
  group.traverse((o) => {
    const info = o.userData as Partial<CutoutLayerInfo>;
    const night = info?.data?.night;
    if (!night) return;
    for (const m of o.children) {
      if (!(m instanceof THREE.Mesh)) continue;
      // keep one night clone per mesh so the shared cached day material is never mutated
      const ud = m.userData as { dayMat?: THREE.Material; nightMat?: THREE.MeshToonMaterial };
      if (!ud.dayMat) {
        ud.dayMat = m.material as THREE.Material;
        ud.nightMat = (m.material as THREE.MeshToonMaterial).clone();
        ud.nightMat.color.set(night);
      }
      m.material = on ? ud.nightMat! : ud.dayMat;
    }
  });
}
