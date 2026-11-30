"use client";

// Mochi, the postmaster cat, as the rigged "Cat Walk" model (public/models/cat-walk.glb).
//
// The file has one clip, a walk cycle, and no idle. How she moves:
//  - Speed: her real ground speed is measured every frame from where she actually is, and the walk
//    plays at  speed / strideSpeed, where strideSpeed is measured from the clip itself (the speed a
//    planted paw slides back at). So her paws stay put on the ground at any pace.
//  - Stopping: the walk's weight fades out onto a rest pose made from the SAME clip, sampled at two
//    frames half a cycle apart and blended 50/50; the left/right halves of the gait cancel into a
//    square, four-paws-down stand. The blend is continuous, so there is no pop and never a T-pose.
//  - Life: breathing in the spine, the head turning to look at the visitor (and glancing around now
//    and then), mood tilts and nods, a slow tail sway with the odd flick, and ear twitches. These are
//    small nudges on the bones after the mixer has posed them, so they never accumulate.
//  - Her hat, collar and bell ride on the head and neck bones, seated from the mesh itself.

import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Emotion } from "../contracts/types";
import { analyseWalk, bonesOf, boneVertices, findBone, nudgeBone } from "./glbRig";

export const CAT_URL = "/models/cat-walk.glb";
useGLTF.preload(CAT_URL, false);

/** Height of Mochi (ground to ear tips), metres. */
const HEIGHT = 0.62;

type Mood = { tilt: number; nod: number; wag: number; breath: number; ears: number };
const MOODS: Record<Emotion, Mood> = {
  calm: { tilt: 0, nod: 0, wag: 0.5, breath: 1, ears: 0 },
  happy: { tilt: 0.12, nod: -0.08, wag: 1.6, breath: 1.15, ears: 0 },
  curious: { tilt: 0.32, nod: -0.06, wag: 0.8, breath: 1, ears: -0.15 },
  embarrassed: { tilt: -0.14, nod: 0.24, wag: 0.25, breath: 1.1, ears: 0.3 },
  proud: { tilt: 0, nod: -0.22, wag: 1.1, breath: 0.95, ears: -0.1 },
  sleepy: { tilt: 0.1, nod: 0.3, wag: 0.15, breath: 0.7, ears: 0.25 },
};

export type CatDrive = { mood: Emotion };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const UP = new THREE.Vector3(0, 1, 0);

/** Builds the postmaster's cap, collar and bell (unit sizes; seated on the bones later). */
function makeKit() {
  const std = (color: string, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const red = std("#c9575f");
  const gold = std("#f0c24b", 0.25, 0.85);
  const strap = std("#b87579", 0.6);
  // the cap: unit = head width
  const hat = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.2, 20), red);
  crown.position.y = 0.1;
  const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.03, 20, 1, false, -Math.PI / 2, Math.PI), red);
  peak.position.set(0, 0.015, 0.07);
  const badge = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), gold);
  badge.position.set(0, 0.12, 0.245);
  hat.add(crown, peak, badge);
  // the collar: a unit ring round +z, and a bell hanging under it
  const collar = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 8, 28), strap);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), gold);
  bell.name = "bell";
  collar.add(ring, bell);
  for (const g of [hat, collar]) g.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : null));
  return { hat, collar, bell, mats: [red, gold, strap] };
}

