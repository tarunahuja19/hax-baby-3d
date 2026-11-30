// The café counter in 3D: downloaded CC0 models (restyled to the palette) + procedural props + cats.
import * as THREE from 'three';
import { GLTFLoader } from '/vendor/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/vendor/three/addons/libs/meshopt_decoder.module.js';
import { C, toon, part, toonify, fit, outlineUniforms } from './toon.js';
import { buildCat, tween, stepTweens, easeOutBack } from './cat3d.js';
import { MOCHI } from './catgen.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = {};
const FOOD = /cake|croissant|buns/;
const light = navigator.connection?.saveData; // Save-Data: the counter works without the downloaded props
const model = name => (light ? Promise.resolve(null) : (cache[name] ||= new Promise(res => loader.load(`/models/${name}.glb`, g => res(toonify(g.scene, !FOOD.test(name))), undefined, () => res(null)))));
const clone = async name => (await model(name))?.clone() || null;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const hex = n => '#' + n.toString(16).padStart(6, '0');

function postmarkTex() {
  return canvasTex(256, 256, (g, w) => {
    g.strokeStyle = hex(C.ink); g.fillStyle = hex(C.ink); g.lineWidth = 7; g.globalAlpha = .85;
    g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 82, 0, 7); g.stroke();
    g.font = '700 25px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const text = 'ADDRESSEE MOVED · ADDRESSEE MOVED · ';
    for (let i = 0; i < text.length; i++) { g.save(); g.translate(128, 128); g.rotate(i / text.length * Math.PI * 2); g.fillText(text[i], 0, -96); g.restore(); }
    g.font = '800 54px Fraunces, serif'; g.fillText('404', 128, 132);
  });
}
function stampTex() {
  return canvasTex(160, 200, (g, w, h) => {
    g.fillStyle = hex(C.white); g.fillRect(0, 0, w, h);
    g.fillStyle = hex(C.apricot); g.fillRect(16, 16, w - 32, h - 32);
    g.fillStyle = hex(C.white); for (let x = 0; x <= w; x += 20) for (const y of [0, h]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
    for (let y = 0; y <= h; y += 20) for (const x of [0, w]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
    g.fillStyle = hex(C.ink); g.textAlign = 'center'; g.font = '800 46px Fraunces, serif'; g.fillText('₹404', w / 2, 110);
    g.font = '700 18px Nunito, sans-serif'; g.fillText('K&K POST', w / 2, 150);
  });
}
function addressTex(name) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = hex(C.ink); g.font = '600 44px Caveat, cursive'; g.fillText(`To: ${name}`, 40, 110);
    g.font = '400 34px Caveat, cursive'; g.fillText('c/o Kettle & Kitten', 40, 160); g.globalAlpha = .9; g.fillText('(moved — adopted!)', 40, 205);
  });
}

function buildEnvelope(name) {
  const env = new THREE.Group();
  const kraft = toon(C.kraft);
  const base = part(new THREE.BoxGeometry(.38, .014, .25), kraft); base.position.y = .007; env.add(base);
  const addr = new THREE.Mesh(new THREE.PlaneGeometry(.22, .11), new THREE.MeshBasicMaterial({ map: addressTex(name), transparent: true }));
  addr.rotation.x = -Math.PI / 2; addr.position.set(-.03, .0145, .045); env.add(addr);
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(.055, .069), new THREE.MeshBasicMaterial({ map: stampTex() }));
  stamp.rotation.set(-Math.PI / 2, 0, .06); stamp.position.set(.14, .0148, .07); env.add(stamp);
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(.1, .1), new THREE.MeshBasicMaterial({ map: postmarkTex(), transparent: true, depthWrite: false }));
  mark.rotation.set(-Math.PI / 2, 0, -.3); mark.position.set(.1, .0152, .055); env.add(mark);
  // Flap hinged on the back edge (it sits on the underside of the envelope; Mochi's letter is face-down).
  const hinge = new THREE.Group(); hinge.position.set(0, .0145, -.125); env.add(hinge);
  const tri = new THREE.Shape(); tri.moveTo(-.19, 0); tri.lineTo(.19, 0); tri.lineTo(0, .15); tri.closePath();
  const flap = part(new THREE.ExtrudeGeometry(tri, { depth: .004, bevelEnabled: false }), C.crust);
  flap.rotation.x = Math.PI / 2; hinge.add(flap);
  const seal = part(new THREE.CylinderGeometry(.022, .022, .006, 20), C.red); seal.position.set(0, .006, .12); hinge.add(seal);
  const card = part(new THREE.BoxGeometry(.3, .004, .19), C.white); card.position.set(0, .01, 0); card.visible = false; env.add(card);
  env.userData = { hinge, card };
  return env;
}

