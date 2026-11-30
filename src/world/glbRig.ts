// Small helpers for the animated GLB characters (Mochi and the butterflies): measuring a clip once
// when it loads (stride, neutral rest frame, wing beat), and nudging bones on top of the mixer.
// Everything is measured from the files themselves, so a re-exported model keeps working.

import * as THREE from "three";

export function bonesOf(root: THREE.Object3D) {
  const out: THREE.Bone[] = [];
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone) out.push(o as THREE.Bone);
  });
  return out;
}

export const findBone = (bones: THREE.Bone[], re: RegExp) => bones.find((b) => re.test(b.name)) ?? null;

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[s.length >> 1];
};

const _box = new THREE.Box3();
const _v = new THREE.Vector3();

// ------------------------------------------------------------------------------------------- the cat walk
export type WalkInfo = {
  /** model units, ground to the tips of the ears, in the rest pose */
  height: number;
  /** yaw (radians) of the head as seen from the pelvis: rotate by -yaw to face +z */
  forwardYaw: number;
  /** paw speed during stance, model units per second at timeScale 1 (= how fast the cat walks) */
  strideSpeed: number;
  /** stride length per cycle, model units */
  strideLength: number;
  /** the walk is blended at restTime and restTime + duration/2: the two halves of the cycle cancel into a square stand */
  restTime: number;
  /** lowest point of the mesh (model units) while walking, and in the rest pose */
  groundWalk: number;
  groundRest: number;
};

/**
 * Measures an in-place walk cycle. The stride comes from the paws: while a paw is planted it slides
 * backwards at exactly the speed the body should travel, so that is the speed at timeScale 1.
 */
export function analyseWalk(model: THREE.Object3D, clip: THREE.AnimationClip): WalkInfo {
  const mixer = new THREE.AnimationMixer(model);
  const action = mixer.clipAction(clip);
  action.play();
  const bones = bonesOf(model);
  const paws = [/L-Toe0_/, /R-Toe0_/, /L-Finger0_/, /R-Finger0_/].map((re) => findBone(bones, re)).filter((b): b is THREE.Bone => !!b);
  const pelvis = findBone(bones, /Pelvis/);
  const head = findBone(bones, /Head/);
  const D = clip.duration;
  const N = 48;

  mixer.setTime(0);
  model.updateMatrixWorld(true);
  const p0 = pelvis ? pelvis.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
  const h0 = head ? head.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 0, 1);
  const forwardYaw = Math.atan2(h0.x - p0.x, h0.z - p0.z);
  const fx = Math.sin(forwardYaw);
  const fz = Math.cos(forwardYaw);

  // paw tracks over one cycle, plus the lowest point of the mesh
  const ys: number[][] = paws.map(() => []);
  const fs: number[][] = paws.map(() => []);
  const lows: number[] = [];
  for (let i = 0; i <= N; i++) {
    mixer.setTime((i / N) * D);
    model.updateMatrixWorld(true);
    paws.forEach((b, k) => {
      b.getWorldPosition(_v);
      ys[k].push(_v.y);
      fs[k].push(_v.x * fx + _v.z * fz);
    });
    if (i % 4 === 0) lows.push(_box.setFromObject(model, true).min.y);
  }
  const top = _box.setFromObject(model, true).max.y;
  const span = top - median(lows);

  // stance speed: frames where the paw is down (within 2.5% of the height from its lowest point)
  const speeds: number[] = [];
  paws.forEach((_, k) => {
    const lo = Math.min(...ys[k]);
    for (let i = 0; i < N; i++) {
      if (ys[k][i] < lo + span * 0.025 && ys[k][i + 1] < lo + span * 0.025) speeds.push(Math.abs(fs[k][i + 1] - fs[k][i]) / (D / N));
    }
  });
  const strideSpeed = median(speeds) || span * 1.2;

  // the neutral frame: the pair (t, t + D/2) whose average leaves the paws lowest and most under the body
  let best = 0;
  let bestScore = Infinity;
  if (paws.length === 4) {
    const lo = ys.map((y) => Math.min(...y));
    for (let i = 0; i < N / 2; i++) {
      const j = i + N / 2;
      const avgY = (k: number) => (ys[k][i] + ys[k][j]) / 2 - lo[k];
      const avgF = (k: number) => (fs[k][i] + fs[k][j]) / 2;
      const lift = Math.max(avgY(0), avgY(1), avgY(2), avgY(3));
      const spread = Math.abs(avgF(0) - avgF(1)) + Math.abs(avgF(2) - avgF(3));
      const score = lift * 3 + spread * 0.3;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
  }
  const restTime = (best / N) * D;

  // the rest pose itself, to find where its paws touch the ground
  const a = mixer.clipAction(clip.clone());
  action.stop();
  a.play();
  const b = mixer.clipAction(Object.assign(clip.clone(), { name: clip.name + "#b" }));
  b.play();
  a.setEffectiveWeight(0.5);
  b.setEffectiveWeight(0.5);
  a.time = restTime;
  b.time = restTime + D / 2;
  a.timeScale = b.timeScale = 0;
  mixer.update(0);
  model.updateMatrixWorld(true);
  _box.setFromObject(model, true);
  const groundRest = _box.min.y;
  const height = _box.max.y - groundRest;

  mixer.stopAllAction();
  mixer.uncacheRoot(model);
  return { height, forwardYaw, strideSpeed, strideLength: strideSpeed * D, restTime, groundWalk: median(lows), groundRest };
}

