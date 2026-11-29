// Procedural toon cat: big head, small body, dot eyes. Used for Postmaster Mochi and every generated cat.
import * as THREE from 'three';
import { C, toon, part, outline } from './toon.js';

const SPH = new THREE.SphereGeometry(1, 32, 22);
const lerp = (a, b, t) => a + (b - a) * t;

// Fur pattern drawn in the fragment shader from object-space position (unit-sphere coordinates).
function furMaterial(t, partId) {
  const m = toon(t.fur);
  m.userData.uniforms = {
    uPat: { value: ['solid', 'tabby', 'tuxedo', 'calico', 'spots'].indexOf(t.pattern) },
    uC2: { value: new THREE.Color(t.fur2) }, uC3: { value: new THREE.Color(t.fur3) },
    uPart: { value: partId }, uSeed: { value: new THREE.Vector2(t.seedA || 0, t.seedB || 0) },
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.uniforms);
    sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = `varying vec3 vObj; uniform int uPat; uniform int uPart; uniform vec3 uC2; uniform vec3 uC3; uniform vec2 uSeed;
      vec3 furPattern(vec3 base) {
        vec3 p = vObj;
        if (uPat == 1) { // tabby
          float s = uPart == 1 ? (p.y > .25 ? sin(p.x * 22.0) : -1.0) : sin(p.y * 13.0 + sin(p.x * 5.0 + uSeed.x) * 1.4);
          return s > .45 ? uC2 : base;
        }
        if (uPat == 2) { // tuxedo
          bool w = uPart == 0 ? (p.z > .45 && p.y < .55) : uPart == 1 ? (p.y < -.05 && p.z > .45) : (p.y > .9);
          return w ? uC2 : base;
        }
        if (uPat == 3) { // calico
          float n = sin(p.x * 3.1 + p.y * 2.3 + uSeed.x) * sin(p.z * 2.7 - p.y * 1.9 + uSeed.y);
          return n > .28 ? uC2 : (n < -.32 ? uC3 : base);
        }
        if (uPat == 4) { // spots
          float n = sin(p.x * 8.0 + uSeed.x) * sin(p.y * 8.0 + 1.3) * sin(p.z * 8.0 + uSeed.y);
          return n > .3 ? uC2 : base;
        }
        return base;
      }\n` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = furPattern(diffuseColor.rgb);');
  };
  m.customProgramCacheKey = () => 'fur';
  return m;
}

function sphere(mat, sx, sy, sz, line = true) {
  const m = part(SPH, mat, { line });
  m.scale.set(sx, sy, sz);
  return m;
}

function accessory(kind, g, neckY, headR) {
  const a = new THREE.Group();
  if (kind === 'bow') {
    const c = toon(C.red);
    const l = part(new THREE.ConeGeometry(.035, .06, 12), c); l.rotation.z = Math.PI / 2; l.position.x = -.03;
    const r = part(new THREE.ConeGeometry(.035, .06, 12), c); r.rotation.z = -Math.PI / 2; r.position.x = .03;
    const k = sphere(c, .018, .018, .018); a.add(l, r, k); a.position.set(0, neckY, .12);
  } else if (kind === 'scarf') {
    const c = toon(C.sage);
    const ring = part(new THREE.TorusGeometry(.105, .03, 10, 28), c); ring.rotation.x = Math.PI / 2;
    const tail = part(new THREE.BoxGeometry(.05, .1, .02), c); tail.position.set(.06, -.06, .1); tail.rotation.z = .3;
    a.add(ring, tail); a.position.y = neckY;
  } else if (kind === 'bell') {
    const ring = part(new THREE.TorusGeometry(.1, .014, 8, 28), C.red); ring.rotation.x = Math.PI / 2;
    const bell = sphere(toon(C.butter), .025, .025, .025); bell.position.set(0, -.025, .105);
    a.add(ring, bell); a.position.y = neckY;
  } else if (kind === 'hat') {
    const brim = part(new THREE.CylinderGeometry(.07, .07, .012, 24), C.cocoa);
    const top = part(new THREE.CylinderGeometry(.045, .05, .06, 24), C.cocoa); top.position.y = .035;
    const band = part(new THREE.CylinderGeometry(.051, .051, .015, 24), C.red, { line: false }); band.position.y = .015;
    a.add(brim, top, band); a.position.set(.03, headR * .88, 0); a.rotation.z = -.25;
    a.userData.onHead = true;
  } else if (kind === 'cap') { // Postmaster Mochi's postal cap
    const body = part(new THREE.CylinderGeometry(.075, .082, .065, 28), C.red);
    const band = part(new THREE.CylinderGeometry(.083, .083, .016, 28), C.butter, { line: false }); band.position.y = -.02;
    const brim = part(new THREE.CylinderGeometry(.07, .07, .01, 28, 1, false, -Math.PI / 2, Math.PI), C.ink); brim.position.set(0, -.03, .035);
    const badge = part(new THREE.BoxGeometry(.03, .02, .006), C.white); badge.position.set(0, .006, .081);
    a.add(body, band, brim, badge); a.position.set(-.015, headR * .9, .01); a.rotation.set(-.15, 0, .22);
    a.userData.onHead = true;
  }
  return a;
}