function buildBell() {
  const g = new THREE.Group();
  const base = part(new THREE.CylinderGeometry(.055, .06, .012, 24), C.cocoa); base.position.y = .006;
  const dome = part(new THREE.SphereGeometry(.045, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), C.butter); dome.position.y = .012;
  const knob = part(new THREE.CylinderGeometry(.006, .006, .02, 10), C.butter); knob.position.y = .065;
  const top = part(new THREE.SphereGeometry(.011, 12, 8), C.butter); top.position.y = .078;
  const wobble = new THREE.Group(); wobble.add(dome, knob, top); g.add(base, wobble); g.userData.wobble = wobble;
  return g;
}

function buildCounter() {
  const g = new THREE.Group();
  const front = part(new THREE.BoxGeometry(3.4, 1, .7), C.apricot); front.position.set(0, -.5, -.05);
  const top = part(new THREE.BoxGeometry(3.5, .05, .82), C.crust); top.position.set(0, -.025, -.03);
  g.add(front, top);
  const plank = new THREE.MeshBasicMaterial({ color: C.wax });
  for (let x = -1.6; x <= 1.6; x += .2) { const p = new THREE.Mesh(new THREE.BoxGeometry(.006, .9, .004), plank); p.position.set(x, -.52, .302); g.add(p); }
  return g;
}

function buildRoom(night) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), toon(C.cream)); wall.position.set(0, .6, -1); g.add(wall);
  const wains = new THREE.Mesh(new THREE.PlaneGeometry(8, .9), toon(C.sage)); wains.position.set(0, -.55, -.99); g.add(wains);
  const rail = part(new THREE.BoxGeometry(8, .04, .04), C.cocoa); rail.position.set(0, -.1, -.98); g.add(rail);
  // Window
  const win = new THREE.Group(); win.position.set(.55, .62, -.98);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(.72, .58), new THREE.MeshBasicMaterial({ color: night ? 0x3e2b46 : 0xd7ead9 }));
  win.add(pane);
  if (night) {
    const moon = new THREE.Mesh(new THREE.CircleGeometry(.05, 24), new THREE.MeshBasicMaterial({ color: C.butter })); moon.position.set(.2, .14, .002); win.add(moon);
    for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(.006, 6), new THREE.MeshBasicMaterial({ color: C.paper })); s.position.set(Math.sin(i * 7.1) * .32, Math.cos(i * 3.7) * .24, .002); win.add(s); }
  } else {
    const hill = new THREE.Mesh(new THREE.CircleGeometry(.4, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: C.sage })); hill.position.set(-.1, -.29, .002); win.add(hill);
    const sun = new THREE.Mesh(new THREE.CircleGeometry(.06, 24), new THREE.MeshBasicMaterial({ color: C.butter })); sun.position.set(.2, .14, .002); win.add(sun);
  }
  const fm = toon(C.white);
  for (const [w, h, x, y] of [[.8, .05, 0, .31], [.8, .05, 0, -.31], [.05, .66, -.38, 0], [.05, .66, .38, 0], [.72, .025, 0, 0], [.025, .6, 0, 0]]) { const b = part(new THREE.BoxGeometry(w, h, .03), fm); b.position.set(x, y, .01); win.add(b); }
  const sill = part(new THREE.BoxGeometry(.9, .03, .1), C.white); sill.position.set(0, -.34, .04); win.add(sill);
  g.add(win);
  // Pendant lamp
  const lamp = new THREE.Group(); lamp.position.set(-.05, 1.25, -.25);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .5, 6), new THREE.MeshBasicMaterial({ color: C.ink })); cord.position.y = .25;
  const shade = part(new THREE.ConeGeometry(.16, .14, 28, 1, true), toon(C.red, { side: THREE.DoubleSide }));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 10), new THREE.MeshBasicMaterial({ color: night ? 0xf7d9a0 : C.butter })); bulb.position.y = -.07;
  lamp.add(cord, shade, bulb); g.add(lamp);
  return g;
}