// ------------------------------------------------------------------------------------------ the butterflies
export type WingInfo = {
  /** widest extent across the wings (model units) at rest */
  span: number;
  /** centre of the body at rest, model units (the pivot we fly around) */
  centre: THREE.Vector3;
  /** lowest point when perched (model units, relative to centre) */
  feet: number;
  /** wing height through one fly cycle, -1 (down) .. 1 (up), sampled evenly */
  beat: Float32Array;
};

/** Measures a fly clip: the bone that travels furthest up and down is a wing tip; its height is the beat. */
export function analyseWings(model: THREE.Object3D, fly: THREE.AnimationClip, idle: THREE.AnimationClip | null): WingInfo {
  const mixer = new THREE.AnimationMixer(model);
  const bones = bonesOf(model);
  const N = 64;
  const tracks = bones.map(() => new Float32Array(N));
  const act = mixer.clipAction(fly);
  act.play();
  for (let i = 0; i < N; i++) {
    mixer.setTime((i / N) * fly.duration);
    model.updateMatrixWorld(true);
    bones.forEach((b, k) => (tracks[k][i] = b.getWorldPosition(_v).y));
  }
  let tip = 0;
  let range = -1;
  tracks.forEach((t, k) => {
    const r = Math.max(...t) - Math.min(...t);
    if (r > range) {
      range = r;
      tip = k;
    }
  });
  const t = tracks[tip] ?? new Float32Array(N);
  const lo = Math.min(...t);
  const hi = Math.max(...t);
  const beat = t.map((y) => (hi > lo ? ((y - lo) / (hi - lo)) * 2 - 1 : 0));

  act.stop();
  mixer.setTime(0);
  if (idle) {
    const ia = mixer.clipAction(idle);
    ia.play();
    mixer.setTime(0);
  }
  model.updateMatrixWorld(true);
  _box.setFromObject(model, true);
  const centre = _box.getCenter(new THREE.Vector3());
  const span = Math.max(_box.max.x - _box.min.x, 1e-3);
  const feet = _box.min.y - centre.y;
  mixer.stopAllAction();
  mixer.uncacheRoot(model);
  return { span, centre, feet, beat };
}

/** Linear lookup in a looped, evenly sampled curve; phase in cycles. */
export function sampleLoop(curve: Float32Array, phase: number) {
  const n = curve.length;
  const f = (((phase % 1) + 1) % 1) * n;
  const i = Math.floor(f);
  const k = f - i;
  return curve[i % n] * (1 - k) + curve[(i + 1) % n] * k;
}

// --------------------------------------------------------------------------------- bone nudges on the mixer
const _pq = new THREE.Quaternion();
const _rq = new THREE.Quaternion();
const _dq = new THREE.Quaternion();

/**
 * Rotates a bone about an axis given in the frame of `frame` (the model root), after the mixer has
 * posed it. The mixer rewrites the bone every frame, so these nudges never pile up.
 * `frameInv` is the inverse world quaternion of `frame`; parents must have current world matrices.
 */
export function nudgeBone(bone: THREE.Object3D | null, frameInv: THREE.Quaternion, axis: THREE.Vector3, angle: number) {
  if (!bone || !bone.parent || Math.abs(angle) < 1e-5) return;
  bone.parent.getWorldQuaternion(_pq).premultiply(frameInv); // the parent, seen from the model
  _rq.setFromAxisAngle(axis, angle);
  _dq.copy(_pq).invert().multiply(_rq).multiply(_pq); // the same turn, written in the parent's axes
  bone.quaternion.premultiply(_dq);
}

/**
 * Skinned vertices that follow `bone` (weight >= minWeight), in that bone's own space, in the current
 * pose. Used to seat the hat on the head and the collar round the neck, whatever the model's scale.
 */
export function boneVertices(root: THREE.Object3D, bone: THREE.Bone, minWeight = 0.5) {
  root.updateMatrixWorld(true);
  const inv = bone.matrixWorld.clone().invert();
  const out: THREE.Vector3[] = [];
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    const idx = m.skeleton.bones.indexOf(bone);
    if (idx < 0) return;
    const si = m.geometry.getAttribute("skinIndex");
    const sw = m.geometry.getAttribute("skinWeight");
    for (let v = 0; v < si.count; v++) {
      let w = 0;
      for (let c = 0; c < 4; c++) if (si.getComponent(v, c) === idx) w += sw.getComponent(v, c);
      if (w < minWeight) continue;
      const p = m.getVertexPosition(v, new THREE.Vector3());
      out.push(p.applyMatrix4(m.matrixWorld).applyMatrix4(inv));
    }
  });
  return out;
}
