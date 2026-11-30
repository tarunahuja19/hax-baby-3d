// Toon look shared by every 3D thing: flat 3-step shading, palette colours, 2.5px ink outline.
import * as THREE from 'three';
import { mergeVertices } from '/vendor/three/addons/utils/BufferGeometryUtils.js';

export const C = {
  paper: 0xfff1cb, cream: 0xfbe3c4, apricot: 0xf8c9ba, ink: 0x592a35, wax: 0xb87579, crust: 0xd9965b,
  butter: 0xf3d68a, cocoa: 0x8a5a44, sage: 0xa8c09a, white: 0xfffaf0, kraft: 0xe2b27a, red: 0xc65a4f, blush: 0xf2a99a,
};

const ramp = new THREE.DataTexture(new Uint8Array([165, 165, 165, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

export const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra });

// Screen-space inverted hull: a constant-width ink line regardless of object scale.
export const outlineUniforms = { uRes: { value: new THREE.Vector2(1, 1) }, uWidth: { value: 2.5 } };
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { ...outlineUniforms, uColor: { value: new THREE.Color(C.ink) } },
  vertexShader: `uniform vec2 uRes; uniform float uWidth;
    void main() {
      vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      vec3 n = normalize(normalMatrix * normal);
      c.xy += normalize(n.xy + 1e-6) * uWidth * c.w * 2.0 / uRes;
      gl_Position = c;
    }`,
  fragmentShader: `uniform vec3 uColor; void main() { gl_FragColor = vec4(uColor, 1.0); }`,
  side: THREE.BackSide,
});

const hulls = new WeakMap();
function hullGeometry(geo) {
  if (hulls.has(geo)) return hulls.get(geo);
  let g = new THREE.BufferGeometry();
  const src = geo.getAttribute('position'), arr = new Float32Array(src.count * 3);
  for (let i = 0; i < src.count; i++) { arr[i * 3] = src.getX(i); arr[i * 3 + 1] = src.getY(i); arr[i * 3 + 2] = src.getZ(i); }
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  if (geo.index) g.setIndex(geo.index);
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  hulls.set(geo, g);
  return g;
}

export function outline(mesh) {
  const o = new THREE.Mesh(hullGeometry(mesh.geometry), outlineMat);
  o.raycast = () => {};
  o.userData.isOutline = true;
  mesh.add(o);
  return mesh;
}

// Add outlines to every mesh under an object (for loaded models).
export function outlineAll(root) {
  const meshes = [];
  root.traverse(o => { if (o.isMesh && !o.userData.isOutline) meshes.push(o); });
  meshes.forEach(outline);
  return root;
}

// Swap PBR materials of downloaded models for toon ones, keeping their palette-quantised texture.
export function toonify(root, line = true) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
    const glass = /glass/i.test(m.name);
    o.material = toon(glass ? C.white : 0xffffff, { map: m.map || null, transparent: glass, opacity: glass ? .55 : 1 });
  });
  return line ? outlineAll(root) : root; // small, finely modelled food turns black under thick outlines
}

// Mesh helper: geometry + toon colour + outline.
export function part(geo, color, { line = true, extra } = {}) {
  const m = new THREE.Mesh(geo, color?.isMaterial ? color : toon(color, extra));
  return line ? outline(m) : m;
}

// Uniformly scale an object so its height (or width) matches a target size, base at y=0.
export function fit(obj, size, axis = 'y') {
  const box = new THREE.Box3().setFromObject(obj), s = new THREE.Vector3();
  box.getSize(s);
  obj.scale.multiplyScalar(size / (s[axis] || 1));
  return obj;
}