export async function createScene(host, { night = false, reduced = false, name = 'Biscuit', onFrame } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(night ? 0xe9d3b4 : C.cream);
  const camera = new THREE.PerspectiveCamera(32, 1, .05, 30);
  const hemi = new THREE.HemisphereLight(0xfff6e6, 0xd9a88a, night ? 1.3 : 2.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dd, night ? .8 : 2.0); sun.position.set(1.5, 3, 2.5); scene.add(sun);
  const glow = new THREE.PointLight(0xffc98a, night ? 2.2 : 0, 3, 1.5); glow.position.set(-.05, 1.0, -.2); scene.add(glow);
  let room = buildRoom(night);
  scene.add(room, buildCounter());
  if (new URLSearchParams(location.search).has('debug')) window.__kk = { scene, camera };

  // Procedural stars of the show
  const envelope = buildEnvelope(name); envelope.position.set(0, 0, .06); envelope.rotation.y = -.08; scene.add(envelope);
  const bell = buildBell(); bell.position.set(.46, 0, .2); scene.add(bell);
  const mochi = buildCat(MOCHI); mochi.root.scale.setScalar(.8); mochi.root.position.set(0, .014, .05); scene.add(mochi.root);
  const M = mochi.P;
  const SPOT_OFF = new THREE.Vector3(-.36, 0, .14);

  // Downloaded models (Poly Haven, CC0): placed once they arrive; the scene works without them.
  const place = async (name, size, pos, rotY = 0, axis = 'y') => { const o = await clone(name); if (!o) return null; fit(o, size, axis); o.position.set(...pos); o.rotation.y = rotY; scene.add(o); return o; };
  let box = null;
  const loads = [
    place('wooden-display-shelves', 1.56, [-.62, -1, -.82], Math.PI / 2),
    place('concrete-cat-statue', .2, [-.82, .56, -.82], .5),
    place('vintage-electric-kettle', .24, [-.42, .56, -.78], .4),
    place('tea-set', .5, [-.68, 0, -.12], .2, 'x'),
    place('strawberry-chocolate-cake', .22, [-.3, .072, -.32], 0, 'x'),
    // Bakery display case contents
    place('croissant', .14, [.58, .02, -.08], -.3, 'x'), place('croissant', .14, [.74, .02, -.16], .5, 'x'),
    place('carrot-cake', .16, [.66, .185, -.16], .3, 'x'), place('hamburger-buns', .2, [.62, .185, -.05], -.2, 'x'),
    // Pastries on the back shelves
    place('croissant', .2, [-.78, .14, -.74], .2, 'x'), place('croissant', .2, [-.5, .14, -.74], -.4, 'x'), place('strawberry-chocolate-cake', .2, [-.62, .14, -.74], 0, 'x'),
    place('carrot-cake', .2, [-.62, -.3, -.8], 0, 'x'),
  ];
  if (night) loads.push(place('cardboard-box', .19, [0, 0, .02], Math.PI / 2).then(b => { box = b; }));
  // Cake stand under the strawberry cake + glass display case
  const stand = new THREE.Group(); stand.position.set(-.3, 0, -.32);
  const foot = part(new THREE.CylinderGeometry(.03, .05, .06, 20), C.white); foot.position.y = .03;
  const plate = part(new THREE.CylinderGeometry(.14, .13, .012, 32), C.white); plate.position.y = .066;
  stand.add(foot, plate); scene.add(stand);
  const caseG = new THREE.Group(); caseG.position.set(.66, 0, -.12);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(.46, .32, .3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .14, depthWrite: false }));
  glass.position.y = .16;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: C.ink }));
  edges.position.copy(glass.position);
  const shelf = part(new THREE.BoxGeometry(.44, .008, .28), C.white); shelf.position.y = .18;
  const plinth = part(new THREE.BoxGeometry(.48, .02, .32), C.cocoa); plinth.position.y = .01;
  caseG.add(plinth, shelf, glass, edges); scene.add(caseG);

  if (night) { mochi.root.position.set(0, .05, .02); envelope.position.set(.02, 0, .24); envelope.rotation.y = .15; }
  M.sleep = 1;

  // Layout
  let W = 1, H = 1;
  function resize() {
    W = host.clientWidth || 1; H = host.clientHeight || 1;
    renderer.setSize(W, H, false);
    const aspect = W / H; camera.aspect = aspect;
    const want = aspect < 1 ? 1.25 : 2.0; // metres of counter that must be visible
    const dist = Math.max(1.75, want / (2 * Math.tan(THREE.MathUtils.degToRad(16)) * aspect));
    camera.position.set(0, .22 + dist * .22, dist + .05); camera.lookAt(0, aspect < 1 ? .26 : .22, -.2);
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    outlineUniforms.uRes.value.set(W * pr, H * pr); outlineUniforms.uWidth.value = 2.5 * pr;
  }
  new ResizeObserver(resize).observe(host); resize();

  // Screen rects of interactive things (for the real HTML buttons laid over them).
  const v = new THREE.Vector3();
  function rectOf(obj, r, dy = 0) {
    obj.getWorldPosition(v); v.y += dy;
    const s = r / (Math.tan(THREE.MathUtils.degToRad(16)) * camera.position.distanceTo(v)) * H / 2;
    v.project(camera);
    return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, r: s };
  }

  // More things to touch: fixed points in the room (x, y, z, radius in metres)
  const SPOTS = { kettle: [-.42, .68, -.78, .13], statue: [-.82, .66, -.82, .1], cake: [-.3, .17, -.32, .15], display: [.66, .17, -.12, .26], cups: [-.68, .07, -.12, .2], window: [.55, .62, -.98, .36] };
  const sv = new THREE.Vector3();
  function rectOfPoint([x, y, z, r]) {
    sv.set(x, y, z);
    const s = r / (Math.tan(THREE.MathUtils.degToRad(16)) * camera.position.distanceTo(sv)) * H / 2;
    sv.project(camera);
    return { x: (sv.x + 1) / 2 * W, y: (1 - sv.y) / 2 * H, r: s };
  }

  // Pointer: Mochi's eyes follow, ears flick when the cursor comes close.
  let px = 0, py = 0, near = false, lookOverride = null; // lookOverride: something else Mochi is watching (the yarn ball)
  addEventListener('pointermove', e => {
    const b = host.getBoundingClientRect(); px = ((e.clientX - b.left) / b.width) * 2 - 1; py = -((e.clientY - b.top) / b.height) * 2 + 1;
    const m = rectOf(mochi.head, .2); const d = Math.hypot(e.clientX - b.left - m.x, e.clientY - b.top - m.y);
    if (d < m.r * 1.8 && !near) { near = true; flick(); } else if (d > m.r * 2.4) near = false;
  }, { passive: true });
  function flick() { const k = Math.random() < .5 ? 'flickL' : 'flickR'; tween(M, { [k]: 1 }, 90).then(() => tween(M, { [k]: 0 }, 220)); }

  // Parade walkers
  const walkers = new Set();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(clock.getDelta(), .1), t = clock.elapsedTime;
    stepTweens(now);
    if (!visible || document.documentElement.classList.contains('kk-walking')) return; // rest while out of sight
    const lx = lookOverride ? lookOverride[0] : px, ly = lookOverride ? lookOverride[1] : py;
    M.lookX += ((lx * .55) - M.lookX) * .12; M.lookY += ((-ly * .25) - M.lookY) * .12;
    mochi.update(t);
    if (bell.userData.ring > 0) { bell.userData.ring -= .03; bell.userData.wobble.rotation.z = Math.sin(t * 40) * .15 * bell.userData.ring; }
    for (const w of walkers) { w.cat.root.position.x += w.speed * dt; w.cat.update(t + w.phase); if (w.cat.root.position.x > 2) { scene.remove(w.cat.root); walkers.delete(w); } }
    renderer.render(scene, camera);
    const rects = { mochi: rectOf(mochi.head, .2, -.06), bell: rectOf(bell, .07, .04), envelope: rectOf(envelope, .15) };
    for (const k in SPOTS) rects[k] = rectOfPoint(SPOTS[k]);
    onFrame?.(rects);
  });

  let state = 'asleep';
  const api = {
    get state() { return state; },
    ready: Promise.all(loads),
    async pet() {
      if (state === 'asleep') {
        state = 'busy';
        if (reduced) { Object.assign(M, { sleep: 0 }); mochi.root.position.copy(SPOT_OFF); state = 'awake'; return 'woke'; }
        await tween(M, { squash: .12 }, 140); await tween(M, { squash: 0 }, 260, easeOutBack);
        await tween(M, { sleep: 0, stretch: 1 }, 700);
        await tween(M, { stretch: 0, squash: -.08 }, 380);
        const r = mochi.root;
        await tween(r.position, { x: SPOT_OFF.x, y: .1, z: SPOT_OFF.z }, 330);
        await tween(r.position, { y: 0 }, 220, t => t * t);
        tween(M, { squash: .14 }, 90).then(() => tween(M, { squash: 0 }, 300, easeOutBack));
        r.rotation.y = 0; tween(r.rotation, { y: .35 }, 400);
        state = 'awake'; return 'woke';
      }
      if (state === 'awake') { tween(M, { purr: 1 }, 200); tween(M, { squash: .06 }, 120).then(() => tween(M, { squash: 0 }, 300, easeOutBack)); clearTimeout(api._p); api._p = setTimeout(() => tween(M, { purr: 0 }, 400), 1800); return 'purr'; }
      return 'busy';
    },
    async openLetter() {
      if (state === 'asleep') await api.pet();
      while (state === 'busy') await new Promise(r => setTimeout(r, 50));
      const { hinge, card } = envelope.userData;
      if (reduced) { hinge.rotation.x = -2.5; card.visible = true; card.position.y = .05; return; }
      await tween(hinge.rotation, { x: -2.5 }, 650, easeOutBack);
      card.visible = true; await tween(card.position, { y: .09, z: .05 }, 420, easeOutBack);
    },
    ringBell() { bell.userData.ring = 1; },
    react() { flick(); },
    lookAt(nx, ny) { lookOverride = nx == null ? null : [nx, ny]; }, // -1..1 across the stage, or null to follow the pointer again // Mochi's ear flicks when you touch something else
    // Window: swap between day and night live (the room, the light and the sky colour)
    setNight(n) {
      scene.remove(room);
      room.traverse(o => { o.geometry?.dispose?.(); });
      room = buildRoom(n); scene.add(room);
      scene.background = new THREE.Color(n ? 0xe9d3b4 : C.cream);
      hemi.intensity = n ? 1.3 : 2.1; sun.intensity = n ? .8 : 2.0; glow.intensity = n ? 2.2 : 0;
    },
    parade(traitsList) {
      traitsList.slice(0, 10).forEach((tr, i) => {
        const cat = buildCat({ ...tr, eyes: 'open' }); cat.P.walk = 1;
        cat.root.rotation.y = Math.PI / 2 - .45; cat.root.scale.setScalar(.62);
        cat.root.position.set(-1.3 - i * .45, 0, .34); scene.add(cat.root);
        walkers.add({ cat, speed: reduced ? 1.2 : .45, phase: i * .7 });
      });
    },
    dispose() { renderer.setAnimationLoop(null); renderer.dispose(); },
  };
  return api;
}

