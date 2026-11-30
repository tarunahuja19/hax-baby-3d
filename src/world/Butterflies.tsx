"use client";

// Butterflies: two rigged models, mixed in every flock.
//   - "Animated Butterfly" (public/models/butterfly.glb): clips Flying and Idle.
//   - "Fantasy Butterfly" (public/models/butterfly-fantasy.glb): one flapping clip; perched, it plays
//     that clip very slowly, so the wings open and close the way a basking butterfly's do.
// Each butterfly has its own start phase and a slightly different beat, so no two flap together.
// The body bobs in time with ITS wings: the wing-tip height through the clip is measured once
// (glbRig.analyseWings) and the body rises on the downstroke and sinks on the upstroke.
//
// <Butterfly> only draws one; whoever owns it moves it by writing to a plain `Wing` object each frame
// (the ambient flock below, and the shy critters in Extras.tsx).

import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { resolve } from "../lib/colliders";
import { player } from "../lib/quest";
import { mulberry32 } from "../lib/seed";
import type { TimeOfDay } from "../lib/visits";
import { flowerSpots } from "./flowers";
import type { FlowerSpot } from "./flowers";
import { analyseWings, sampleLoop } from "./glbRig";

type Kind = { url: string; fly: string; idle: string | null; span: number; glow: string; light: Record<TimeOfDay, number> };
export const KINDS: Kind[] = [
  { url: "/models/butterfly.glb", fly: "Flying", idle: "Idle", span: 0.17, glow: "#ffe3a0", light: { day: 0.3, sunset: 0.45, night: 0.9 } },
  { url: "/models/butterfly-fantasy.glb", fly: "Take 001", idle: null, span: 0.2, glow: "#a8e8ff", light: { day: 0.35, sunset: 0.6, night: 1.6 } },
];
KINDS.forEach((k) => useGLTF.preload(k.url, false));

/** Where a butterfly is and what it is doing; written by its owner every frame. */
export type Wing = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  bank: number;
  pitch: number;
  /** 0 flying .. 1 perched (feet at y) */
  perch: number;
  /** extra wing-beat speed, 0 .. 1 (fleeing) */
  boost: number;
  scale: number;
  visible: boolean;
};
export const newWing = (x = 0, y = 1, z = 0): Wing => ({ x, y, z, yaw: 0, bank: 0, pitch: 0, perch: 0, boost: 0, scale: 1, visible: true });

let glowTex: THREE.Texture | null = null;
const glowTexture = () => (glowTex ??= new THREE.TextureLoader().load("/assets/world/firefly.png"));

