"use client";

// Characters and the letters: Mochi the postmaster cat (the rigged "Cat Walk" model, see
// MochiCat.tsx), the small sculpted cats (the adopted cat waving from its new window and the hidden
// kittens, built in code from a few primitives) and the runaway letters as wax-sealed envelopes.

import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Emotion } from "../contracts/types";
import { resolve } from "../lib/colliders";
import { getQuest } from "../lib/quest";
import { MochiCat } from "./MochiCat";
import type { CatDrive } from "./MochiCat";

const std = (color: string, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

type Mood = { eye: number; lift: number; tilt: number; nod: number; chest: number; cheeks: number; wag: number; squint: number };
const MOODS: Record<Emotion, Mood> = {
  calm: { eye: 1, lift: 0, tilt: 0, nod: 0, chest: 1, cheeks: 0, wag: 0.5, squint: 0 },
  happy: { eye: 0.4, lift: 0.04, tilt: 0.05, nod: -0.05, chest: 1.05, cheeks: 0.3, wag: 2.2, squint: 1 },
  curious: { eye: 1.3, lift: 0, tilt: 0.3, nod: -0.05, chest: 1, cheeks: 0, wag: 0.9, squint: 0 },
  embarrassed: { eye: 0.8, lift: -0.02, tilt: -0.1, nod: 0.18, chest: 0.95, cheeks: 1, wag: 0.3, squint: 0 },
  proud: { eye: 1, lift: 0.03, tilt: 0, nod: -0.18, chest: 1.18, cheeks: 0, wag: 1.2, squint: 0 },
  sleepy: { eye: 0.22, lift: -0.03, tilt: 0.08, nod: 0.22, chest: 0.95, cheeks: 0, wag: 0.25, squint: 0 },
};

type CatProps = {
  fur: string;
  belly?: string;
  hat?: boolean;
  mood?: Emotion;
  walking?: boolean;
  reduced?: boolean;
  wave?: boolean;
};

/** A sitting / trotting cat facing +z. Origin on the ground between the paws. */
export function CatModel({ fur, belly = "#fff4e2", hat = false, mood = "calm", walking = false, reduced = false, wave = false }: CatProps) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const eyes = useRef<(THREE.Group | null)[]>([]);
  const cheeks = useRef<THREE.Mesh[]>([]);
  const legs = useRef<(THREE.Mesh | null)[]>([]);
  const pawWave = useRef<THREE.Group>(null);
  const cur = useRef({ ...MOODS.calm });
  const m = useMemo(() => {
    const furC = new THREE.Color(fur);
    return {
      fur: std(fur, 0.95),
      belly: std(belly, 0.95),
      stripe: std(furC.clone().multiplyScalar(0.62).getStyle(), 0.95),
      pink: std("#f7a9b8", 0.6),
      dark: new THREE.MeshPhysicalMaterial({ color: "#241524", roughness: 0.12, metalness: 0, clearcoat: 1 }),
      hat: std("#c9575f", 0.7),
      gold: std("#f0c24b", 0.25, 0.85),
      collar: std("#b87579", 0.6),
      blush: new THREE.MeshBasicMaterial({ color: "#ff8fa3", transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }),
    };
  }, [fur, belly]);
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const goal = MOODS[mood];
    const k = 1 - Math.exp(-6 * Math.min(dt, 0.1));
    const c = cur.current;
    (Object.keys(goal) as (keyof Mood)[]).forEach((key) => (c[key] += (goal[key] - c[key]) * k));

    const calm = reduced; // calm mode: poses still change, but nothing bobs, wags or trots
    const stride = walking && !calm ? Math.sin(t * 11) : 0;
    if (root.current) {
      root.current.position.y = walking && !calm ? Math.abs(stride) * 0.035 : c.lift;
      const sq = walking && !calm ? 1 + stride * 0.04 : 1; // squash and stretch with each stride
      root.current.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    }
    if (body.current) body.current.scale.z = c.chest;
    if (head.current) {
      head.current.rotation.z = c.tilt + (calm ? 0 : Math.sin(t * 1.2) * 0.025); // a tiny idle head tilt
      head.current.rotation.x = c.nod;
    }
    if (tail.current) tail.current.rotation.y = calm ? 0.3 : Math.sin(t * (1.5 + c.wag * 2.2)) * (0.25 + c.wag * 0.12) + 0.2;
    eyes.current.forEach((e) => e?.scale.set(1, Math.max(0.12, c.eye), 1));
    m.blush.opacity = 0.35 + c.cheeks * 0.45; // a little blush always, more when shy or happy
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = walking && !calm ? Math.sin(t * 11 + (i % 2 ? Math.PI : 0)) * 0.7 : 0;
    });
    if (pawWave.current) pawWave.current.rotation.z = wave && !calm ? -0.9 + Math.sin(t * 6) * 0.45 : 0;
  });

  return (
    <group ref={root}>
      <group ref={body}>
        {/* a small, round, fluffy body */}
        <mesh material={m.fur} position={[0, 0.21, 0]} scale={[0.8, 0.95, 1.1]} castShadow receiveShadow>
          <sphereGeometry args={[0.23, 24, 18]} />
        </mesh>
        <mesh material={m.belly} position={[0, 0.2, 0.13]} scale={[0.7, 0.85, 0.5]} castShadow>
          <sphereGeometry args={[0.17, 18, 14]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`h${s}`} material={m.fur} position={[s * 0.13, 0.1, -0.04]} castShadow>
            <sphereGeometry args={[0.1, 14, 12]} />
          </mesh>
        ))}
        {/* tiny round front paws */}
        {[-1, 1].map((s, i) => {
          const arm = wave && s > 0;
          return (
            <group key={`l${s}`} ref={arm ? pawWave : undefined} position={[s * 0.07, 0.18, 0.17]}>
              <mesh ref={(e) => void (legs.current[i] = e)} material={m.fur} position={[0, -0.1, 0]} castShadow>
                <capsuleGeometry args={[0.055, 0.1, 4, 10]} />
              </mesh>
              <mesh material={m.belly} position={[0, -0.18, 0.02]} scale={[1, 0.8, 1.1]}>
                <sphereGeometry args={[0.06, 12, 10]} />
              </mesh>
            </group>
          );
        })}
        {/* collar and a shiny bell */}
        <mesh material={m.collar} position={[0, 0.37, 0.07]} rotation={[1.15, 0, 0]}>
          <torusGeometry args={[0.12, 0.02, 8, 22]} />
        </mesh>
        <mesh material={m.gold} position={[0, 0.32, 0.17]} castShadow>
          <sphereGeometry args={[0.035, 14, 12]} />
        </mesh>
        {/* a perky curled tail with a cream tip */}
        <group ref={tail} position={[0, 0.18, -0.24]} scale={0.85}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} material={i === 5 ? m.belly : m.fur} position={[Math.sin(i * 0.55) * 0.09, 0.05 + i * 0.075, -0.04 - Math.sin(i * 0.4) * 0.06]} castShadow>
              <sphereGeometry args={[0.058 - i * 0.003, 12, 10]} />
            </mesh>
          ))}
        </group>

        {/* a big head: a cat's cuteness lives in the head, so it is nearly as wide as the body */}
        <group ref={head} position={[0, 0.52, 0.08]} scale={0.86}>
          <mesh material={m.fur} scale={[1.18, 1, 1]} castShadow>
            <sphereGeometry args={[0.3, 28, 20]} />
          </mesh>
          {/* forehead stripes */}
          {[-0.05, 0, 0.05].map((x, i) => (
            <mesh key={`s${i}`} material={m.stripe} position={[x, 0.255 - Math.abs(x) * 0.5, 0.15]} rotation={[0.9, 0, x * 3]} scale={[1, 1.4 - Math.abs(x) * 6, 1]}>
              <capsuleGeometry args={[0.009, 0.05, 3, 6]} />
            </mesh>
          ))}
          {/* a small cream muzzle, a button nose and a tiny smile */}
          <mesh material={m.belly} position={[0, -0.085, 0.255]} scale={[1.3, 0.8, 0.7]}>
            <sphereGeometry args={[0.09, 16, 12]} />
          </mesh>
          <mesh material={m.pink} position={[0, -0.05, 0.325]} scale={[1.3, 0.85, 0.8]}>
            <sphereGeometry args={[0.022, 10, 8]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={`m${s}`} material={m.dark} position={[s * 0.03, -0.098, 0.318]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.03, 0.005, 6, 14, Math.PI]} />
            </mesh>
          ))}
          {[-1, 1].map((s, i) => (
            <group key={`e${s}`}>
              {/* big, glossy, wide-set eyes with two sparkles each */}
              <group ref={(e) => void (eyes.current[i] = e)} position={[s * 0.125, 0.015, 0.25]}>
                <mesh material={m.dark} scale={[0.95, 1.2, 0.55]}>
                  <sphereGeometry args={[0.062, 18, 14]} />
                </mesh>
                <mesh position={[s * -0.012, 0.028, 0.034]}>
                  <sphereGeometry args={[0.02, 10, 8]} />
                  <meshBasicMaterial color="#ffffff" toneMapped={false} />
                </mesh>
                <mesh position={[s * 0.016, -0.02, 0.036]}>
                  <sphereGeometry args={[0.009, 8, 6]} />
                  <meshBasicMaterial color="#ffffff" toneMapped={false} />
                </mesh>
              </group>
              <mesh ref={(e) => void (e && (cheeks.current[i] = e))} material={m.blush} position={[s * 0.19, -0.065, 0.2]} rotation={[0, s * 0.7, 0]}>
                <circleGeometry args={[0.05, 16]} />
              </mesh>
              {/* round ears with pink insides */}
              <mesh material={m.fur} position={[s * 0.17, 0.25, -0.01]} rotation={[0, 0, -s * 0.4]} castShadow>
                <coneGeometry args={[0.1, 0.17, 14]} />
              </mesh>
              <mesh material={m.pink} position={[s * 0.17, 0.235, 0.03]} rotation={[0, 0, -s * 0.4]}>
                <coneGeometry args={[0.06, 0.11, 12]} />
              </mesh>
              {/* whiskers */}
              {[-0.02, 0.012, 0.045].map((dy, j) => (
                <mesh key={j} material={m.belly} position={[s * 0.2, -0.085 + dy, 0.22]} rotation={[0, 0, s * (Math.PI / 2 - 0.2 + j * 0.2)]}>
                  <cylinderGeometry args={[0.0028, 0.0028, 0.16, 4]} />
                </mesh>
              ))}
            </group>
          ))}
          {hat && (
            <group position={[0.02, 0.27, -0.02]} rotation={[0.12, 0, -0.14]}>
              <mesh material={m.hat} position={[0, 0.06, 0]} castShadow>
                <cylinderGeometry args={[0.13, 0.16, 0.12, 18]} />
              </mesh>
              <mesh material={m.hat} position={[0, 0.0, 0.06]} scale={[1, 0.18, 1]}>
                <cylinderGeometry args={[0.18, 0.18, 0.1, 18, 1, false, -Math.PI / 2, Math.PI]} />
              </mesh>
              <mesh material={m.gold} position={[0, 0.07, 0.155]}>
                <sphereGeometry args={[0.024, 10, 8]} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------- Mochi
let blobTex: THREE.CanvasTexture | null = null;
/** A soft radial contact shadow (never a hard flat disc). */
export function contactShadow() {
  if (blobTex) return blobTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, "rgba(30,15,30,0.55)");
    r.addColorStop(0.55, "rgba(30,15,30,0.22)");
    r.addColorStop(1, "rgba(30,15,30,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}

/**
 * Mochi follows the visitor and shows her mood. She is the rigged cat model (MochiCat.tsx): she
 * walks the way she is going when she is on the move, and turns round to face the visitor when she
 * stops. The walk speed, rest pose and little bone movements are worked out in MochiCat.
 */
export function Mochi3D({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const pos = useRef(new THREE.Vector3(0, 0, 1));
  const vel = useRef({ x: 0, z: 0 });
  const camYaw = useRef(0);
  const started = useRef(false);
  const drive = useRef<CatDrive>({ mood: "calm" });
  const { camera } = useThree();
  const ndc = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    const g = ref.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.1);
    // Where she wants to be: ahead of the visitor and just right of centre (clear of the chat panel, high enough in the frame), measured from a SMOOTHED
    // view direction, so a quick turn or a snap turn swings her round in an arc instead of flinging her.
    if (!started.current) camYaw.current = camera.rotation.y;
    camYaw.current += Math.atan2(Math.sin(camera.rotation.y - camYaw.current), Math.cos(camera.rotation.y - camYaw.current)) * (1 - Math.exp(-4 * dt));
    const yaw = camYaw.current;
    const cx = camera.position.x;
    const cz = camera.position.z;
    let tx = cx - Math.sin(yaw) * 3.7 + Math.cos(yaw) * 0.35;
    let tz = cz - Math.cos(yaw) * 3.7 - Math.sin(yaw) * 0.35;
    // keep that spot in plain sight: walk the line from the visitor and stop short of the first wall,
    // so she is never parked inside or behind a house
    const steps = 14;
    let fx = cx;
    let fz = cz;
    for (let i = 1; i <= steps; i++) {
      const sx = cx + ((tx - cx) * i) / steps;
      const sz = cz + ((tz - cz) * i) / steps;
      const r = resolve(sx, sz, 0.45);
      if (Math.abs(r.x - sx) + Math.abs(r.z - sz) > 0.01) break;
      fx = sx;
      fz = sz;
    }
    if (Math.hypot(fx - cx, fz - cz) > 1.1) {
      tx = fx;
      tz = fz;
    }
    if (!started.current) {
      pos.current.set(tx, 0, tz);
      g.rotation.y = Math.atan2(cx - tx, cz - tz);
      started.current = true;
    }
    // lost her (out of view and far from her spot, e.g. after a long auto-walk round a house)? she
    // pops back to it while nobody is looking, so she is never left behind
    ndc.set(pos.current.x, 0.3, pos.current.z).project(camera);
    const inView = Math.abs(ndc.x) < 1.05 && Math.abs(ndc.y) < 1.05 && ndc.z < 1;
    if (!inView && Math.hypot(tx - pos.current.x, tz - pos.current.z) > 3.5) {
      pos.current.set(tx, 0, tz);
      vel.current.x = vel.current.z = 0;
    }
    // a critically damped spring toward her spot: smooth starts and stops, no overshoot, no jumps
    const px = pos.current.x;
    const pz = pos.current.z;
    const w = 4.2;
    vel.current.x += (w * w * (tx - px) - 2 * w * vel.current.x) * dt;
    vel.current.z += (w * w * (tz - pz) - 2 * w * vel.current.z) * dt;
    const sp0 = Math.hypot(vel.current.x, vel.current.z);
    if (sp0 > 4.5) {
      vel.current.x *= 4.5 / sp0;
      vel.current.z *= 4.5 / sp0;
    }
    const r = resolve(px + vel.current.x * dt, pz + vel.current.z * dt, 0.45); // she cannot walk through walls either
    pos.current.x = r.x;
    pos.current.z = r.z;
    if (dt > 0) {
      vel.current.x = (r.x - px) / dt; // what she really did (walls included) is what she walks at
      vel.current.z = (r.z - pz) / dt;
    }
    g.position.set(pos.current.x, 0.02, pos.current.z);
    shadow.current?.position.set(pos.current.x, 0.03, pos.current.z);

    // which way to face: where she is going while she walks, the visitor when she stands
    const speed = Math.hypot(vel.current.x, vel.current.z);
    const toVisitor = Math.atan2(camera.position.x - pos.current.x, camera.position.z - pos.current.z);
    const travel = Math.atan2(vel.current.x, vel.current.z);
    const m = Math.min(1, Math.max(0, (speed - 0.12) / 0.35));
    const blend = toVisitor + Math.atan2(Math.sin(travel - toVisitor), Math.cos(travel - toVisitor)) * m;
    const diff = Math.atan2(Math.sin(blend - g.rotation.y), Math.cos(blend - g.rotation.y));
    // smooth yaw: eased, and never faster than a cat can swing round
    const step = THREE.MathUtils.clamp(diff * (1 - Math.exp(-6 * dt)), -7 * dt, 7 * dt);
    g.rotation.y += step;

    drive.current.mood = getQuest().mochi;
  });

  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.7, 1]}>
        <planeGeometry args={[1.5, 1.5]} />
        <meshBasicMaterial map={contactShadow()} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={ref}>
        <Suspense fallback={null}>
          <MochiCat drive={drive} reduced={reduced} />
        </Suspense>
      </group>
    </>
  );
}