// t: { fur, fur2, fur3, pattern, body, ears, tail, acc, eyes, earR? }
export function buildCat(t) {
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const bodyMat = furMaterial(t, 0), headMat = furMaterial(t, 1), tailMat = furMaterial(t, 2);
  const B = { round: [.17, .15, .15], slim: [.14, .17, .13], loaf: [.19, .125, .16] }[t.body] || [.17, .15, .15];
  const headR = .16;

  const body = sphere(bodyMat, ...B); body.position.y = B[1];
  const head = new THREE.Group(); head.position.set(0, B[1] * 2 + headR * .55, .03);
  const skull = sphere(headMat, headR, headR * .86, headR * .9);
  head.add(skull);

  const earGeo = t.ears === 'round' ? new THREE.SphereGeometry(.055, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.ConeGeometry(.055, t.ears === 'folded' ? .06 : .095, 16);
  const ears = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(s * .088, headR * .62, -.01); pivot.rotation.z = -s * .38;
    const ear = part(earGeo, s > 0 && t.earR ? t.earR : (t.pattern === 'tuxedo' || t.pattern === 'solid' || t.pattern === 'tabby' || t.pattern === 'spots' ? t.fur : t.fur2));
    ear.position.y = t.ears === 'round' ? 0 : .03;
    if (t.ears === 'folded') { ear.rotation.x = 1.1; ear.position.z = .02; }
    const inner = part(t.ears === 'round' ? new THREE.CircleGeometry(.03, 16) : new THREE.ConeGeometry(.03, .055, 12), C.blush, { line: false });
    inner.position.set(0, t.ears === 'round' ? .02 : .025, t.ears === 'round' ? .045 : .022); if (t.ears === 'folded') inner.visible = false;
    pivot.add(ear, inner); head.add(pivot); return pivot;
  });

  const inkM = new THREE.MeshBasicMaterial({ color: C.ink });
  const eyeOpen = new THREE.Group(), eyeHappy = new THREE.Group(), eyeSleep = new THREE.Group();
  const arc = new THREE.TorusGeometry(.019, .0055, 6, 14, Math.PI);
  [-1, 1].forEach(s => {
    const e = new THREE.Mesh(SPH, inkM); e.scale.set(.019, .023, .012); e.position.set(s * .058, .005, headR * .86); eyeOpen.add(e);
    const shine = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: C.white })); shine.scale.setScalar(.006); shine.position.set(s * .058 + .006, .013, headR * .86 + .01); eyeOpen.add(shine);
    const h = new THREE.Mesh(arc, inkM); h.position.set(s * .058, 0, headR * .85); eyeHappy.add(h);
    const z = new THREE.Mesh(arc, inkM); z.rotation.z = Math.PI; z.position.set(s * .058, .012, headR * .85); eyeSleep.add(z);
    const blush = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: C.blush })); blush.scale.set(.022, .012, .006); blush.position.set(s * .1, -.04, headR * .74); blush.rotation.y = s * .5; head.add(blush);
  });
  const nose = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: C.wax })); nose.scale.set(.014, .01, .008); nose.position.set(0, -.03, headR * .9);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.012, .004, 6, 12, Math.PI), inkM); mouth.rotation.z = Math.PI; mouth.position.set(0, -.045, headR * .87);
  head.add(eyeOpen, eyeHappy, eyeSleep, nose, mouth);

  const pawMat = toon(t.pattern === 'tuxedo' || t.pattern === 'calico' ? C.white : t.fur);
  const paws = [-1, 1].map(s => { const p = sphere(pawMat, .045, .032, .055); p.position.set(s * .065, .03, B[2] * .75); return p; });

  const thick = t.tail === 'fluffy' ? .04 : .025;
  const pts = t.tail === 'curl' ? [[0, .04, -B[2] * .9], [.1, .06, -B[2] - .06], [.18, .16, -B[2] - .04], [.15, .25, -B[2]], [.09, .26, -B[2] + .02]]
    : t.tail === 'fluffy' ? [[0, .04, -B[2] * .9], [.06, .1, -B[2] - .07], [.08, .22, -B[2] - .06], [.06, .3, -B[2] - .03]]
      : [[0, .04, -B[2] * .9], [.02, .12, -B[2] - .05], [.03, .25, -B[2] - .05], [.05, .34, -B[2] - .02]];
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const tail = new THREE.Group();
  const tube = part(new THREE.TubeGeometry(curve, 24, thick, 10), tailMat); tail.add(tube);
  const tip = sphere(tailMat, thick, thick, thick); tip.position.copy(curve.getPoint(1)); tail.add(tip);

  rig.add(body, head, tail, ...paws);
  const acc = t.acc && t.acc !== 'none' ? accessory(t.acc, rig, B[1] * 2 - .01, headR) : null;
  if (acc) (acc.userData.onHead ? head : rig).add(acc);

  // Pose parameters; tweens change these and update() turns them into transforms.
  const P = { sleep: 0, stretch: 0, purr: 0, squash: 0, walk: 0, lookX: 0, lookY: 0, flickL: 0, flickR: 0, eyes: t.eyes || 'open' };
  const base = { headY: head.position.y, headZ: head.position.z, pawZ: paws[0].position.z };

  function update(time) {
    const s = P.sleep, st = P.stretch;
    const breathe = Math.sin(time * (s > .5 ? 1.6 : 2.4)) * .012;
    body.scale.set(B[0] * (1 + .12 * s - .1 * st), B[1] * (1 - .22 * s - .22 * st + breathe), B[2] * (1 + .45 * st));
    body.position.set(0, body.scale.y, .04 * st);
    body.rotation.x = .25 * st;
    head.position.set(0, base.headY - .1 * s - .06 * st, base.headZ + .04 * s + .16 * st);
    head.rotation.set(.32 * s - .35 * st + P.lookY * (1 - s), P.lookX * (1 - s), .22 * s + Math.sin(time * 45) * .02 * P.purr);
    paws.forEach((p, i) => { p.position.z = base.pawZ + .16 * st + (P.walk ? Math.sin(time * 12 + i * Math.PI) * .04 : 0); p.position.y = .03 + (P.walk ? Math.max(0, Math.sin(time * 12 + i * Math.PI)) * .02 : 0); });
    tail.rotation.set(-.5 * s + .2 * st, (s > 0 ? -1.2 * s : 0) + Math.sin(time * (P.walk ? 6 : 1.7)) * .12 * (1 - s), 0);
    ears[0].rotation.x = -.35 * s - P.flickL * .6; ears[1].rotation.x = -.35 * s - P.flickR * .6;
    rig.scale.set(1 + P.squash * .5, 1 - P.squash, 1 + P.squash * .5);
    rig.position.y = P.walk ? Math.abs(Math.sin(time * 12)) * .015 : 0;
    const eyes = s > .5 ? 'sleep' : P.purr > .3 ? 'happy' : P.eyes;
    eyeOpen.visible = eyes === 'open'; eyeHappy.visible = eyes === 'happy'; eyeSleep.visible = eyes === 'sleep' || eyes === 'closed';
  }
  update(0);
  return { root, rig, head, body, tail, paws, P, update, height: base.headY + headR };
}

// Tiny tween helper (rAF-driven by the scene loop).
const tweens = new Set();
export function tween(obj, to, ms, ease = t => 1 - Math.pow(1 - t, 3)) {
  const from = {}; for (const k in to) from[k] = obj[k];
  return new Promise(res => tweens.add({ obj, from, to, ms, ease, t0: performance.now(), res }));
}
export function stepTweens(now) {
  for (const tw of tweens) {
    const k = Math.min(1, (now - tw.t0) / tw.ms), e = tw.ease(k);
    for (const key in tw.to) tw.obj[key] = lerp(tw.from[key], tw.to[key], e);
    if (k >= 1) { tweens.delete(tw); tw.res(); }
  }
}
export const easeOutBack = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