export function Butterfly({ kind, wing, seed, tod, glow, reduced }: { kind: number; wing: Wing; seed: number; tod: TimeOfDay; glow: number; reduced: boolean }) {
  const k = KINDS[kind % KINDS.length];
  const gltf = useGLTF(k.url, false);
  const flyClip = gltf.animations.find((a) => a.name === k.fly) ?? gltf.animations[0];
  const idleClip = (k.idle && gltf.animations.find((a) => a.name === k.idle)) || null;

  const info = useMemo(() => analyseWings(cloneSkinned(gltf.scene), flyClip, idleClip), [gltf.scene, flyClip, idleClip]);
  const model = useMemo(() => {
    const m = cloneSkinned(gltf.scene);
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false; // bounds come from the bind pose; there are only a few of them
      const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
      if (mat.alphaTest > 0.5) mat.alphaTest = 0.5; // the file asks for a cut-off of 1, which eats the soft wing edges
      if (mat.emissiveMap) mat.emissiveIntensity = k.light[tod]; // self-lit wings: gentle by day, glowing at night
      mesh.material = mat;
    });
    return m;
  }, [gltf.scene, k, tod]);
  useEffect(() => () => model.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).material as THREE.Material).dispose() : null)), [model]);

  const clips = useMemo(() => (idleClip ? [flyClip, idleClip] : [flyClip]), [flyClip, idleClip]);
  const { actions } = useAnimations(clips, model);
  const r = useMemo(() => mulberry32(seed >>> 0), [seed]);
  const pace = useMemo(() => ({ fly: 0.88 + r() * 0.3, idle: 0.8 + r() * 0.35, phase: r(), idlePhase: r() }), [r]);

  useEffect(() => {
    const fly = actions[flyClip.name];
    if (!fly) return;
    fly.reset().play();
    fly.time = pace.phase * flyClip.duration; // never in step with the others
    const idle = idleClip ? actions[idleClip.name] : null;
    if (idle) {
      idle.reset().play();
      idle.time = pace.idlePhase * idleClip!.duration;
      idle.setEffectiveWeight(0);
    }
  }, [actions, flyClip, idleClip, pace]);

  const g = useRef<THREE.Group>(null);
  const sprite = useRef<THREE.Sprite>(null);
  const s = info.span > 0 ? k.span / info.span : 1;

  useFrame((_, rawDt) => {
    const node = g.current;
    const fly = actions[flyClip.name];
    if (!node || !fly) return;
    const dt = Math.min(rawDt, 0.1);
    node.visible = wing.visible;
    if (!wing.visible) return;
    const idle = idleClip ? actions[idleClip.name] : null;
    const p = wing.perch;
    const calm = reduced ? 0.6 : 1;
    if (idle) {
      fly.setEffectiveWeight(1 - p);
      idle.setEffectiveWeight(p);
      idle.timeScale = pace.idle * calm;
      fly.timeScale = pace.fly * (1 + wing.boost * 0.8) * calm;
    } else {
      // one clip only: perched, beat it slowly (basking)
      const goal = THREE.MathUtils.lerp(pace.fly * (1 + wing.boost * 0.8), 0.16 * pace.idle, p) * calm;
      fly.timeScale += (goal - fly.timeScale) * (1 - Math.exp(-dt * 6));
    }
    // the body rides its own wing beat: up on the downstroke, down on the upstroke
    const beat = sampleLoop(info.beat, fly.time / flyClip.duration);
    const bob = reduced ? 0 : -beat * 0.03 * (1 - p) * wing.scale;
    const sc = s * wing.scale;
    node.position.set(wing.x, wing.y + bob, wing.z);
    node.rotation.set(wing.pitch * (1 - p), wing.yaw, wing.bank * (1 - p), "YXZ");
    node.scale.setScalar(Math.max(sc, 1e-4));
    // pivot on the body while flying, on the feet when perched
    model.position.set(-info.centre.x, -info.centre.y - info.feet * p, -info.centre.z);
    if (sprite.current) {
      const m = sprite.current.material as THREE.SpriteMaterial;
      m.opacity = glow * (0.55 + 0.25 * (0.5 + 0.5 * beat)) * (1 - p * 0.4);
      sprite.current.visible = glow > 0.01;
    }
  });

  return (
    <group ref={g}>
      <primitive object={model} />
      {glow > 0.01 && (
        <sprite ref={sprite} scale={[info.span * 2.6, info.span * 2.6, 1]} position={[0, 0, 0]}>
          <spriteMaterial map={glowTexture()} color={k.glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
        </sprite>
      )}
    </group>
  );
}

// ------------------------------------------------------------------------------------------ the ambient flock
type Mode = "fly" | "land" | "perch" | "takeoff";
type Sim = {
  wing: Wing;
  kind: number;
  mode: Mode;
  timer: number;
  target: FlowerSpot | null;
  speed: number;
  vy: number;
  yawRate: number;
  ph: number;
  home: { x: number; z: number };
  turn: number;
};

const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * The flock that drifts over the island (it replaces the old night fireflies). Butterflies wander on
 * smooth, banking paths, now and then drop onto a wildflower to rest (Idle), then take off again.
 * Shy like the critters: a visitor rushing past sends a perched one up early. At night they glow.
 * Reduced motion: they stay perched and only open and close their wings, slowly.
 */