// ---------------------------------------------------------------------------- the adopted cat
/** The adopted cat, sitting on the window sill and waving hello. */
export function WindowCat({ fur, reduced }: { fur: string; reduced: boolean }) {
  return (
    <group scale={0.85}>
      <CatModel fur={fur} mood="happy" wave reduced={reduced} />
    </group>
  );
}

// ---------------------------------------------------------------------------- the letters
function letterTex(letter: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = "#592a35";
    g.font = "800 96px Fraunces, Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(letter, 64, 70);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A runaway letter: a real envelope with a wax seal, hovering and turning to be read. */
export function Envelope3D({ x, z, letter, reduced }: { x: number; z: number; letter: string; reduced: boolean }) {
  const g = useRef<THREE.Group>(null);
  const foundAt = useRef<number | null>(null);
  const { camera } = useThree();
  const tex = useMemo(() => letterTex(letter), [letter]);
  const flap = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-0.32, 0.215, 0.026, 0.32, 0.215, 0.026, 0, -0.05, 0.026], 3));
    geo.computeVertexNormals();
    return geo;
  }, []);
  useEffect(() => () => { tex.dispose(); flap.dispose(); }, [tex, flap]);

  useFrame(({ clock }) => {
    const node = g.current;
    if (!node) return;
    const t = clock.elapsedTime;
    const found = getQuest().found.includes(letter as never);
    if (found && foundAt.current === null) foundAt.current = t;
    let s = 1;
    if (foundAt.current !== null) {
      const age = t - foundAt.current;
      s = age < 0.12 ? 1 + age * 2.5 : Math.max(0, 1.3 - (age - 0.12) * 6); // squash-pop then gone
    }
    node.visible = s > 0.02;
    node.scale.setScalar(Math.max(s, 0.001));
    node.position.y = reduced ? 1.4 : 1.4 + Math.sin(t * 2 + x) * 0.12;
    node.lookAt(camera.position.x, node.position.y, camera.position.z); // always readable
    if (!reduced) node.rotateZ(Math.sin(t * 1.3 + x) * 0.12);
  });

  return (
    <group ref={g} position={[x, 1.4, z]}>
      <mesh castShadow>
        <boxGeometry args={[0.64, 0.43, 0.04]} />
        <meshStandardMaterial color="#fff1cb" roughness={0.6} />
      </mesh>
      <mesh geometry={flap}>
        <meshStandardMaterial color="#f8c9ba" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.045, 0.028]}>
        <planeGeometry args={[0.26, 0.26]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.115, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.052, 0.052, 0.03, 16]} />
        <meshPhysicalMaterial color="#b87579" roughness={0.3} clearcoat={0.8} />
      </mesh>
    </group>
  );
}