// Render a generated cat in its new home, once, to an image for the postcard front.
export function snapshotCat(traits, home, w = 600, h = 400) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.outputColorSpace = THREE.SRGBColorSpace; r.setSize(w, h, false);
  const s = new THREE.Scene(); s.background = new THREE.Color(home.wall);
  s.add(new THREE.HemisphereLight(0xfff6e6, 0xd9a88a, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(-1, 2, 2); s.add(d);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), toon(home.floor)); floor.rotation.x = -Math.PI / 2; s.add(floor);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(.7, 1.4), new THREE.MeshBasicMaterial({ color: C.paper, transparent: true, opacity: .55 }));
  beam.rotation.set(-Math.PI / 2, 0, .5); beam.position.set(.15, .002, .1); s.add(beam);
  const win = new THREE.Group(); win.position.set(-.45, .6, -.8);
  win.add(new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ color: 0xd7ead9 })));
  for (const [ww, hh, x, y] of [[.56, .04, 0, .27], [.56, .04, 0, -.27], [.04, .58, -.27, 0], [.04, .58, .27, 0], [.5, .02, 0, 0], [.02, .5, 0, 0]]) { const b = part(new THREE.BoxGeometry(ww, hh, .03), C.white); b.position.set(x, y, .01); win.add(b); }
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), toon(home.wall)); wall.position.z = -.82; s.add(wall, win);
  const cushion = part(new THREE.CylinderGeometry(.3, .32, .08, 32), C.wax); cushion.position.y = .04; s.add(cushion);
  const plant = new THREE.Group(); plant.position.set(.55, 0, -.4);
  const pot = part(new THREE.CylinderGeometry(.09, .07, .16, 20), C.crust); pot.position.y = .08;
  const leaves = part(new THREE.SphereGeometry(.14, 16, 12), C.sage); leaves.position.y = .27; leaves.scale.set(1, 1.2, 1);
  plant.add(pot, leaves); s.add(plant);
  const cat = buildCat(traits); cat.root.position.y = .08; cat.root.rotation.y = .35; s.add(cat.root);
  const cam = new THREE.PerspectiveCamera(30, w / h, .05, 20); cam.position.set(.15, .55, 1.7); cam.lookAt(0, .25, 0);
  const prev = [outlineUniforms.uRes.value.clone(), outlineUniforms.uWidth.value];
  outlineUniforms.uRes.value.set(w, h); outlineUniforms.uWidth.value = 2.5;
  r.render(s, cam);
  outlineUniforms.uRes.value.copy(prev[0]); outlineUniforms.uWidth.value = prev[1];
  const url = r.domElement.toDataURL('image/png');
  r.dispose(); r.forceContextLoss();
  return url;
}
