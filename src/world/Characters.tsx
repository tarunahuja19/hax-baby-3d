"use client";

// Sculpted 3D characters and the letters: Mochi the postmaster cat (rounded body, head, ears,
// whiskers, bell collar and cap, a walk cycle, a tail that wags, and a pose for each mood), the
// adopted cat waving from its new window, and the runaway letters as real wax-sealed envelopes.
// All of it is built in code from a few primitives; no model files.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Emotion } from "../contracts/types";
import { resolve } from "../lib/colliders";
import { getQuest, player, walkTarget } from "../lib/quest";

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
export function CatModel({ fur, belly = "#fff1d6", hat = false, mood = "calm", walking = false, reduced = false, wave = false }: CatProps) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const eyes = useRef<(THREE.Mesh | null)[]>([]);
  const cheeks = useRef<THREE.Mesh[]>([]);
  const legs = useRef<(THREE.Mesh | null)[]>([]);
  const pawWave = useRef<THREE.Group>(null);
  const cur = useRef({ ...MOODS.calm });
  const m = useMemo(
    () => ({
      fur: std(fur, 0.92),
      belly: std(belly, 0.92),
      pink: std("#f4a5b3", 0.7),
      dark: std("#2b1a2a", 0.25),
      hat: std("#c9575f", 0.7),
      gold: std("#f0c24b", 0.25, 0.85),
      collar: std("#b87579", 0.6),
      blush: new THREE.MeshBasicMaterial({ color: "#ff8fa3", transparent: true, opacity: 0, depthWrite: false }),
    }),
    [fur, belly],
  );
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
      // squash and stretch with each stride
      const sq = walking && !calm ? 1 + stride * 0.04 : 1;
      root.current.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    }
    if (body.current) body.current.scale.z = c.chest;
    if (head.current) {
      head.current.rotation.z = c.tilt;
      head.current.rotation.x = c.nod;
    }
    if (tail.current) tail.current.rotation.y = calm ? 0.3 : Math.sin(t * (1.5 + c.wag * 2.2)) * (0.25 + c.wag * 0.12) + 0.2;
    eyes.current.forEach((e) => e?.scale.set(1, Math.max(0.12, c.eye), 1));
    m.blush.opacity = c.cheeks * 0.75;
    cheeks.current.forEach((ch) => (ch.visible = c.cheeks > 0.05));
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = walking && !calm ? Math.sin(t * 11 + (i % 2 ? Math.PI : 0)) * 0.7 : 0;
    });
    if (pawWave.current) pawWave.current.rotation.z = wave && !calm ? -0.9 + Math.sin(t * 6) * 0.45 : 0;
  });

  return (
    <group ref={root}>
      <group ref={body}>
        <mesh material={m.fur} position={[0, 0.27, 0]} scale={[1, 0.92, 1.18]} castShadow receiveShadow>
          <sphereGeometry args={[0.28, 20, 14]} />
        </mesh>
        <mesh material={m.belly} position={[0, 0.25, 0.16]} scale={[0.78, 0.85, 0.5]} castShadow>
          <sphereGeometry args={[0.22, 16, 12]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`h${s}`} material={m.fur} position={[s * 0.2, 0.14, -0.06]} castShadow>
            <sphereGeometry args={[0.13, 12, 10]} />
          </mesh>
        ))}
        {[-1, 1].map((s, i) => {
          const arm = wave && s > 0;
          return (
            <group key={`l${s}`} ref={arm ? pawWave : undefined} position={[s * 0.1, 0.22, 0.2]}>
              <mesh ref={(e) => void (legs.current[i] = e)} material={m.fur} position={[0, -0.11, 0]} castShadow>
                <capsuleGeometry args={[0.05, 0.14, 4, 8]} />
              </mesh>
              <mesh material={m.belly} position={[0, -0.22, 0.02]}>
                <sphereGeometry args={[0.055, 10, 8]} />
              </mesh>
            </group>
          );
        })}
        {/* the collar and its bell */}
        <mesh material={m.collar} position={[0, 0.46, 0.09]} rotation={[1.2, 0, 0]}>
          <torusGeometry args={[0.15, 0.022, 8, 20]} />
        </mesh>
        <mesh material={m.gold} position={[0, 0.4, 0.22]} castShadow>
          <sphereGeometry args={[0.035, 12, 10]} />
        </mesh>
        <group ref={tail} position={[0, 0.2, -0.28]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} material={i === 4 ? m.belly : m.fur} position={[Math.sin(i * 0.6) * 0.07 * i, 0.05 + i * 0.07, -0.05 - i * 0.04]} castShadow>
              <sphereGeometry args={[0.055 - i * 0.004, 10, 8]} />
            </mesh>
          ))}
        </group>

        <group ref={head} position={[0, 0.64, 0.1]}>
          <mesh material={m.fur} scale={[1.1, 0.95, 1]} castShadow>
            <sphereGeometry args={[0.24, 22, 16]} />
          </mesh>
          <mesh material={m.belly} position={[0, -0.07, 0.2]} scale={[1.2, 0.8, 0.8]}>
            <sphereGeometry args={[0.1, 14, 10]} />
          </mesh>
          <mesh material={m.pink} position={[0, -0.03, 0.285]} scale={[1.2, 0.8, 0.8]}>
            <sphereGeometry args={[0.025, 8, 6]} />
          </mesh>
          {[-1, 1].map((s, i) => (
            <group key={`e${s}`}>
              <mesh ref={(e) => void (eyes.current[i] = e)} material={m.dark} position={[s * 0.095, 0.03, 0.205]}>
                <sphereGeometry args={[0.038, 14, 10]} />
              </mesh>
              <mesh position={[s * 0.095, 0.043, 0.238]}>
                <sphereGeometry args={[0.011, 6, 6]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh ref={(e) => void (e && (cheeks.current[i] = e))} material={m.blush} position={[s * 0.15, -0.04, 0.17]} rotation={[0, s * 0.5, 0]}>
                <circleGeometry args={[0.04, 14]} />
              </mesh>
              {/* ears */}
              <mesh material={m.fur} position={[s * 0.15, 0.2, 0]} rotation={[0, 0, -s * 0.35]} castShadow>
                <coneGeometry args={[0.085, 0.17, 4]} />
              </mesh>
              <mesh material={m.pink} position={[s * 0.15, 0.19, 0.03]} rotation={[0, 0, -s * 0.35]}>
                <coneGeometry args={[0.05, 0.11, 4]} />
              </mesh>
              {/* whiskers */}
              {[-0.025, 0, 0.025].map((dy, j) => (
                <mesh key={j} material={m.belly} position={[s * 0.19, -0.05 + dy, 0.2]} rotation={[0, 0, s * (Math.PI / 2 - 0.15 + j * 0.15)]}>
                  <cylinderGeometry args={[0.003, 0.003, 0.18, 4]} />
                </mesh>
              ))}
            </group>
          ))}
          {hat && (
            <group position={[0, 0.2, -0.02]} rotation={[0.12, 0, 0]}>
              <mesh material={m.hat} position={[0, 0.06, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.17, 0.12, 16]} />
              </mesh>
              <mesh material={m.hat} position={[0, 0.0, 0.06]} scale={[1, 0.18, 1]}>
                <cylinderGeometry args={[0.19, 0.19, 0.1, 16, 1, false, -Math.PI / 2, Math.PI]} />
              </mesh>
              <mesh material={m.gold} position={[0, 0.07, 0.165]}>
                <sphereGeometry args={[0.025, 10, 8]} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------- Mochi
const FUR = "#f0a050";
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

/** Mochi follows the visitor, trots when they walk, and shows her mood. */
export function Mochi3D({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const pos = useRef(new THREE.Vector3(0, 0, 1));
  const started = useRef(false);
  const state = useRef<{ mood: Emotion; walking: boolean }>({ mood: "calm", walking: false });
  const { camera } = useThree();
  const [, setTick] = useState(0); // re-render when her mood or gait changes, so the model gets the new props

  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    const yaw = camera.rotation.y;
    // left and a little ahead of the visitor
    const tx = camera.position.x - Math.sin(yaw) * 3.0 - Math.cos(yaw) * 1.6;
    const tz = camera.position.z - Math.cos(yaw) * 3.0 + Math.sin(yaw) * 1.6;
    if (!started.current) {
      pos.current.set(tx, 0, tz);
      started.current = true;
    }
    const k = 1 - Math.exp(-3.2 * dt);
    pos.current.x += (tx - pos.current.x) * k;
    pos.current.z += (tz - pos.current.z) * k;
    const r = resolve(pos.current.x, pos.current.z, 0.45); // she cannot walk through walls either
    pos.current.x = r.x;
    pos.current.z = r.z;
    g.position.set(pos.current.x, 0.02, pos.current.z);
    // turn to face the visitor, smoothly
    const want = Math.atan2(camera.position.x - pos.current.x, camera.position.z - pos.current.z);
    const diff = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y));
    g.rotation.y += diff * Math.min(1, 5 * dt);
    shadow.current?.position.set(pos.current.x, 0.03, pos.current.z);

    const walking = player.moving || !!walkTarget.current;
    const mood = getQuest().mochi;
    if (state.current.mood !== mood || state.current.walking !== walking) {
      state.current = { mood, walking };
      setTick((n) => n + 1);
    }
    void clock;
  });

  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.7, 1]}>
        <planeGeometry args={[1.5, 1.5]} />
        <meshBasicMaterial map={contactShadow()} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={ref} scale={1.35}>
        <CatModel fur={FUR} hat mood={state.current.mood} walking={state.current.walking} reduced={reduced} />
      </group>
    </>
  );
}

// ---------------------------------------------------------------------------- the adopted cat
/** The adopted cat, sitting on the window sill and waving hello. */
export function WindowCat({ fur, reduced }: { fur: string; reduced: boolean }) {
  return (
    <group scale={0.95}>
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
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-0.4, 0.26, 0.032, 0.4, 0.26, 0.032, 0, -0.06, 0.032], 3));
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
        <boxGeometry args={[0.8, 0.54, 0.05]} />
        <meshStandardMaterial color="#fff1cb" roughness={0.6} />
      </mesh>
      <mesh geometry={flap}>
        <meshStandardMaterial color="#f8c9ba" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.02, 0.035]}>
        <planeGeometry args={[0.34, 0.34]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.08, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.035, 16]} />
        <meshPhysicalMaterial color="#b87579" roughness={0.3} clearcoat={0.8} />
      </mesh>
    </group>
  );
}