export function ButterflySwarm({ seed, tod, reduced, radius }: { seed: number; tod: TimeOfDay; reduced: boolean; radius: number }) {
  const { camera } = useThree();
  const count = useMemo(() => {
    const small = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    return small ? 4 : tod === "day" ? 8 : 6;
  }, [tod]);
  const sims = useMemo(() => {
    const r = mulberry32((seed ^ 0xb077e5) >>> 0);
    return Array.from({ length: count }, (_, i): Sim => {
      const a = r() * Math.PI * 2;
      const d = 3 + r() * (radius - 5);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const w = newWing(x, 0.8 + r() * 0.8, z);
      w.yaw = r() * Math.PI * 2;
      return { wing: w, kind: i % 2, mode: "fly", timer: 2 + r() * 9, target: null, speed: 0.9, vy: 0, yawRate: 0, ph: r() * 100, home: { x, z }, turn: 0 };
    });
  }, [seed, count, radius]);
  const taken = useRef(new Set<FlowerSpot>());

  const pickFlower = (sm: Sim, near: number) => {
    if (!flowerSpots.length) return null;
    let best: FlowerSpot | null = null;
    let bd = near;
    for (let n = 0; n < 16; n++) {
      const f = flowerSpots[Math.floor(Math.random() * flowerSpots.length)];
      if (taken.current.has(f)) continue;
      const d = Math.hypot(f.x - sm.wing.x, f.z - sm.wing.z);
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    if (best) taken.current.add(best);
    return best;
  };

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const t = clock.elapsedTime;
    const px = camera.position.x;
    const pz = camera.position.z;
    const rushing = player.moving && !player.sneak;
    for (const sm of sims) {
      const w = sm.wing;
      if (reduced) {
        // calm mode: perched on a flower (or hanging still if the meadow is not there yet)
        if (!sm.target) {
          sm.target = pickFlower(sm, Infinity);
          if (sm.target) {
            w.x = sm.target.x;
            w.y = sm.target.y;
            w.z = sm.target.z;
            w.perch = 1;
          }
        }
        continue;
      }
      const dVisitor = Math.hypot(w.x - px, w.z - pz);
      const startled = rushing && dVisitor < 2.6;
      let want = w.yaw;
      let goalSpeed = 0.95;
      let goalY = w.y;

      if (sm.mode === "perch") {
        sm.timer -= dt;
        // a slow shuffle round on the flower now and then
        w.yaw += Math.sin(t * 0.4 + sm.ph) * 0.15 * dt;
        if (sm.timer < 0 || startled) {
          sm.mode = "takeoff";
          sm.timer = 1.1;
          if (sm.target) taken.current.delete(sm.target);
          sm.target = null;
          sm.speed = 0.2;
          if (startled) w.yaw = Math.atan2(w.x - px, w.z - pz); // away from the rush
        }
        w.perch += (1 - w.perch) * (1 - Math.exp(-dt * 5));
        w.boost += (0 - w.boost) * (1 - Math.exp(-dt * 3));
        w.bank *= Math.exp(-dt * 6);
        w.pitch *= Math.exp(-dt * 6);
        continue;
      }

      // flying: wander with layered slow turns, kept near home and on the island
      const wander = Math.sin(t * 0.37 + sm.ph) * 1.4 + Math.sin(t * 0.83 + sm.ph * 1.7) * 0.7 + Math.sin(t * 1.9 + sm.ph * 0.3) * 0.25;
      want = sm.ph + wander;
      const dh = Math.hypot(sm.home.x - w.x, sm.home.z - w.z);
      const pull = Math.min(1, Math.max(0, (dh - 3) / 4));
      if (pull > 0) want = want + angle(Math.atan2(sm.home.x - w.x, sm.home.z - w.z) - want) * pull;
      const rr = Math.hypot(w.x, w.z);
      if (rr > radius - 2.5) want = Math.atan2(-w.x, -w.z);
      goalY = 0.75 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.45 + sm.ph * 2.3));

      if (sm.mode === "takeoff") {
        sm.timer -= dt;
        goalY = w.y + 0.6;
        goalSpeed = 0.8;
        w.perch += (0 - w.perch) * (1 - Math.exp(-dt * 9));
        if (sm.timer < 0) {
          sm.mode = "fly";
          sm.timer = 5 + Math.random() * 9;
        }
      } else if (sm.mode === "fly") {
        w.perch += (0 - w.perch) * (1 - Math.exp(-dt * 9));
        sm.timer -= dt;
        if (sm.timer < 0) {
          sm.target = pickFlower(sm, 6);
          sm.mode = sm.target ? "land" : "fly";
          sm.timer = 4 + Math.random() * 6;
        }
      } else if (sm.mode === "land" && sm.target) {
        const f = sm.target;
        const dx = f.x - w.x;
        const dz = f.z - w.z;
        const d = Math.hypot(dx, dz);
        want = Math.atan2(dx, dz);
        goalSpeed = Math.min(0.95, Math.max(0.22, d * 0.9));
        goalY = d > 1.1 ? Math.max(0.7, f.y + 0.5) : f.y + (Math.max(0.7, f.y + 0.5) - f.y) * Math.max(0, (d - 0.1) / 1);
        if (d < 0.32) {
          // the last bit: settle straight down onto the flower
          const kk = 1 - Math.exp(-dt * 5);
          w.x += dx * kk;
          w.z += dz * kk;
          w.y += (f.y - w.y) * kk;
          w.perch += ((d < 0.08 ? 1 : 0.35) - w.perch) * (1 - Math.exp(-dt * 4));
          sm.speed *= Math.exp(-dt * 6);
          w.bank *= Math.exp(-dt * 6);
          w.pitch *= Math.exp(-dt * 6);
          w.yaw += sm.yawRate * dt * 0.3; // the turn it was in dies away as it settles
          sm.yawRate *= Math.exp(-dt * 5);
          if (d < 0.02 && Math.abs(w.y - f.y) < 0.02) {
            sm.mode = "perch";
            sm.timer = 4 + Math.random() * 7;
          }
          if (startled) {
            sm.mode = "takeoff";
            sm.timer = 1.1;
            taken.current.delete(f);
            sm.target = null;
          }
          continue;
        }
      }

      if (startled && sm.mode !== "takeoff") {
        want = Math.atan2(w.x - px, w.z - pz);
        goalSpeed = 2.2;
      }
      w.boost += ((startled ? 1 : 0) - w.boost) * (1 - Math.exp(-dt * 3));

      // turn with a limited rate and bank into it; pitch with the climb
      const yawRate = THREE.MathUtils.clamp(angle(want - w.yaw) * 2.2, -2.4, 2.4);
      sm.yawRate += (yawRate - sm.yawRate) * (1 - Math.exp(-dt * 4));
      w.yaw += sm.yawRate * dt;
      w.bank += (-sm.yawRate * 0.28 - w.bank) * (1 - Math.exp(-dt * 5));
      sm.speed += (goalSpeed - sm.speed) * (1 - Math.exp(-dt * 2));
      const vy = THREE.MathUtils.clamp((goalY - w.y) * 1.6, -0.7, 0.9);
      sm.vy += (vy - sm.vy) * (1 - Math.exp(-dt * 4));
      w.pitch += (-sm.vy * 0.45 - w.pitch) * (1 - Math.exp(-dt * 5));
      let nx = w.x + Math.sin(w.yaw) * sm.speed * dt;
      let nz = w.z + Math.cos(w.yaw) * sm.speed * dt;
      const nr = Math.hypot(nx, nz);
      if (nr > radius - 1) {
        nx = (nx / nr) * (radius - 1);
        nz = (nz / nr) * (radius - 1);
      }
      const solid = resolve(nx, nz, 0.3); // around the houses, not through them
      w.x = solid.x;
      w.z = solid.z;
      w.y = Math.max(0.25, w.y + sm.vy * dt);
    }
  });

  const glow = tod === "night" ? 0.85 : tod === "sunset" ? 0.2 : 0;
  return (
    <>
      {sims.map((sm, i) => (
        <Butterfly key={i} kind={sm.kind} wing={sm.wing} seed={seed + i * 7919} tod={tod} glow={glow} reduced={reduced} />
      ))}
    </>
  );
}