export function MochiCat({ drive, reduced }: { drive: RefObject<CatDrive>; reduced: boolean }) {
  const gltf = useGLTF(CAT_URL, false);
  const walkClip = gltf.animations[0];

  // our own copy (bones and all), measured once
  const rig = useMemo(() => {
    const model = cloneSkinned(gltf.scene);
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.frustumCulled = false; // skinned bounds are from the bind pose; there is only one of her
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.metalness = 0; // the file leaves metalness at the glTF default (1): fur is not metal
      mat.roughness = 0.8;
      if (mat.transparent) mat.depthWrite = false;
      m.material = mat;
    });
    const info = analyseWalk(model, walkClip);
    const bones = bonesOf(model);
    const b = (re: RegExp) => findBone(bones, re);
    return {
      model,
      info,
      scale: HEIGHT / info.height,
      spine: [b(/Spine1_/), b(/Spine2_/), b(/Spine3_/)],
      neck: b(/Neck_/),
      neck1: b(/Neck1_/),
      head: b(/Head_/),
      ears: [b(/Ponytail1_/), b(/Ponytail2_/)],
      tail: [b(/Tail_/), b(/Tail1_/), b(/Tail2_/), b(/Tail3_/)],
    };
  }, [gltf.scene, walkClip]);

  // three actions on one clip: the walk, and the two halves of the rest pose
  const clips = useMemo(
    () => [Object.assign(walkClip.clone(), { name: "walk" }), Object.assign(walkClip.clone(), { name: "restA" }), Object.assign(walkClip.clone(), { name: "restB" })],
    [walkClip],
  );
  const { actions } = useAnimations(clips, rig.model);

  const kit = useMemo(makeKit, []);
  useEffect(
    () => () => {
      kit.mats.forEach((m) => m.dispose());
      kit.hat.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      kit.collar.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    },
    [kit],
  );

  // start all three, rest pose fully in; seat the accessories on the rest pose
  useEffect(() => {
    const walk = actions.walk;
    const a = actions.restA;
    const b = actions.restB;
    if (!walk || !a || !b) return;
    const D = walkClip.duration;
    for (const x of [walk, a, b]) x.reset().play();
    walk.setEffectiveWeight(0);
    a.time = rig.info.restTime;
    b.time = rig.info.restTime + D / 2;
    a.timeScale = b.timeScale = 0;
    a.setEffectiveWeight(0.5);
    b.setEffectiveWeight(0.5);
    walk.getMixer().update(0);

    // seat the cap on top of the head and the collar round the neck, measured in each bone's own space
    const { head, neck1, model } = rig;
    if (head) {
      const verts = boneVertices(model, head, 0.5);
      // directions in the model's frame (y up, head along forwardYaw), rewritten in the head bone's axes
      const toHead = model.matrixWorld.clone().invert().multiply(head.matrixWorld).invert();
      const upLocal = UP.clone().transformDirection(toHead);
      const fwdLocal = new THREE.Vector3(Math.sin(rig.info.forwardYaw), 0, Math.cos(rig.info.forwardYaw)).transformDirection(toHead);
      const side = new THREE.Vector3().crossVectors(upLocal, fwdLocal).normalize();
      if (verts.length) {
        const ups = verts.map((v) => v.dot(upLocal));
        const hi = Math.max(...ups);
        const lo = Math.min(...ups);
        const crown = verts.filter((_, i) => ups[i] > hi - (hi - lo) * 0.12);
        const top = crown.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / crown.length);
        const sides = verts.map((v) => v.dot(side));
        const width = Math.max(...sides) - Math.min(...sides);
        kit.hat.position.copy(top).addScaledVector(upLocal, -width * 0.06);
        // stand the cap up in model space, a jaunty tilt to one side
        const m = new THREE.Matrix4().makeBasis(side, upLocal, fwdLocal);
        kit.hat.quaternion.setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, -0.16)));
        kit.hat.scale.setScalar(width * 0.95);
        head.add(kit.hat);
      }
    }
    if (neck1 && head) {
      const verts = [...boneVertices(model, neck1, 0.45)];
      const axis = head.position.clone().normalize(); // the neck runs toward the head
      if (verts.length) {
        const along = verts.map((v) => v.dot(axis));
        const lo = Math.min(...along);
        const hi = Math.max(...along);
        const at = lo + (hi - lo) * 0.35;
        const ring = verts.filter((_, i) => Math.abs(along[i] - at) < (hi - lo) * 0.2);
        const c = ring.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, ring.length));
        const r = ring.reduce((s, v) => s + v.clone().sub(c).projectOnPlane(axis).length(), 0) / Math.max(1, ring.length);
        kit.collar.position.copy(c);
        kit.collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
        kit.collar.scale.setScalar(r * 1.04);
        // the bell hangs at the bottom of the ring (down in model space, seen from the neck)
        const toNeck = model.matrixWorld.clone().invert().multiply(neck1.matrixWorld).invert();
        const down = UP.clone().negate().transformDirection(toNeck).projectOnPlane(axis).normalize();
        const downInRing = down.applyQuaternion(kit.collar.quaternion.clone().invert());
        kit.bell.position.copy(downInRing.multiplyScalar(1.12));
        neck1.add(kit.collar);
      }
    }
    return () => {
      kit.hat.removeFromParent();
      kit.collar.removeFromParent();
    };
  }, [actions, rig, kit, walkClip]);

  const outer = useRef<THREE.Group>(null);
  const st = useRef({
    last: null as THREE.Vector3 | null,
    speed: 0,
    walkW: 0,
    mood: { ...MOODS.calm },
    look: 0,
    lookUp: 0,
    glance: 0,
    glanceGoal: 0,
    nextGlance: 3,
    flick: 0,
    nextFlick: 5,
    ear: [0, 0],
    nextEar: 2.5,
  });
  const frameInv = useMemo(() => new THREE.Quaternion(), []);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), cam: new THREE.Vector3(), yaw: new THREE.Vector3(), pitch: new THREE.Vector3(), roll: new THREE.Vector3() }), []);

  useFrame(({ clock, camera }, rawDt) => {
    const g = outer.current;
    const walk = actions.walk;
    const ra = actions.restA;
    const rb = actions.restB;
    if (!g || !walk || !ra || !rb) return;
    const dt = Math.min(rawDt, 0.1);
    const s = st.current;
    const t = clock.elapsedTime;
    const { info, scale, model } = rig;

    // 1. real ground speed, from where she actually is (follow logic, walls and all)
    g.getWorldPosition(tmp.p);
    if (s.last && dt > 0) {
      const v = Math.hypot(tmp.p.x - s.last.x, tmp.p.z - s.last.z) / dt;
      s.speed += (Math.min(v, 8) - s.speed) * (1 - Math.exp(-dt / 0.09));
    }
    s.last = (s.last ?? new THREE.Vector3()).copy(tmp.p);

    // 2. walk rate from stride: paws planted at any pace (the clip covers strideSpeed * scale metres a second)
    const natural = info.strideSpeed * scale;
    const goalW = smooth(0.06, 0.32, s.speed);
    s.walkW += (goalW - s.walkW) * (1 - Math.exp(-dt * (goalW > s.walkW ? 9 : 5))); // in quickly, settle softly
    walk.timeScale = Math.min(4.5, Math.max(0.35, s.speed / natural));
    walk.setEffectiveWeight(s.walkW);
    ra.setEffectiveWeight((1 - s.walkW) * 0.5);
    rb.setEffectiveWeight((1 - s.walkW) * 0.5);

    // 3. scale, facing (+z) and paws on the ground, blended between the walk and the rest pose
    model.scale.setScalar(scale);
    model.rotation.y = -info.forwardYaw;
    model.position.y = -THREE.MathUtils.lerp(info.groundRest, info.groundWalk, s.walkW) * scale;

    // 4. a little life on top of the pose (the mixer has already run this frame)
    const goal = MOODS[drive.current?.mood ?? "calm"];
    const k = 1 - Math.exp(-5 * dt);
    (Object.keys(goal) as (keyof Mood)[]).forEach((key) => (s.mood[key] += (goal[key] - s.mood[key]) * k));
    if (reduced) return; // calm mode: the pose still changes and she still walks, but nothing extra moves
    const rest = 1 - s.walkW;
    model.updateMatrixWorld(true);
    frameInv.copy(model.getWorldQuaternion(new THREE.Quaternion())).invert();
    // model-space axes (the model itself is turned so its head points along +z of `g`)
    const fy = info.forwardYaw;
    tmp.yaw.set(0, 1, 0);
    tmp.pitch.set(Math.cos(fy), 0, -Math.sin(fy)); // positive = nose down
    tmp.roll.set(Math.sin(fy), 0, Math.cos(fy));

    // breathing: chest rises, the neck takes it back so the head stays steady
    const br = Math.sin(t * Math.PI * 2 * 0.32 * s.mood.breath);
    nudgeBone(rig.spine[1], frameInv, tmp.pitch, -br * 0.022 * (0.4 + rest * 0.6));
    nudgeBone(rig.spine[2], frameInv, tmp.pitch, -br * 0.014 * (0.4 + rest * 0.6));
    nudgeBone(rig.neck, frameInv, tmp.pitch, br * 0.03 * (0.4 + rest * 0.6));

    // head: look at the visitor when resting, glance about now and then, mood tilt and nod
    camera.getWorldPosition(tmp.cam);
    model.worldToLocal(tmp.cam);
    const camYaw = Math.atan2(tmp.cam.x, tmp.cam.z) - fy;
    const lookYaw = THREE.MathUtils.clamp(Math.atan2(Math.sin(camYaw), Math.cos(camYaw)), -1, 1);
    const lookUp = THREE.MathUtils.clamp(Math.atan2(tmp.cam.y - info.height * 0.7, Math.hypot(tmp.cam.x, tmp.cam.z)), -0.2, 0.5);
    if (t > s.nextGlance) {
      s.glanceGoal = s.glanceGoal === 0 ? (Math.random() - 0.5) * 1.3 : 0; // look away, then back
      s.nextGlance = t + (s.glanceGoal === 0 ? 2.5 + Math.random() * 4 : 0.8 + Math.random() * 1.2);
    }
    s.glance += (s.glanceGoal - s.glance) * (1 - Math.exp(-dt * 4));
    s.look += (lookYaw * rest + s.glance - s.look) * (1 - Math.exp(-dt * 3.5));
    s.lookUp += (lookUp * rest - s.lookUp) * (1 - Math.exp(-dt * 3));
    nudgeBone(rig.neck1, frameInv, tmp.yaw, s.look * 0.4);
    nudgeBone(rig.head, frameInv, tmp.yaw, s.look * 0.6);
    nudgeBone(rig.head, frameInv, tmp.pitch, s.mood.nod - s.lookUp * 0.7);
    nudgeBone(rig.head, frameInv, tmp.roll, s.mood.tilt + Math.sin(t * 1.1) * 0.03);

    // tail: a slow wave down its length (more when happy), plus the odd flick of the tip
    if (t > s.nextFlick) {
      s.flick = 1;
      s.nextFlick = t + 3 + Math.random() * 6;
    }
    s.flick = Math.max(0, s.flick - dt * 2.2);
    const wagF = 1.3 + s.mood.wag * 1.6;
    const wagA = (0.07 + s.mood.wag * 0.07) * (0.35 + rest * 0.65);
    rig.tail.forEach((bone, i) => {
      const flick = i >= 2 ? Math.sin(s.flick * Math.PI) * 0.35 * (i - 1) * 0.5 : 0;
      nudgeBone(bone, frameInv, tmp.yaw, Math.sin(t * wagF - i * 0.7) * wagA + flick);
    });

    // ears: a quick twitch every few seconds, and set back a little by mood
    if (t > s.nextEar) {
      s.ear[Math.random() < 0.5 ? 0 : 1] = 1;
      s.nextEar = t + 2 + Math.random() * 5;
    }
    rig.ears.forEach((bone, i) => {
      s.ear[i] = Math.max(0, s.ear[i] - dt * 5);
      const side = i === 0 ? 1 : -1;
      nudgeBone(bone, frameInv, tmp.roll, side * (Math.sin(s.ear[i] * Math.PI) * 0.35 + s.mood.ears * 0.5));
    });
  });

  return (
    <group ref={outer}>
      <primitive object={rig.model} />
    </group>
  );
}
