"use client";

// Jemin's pencil-style drawings that still stand up in the world as cards: the quest props,
// the letters' hiding places, Mochi and the adopted cat. The solid 3D neighbourhood itself
// (houses, trees, street, lamps) lives in Solid.tsx. Everything here reads the quest state
// imperatively inside useFrame, like the rest of the scene.

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Emotion } from "../contracts/types";
import { resolve } from "../lib/colliders";
import { SPOTS, getQuest, player, walkTarget } from "../lib/quest";
import type { SpotId } from "../lib/quest";
import { mulberry32 } from "../lib/seed";
import type { TimeOfDay } from "../lib/visits";
import { svgToTexture } from "./kit";
import type { CutName, Kit, SpriteName, SpriteTex } from "./kit";
import { buildLot, buildPopupHouse, makeRamp } from "./Solid";
import type { PaperLayout } from "./layout";

export type { PaperLayout } from "./layout";
export { lampSpots } from "./layout";

const GROUND_Y = 0.02; // the lawn is at y = 0; stand-up drawings rest just above it

/** True when enough of the art loaded for the drawn props (otherwise Scene keeps its primitives). */
export const kitReady = (kit: Kit | null): kit is Kit =>
  !!kit && (["island-top", "cafe-building", "house-a", "tree-round"] as CutName[]).every((n) => kit.cut[n]);

// ----------------------------------------------------------------------------
// stand-up drawings (quest props, letters, Mochi): one transparent card, faces the visitor
// ----------------------------------------------------------------------------
function useBillboard(ref: React.RefObject<THREE.Object3D | null>) {
  useFrame(({ camera }) => {
    const o = ref.current;
    if (o) o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
  });
}

// Stand-up drawings are unlit, so the time of day tints them instead (white = day).
const tintColor = new THREE.Color(1, 1, 1);
export function setTint(tod: TimeOfDay) {
  tintColor.set(tod === "night" ? "#a8acd6" : tod === "sunset" ? "#ffdcc4" : "#ffffff");
}
export const cardMat = (tex: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ map: tex, color: tintColor.clone(), transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide });

function Prop({ art, width, x, z, y = 0 }: { art?: SpriteTex; width: number; x: number; z: number; y?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useBillboard(ref);
  const mat = useMemo(() => (art ? cardMat(art.tex) : null), [art]);
  if (!art || !mat) return null;
  const h = width / art.aspect;
  return (
    <mesh ref={ref} position={[x, GROUND_Y + y + h / 2, z]} scale={[width, h, 1]} material={mat}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

/** The four quest spots, drawn with Jemin's quest art. */
export function QuestProps({ kit }: { kit: Kit }) {
  const s = kit.sprite;
  const at = (id: SpotId) => SPOTS.find((p) => p.id === id)!;
  const garden = at("garden"), moving = at("moving"), bridge = at("bridge"), cushion = at("cushion");
  return (
    <>
      <Prop art={s["herb-patch"]} width={3.4} x={garden.x} z={garden.z} />
      <Prop art={s["plant-label"]} width={0.8} x={garden.x + 2.1} z={garden.z + 0.5} />
      <Prop art={s["house-cat-legs"]} width={2.3} x={moving.x + 0.7} z={moving.z} />
      <Prop art={s.boxes} width={1.7} x={moving.x - 1.5} z={moving.z + 0.3} />
      <Prop art={s["yarn-bridge"]} width={5.2} x={bridge.x} z={bridge.z} />
      <Prop art={s["window-seat"]} width={3.2} x={cushion.x} z={cushion.z} />
    </>
  );
}

// ----------------------------------------------------------------------------
// Mochi: follows the visitor, trots when they walk, and shows her mood
// ----------------------------------------------------------------------------
const POSE: Record<Emotion, SpriteName> = {
  calm: "mochi-sitting",
  happy: "mochi-purring",
  curious: "mochi-curious",
  embarrassed: "mochi-embarrassed",
  proud: "mochi-proud",
  sleepy: "mochi-sleepy",
};
const UNIT = 1.2 / 240; // world units per drawing unit (Mochi is ~1.2 tall: noticeable, not in the way)

export function Mochi({ kit, reduced }: { kit: Kit; reduced: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const blob = useRef<THREE.Mesh>(null);
  const mats = useMemo(() => {
    const m: Partial<Record<SpriteName, { mat: THREE.MeshBasicMaterial; aspect: number }>> = {};
    (Object.keys(kit.sprite) as SpriteName[]).filter((k) => k.startsWith("mochi")).forEach((k) => {
      const s = kit.sprite[k]!;
      m[k] = { mat: cardMat(s.tex), aspect: s.aspect };
    });
    return m;
  }, [kit]);
  const pos = useRef(new THREE.Vector3(0, GROUND_Y, 1));
  const started = useRef(false);

  useFrame(({ camera, clock }, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const yaw = camera.rotation.y;
    // left and a little ahead of the visitor
    const tx = camera.position.x - Math.sin(yaw) * 3.0 - Math.cos(yaw) * 1.6;
    const tz = camera.position.z - Math.cos(yaw) * 3.0 + Math.sin(yaw) * 1.6;
    if (!started.current) {
      pos.current.set(tx, GROUND_Y, tz);
      started.current = true;
    }
    const k = 1 - Math.exp(-3.2 * dt);
    pos.current.x += (tx - pos.current.x) * k;
    pos.current.z += (tz - pos.current.z) * k;
    const r = resolve(pos.current.x, pos.current.z, 0.45); // she cannot walk through walls either
    pos.current.x = r.x;
    pos.current.z = r.z;

    const moving = player.moving || !!walkTarget.current;
    const t = clock.elapsedTime;
    const name: SpriteName = moving && !reduced ? (Math.floor(t / 0.18) % 2 ? "mochi-walk-b" : "mochi-walk-a") : POSE[getQuest().mochi];
    const p = mats[name] ?? mats["mochi-sitting"];
    if (!p) return;
    if (mesh.material !== p.mat) mesh.material = p.mat;
    const h = 240 * UNIT;
    mesh.scale.set(h * p.aspect, h, 1);
    mesh.position.set(pos.current.x, GROUND_Y + h / 2 - 0.1, pos.current.z);
    mesh.rotation.y = Math.atan2(camera.position.x - pos.current.x, camera.position.z - pos.current.z);
    blob.current?.position.set(pos.current.x, 0.035, pos.current.z);
  });

  if (!mats["mochi-sitting"]) return null;
  return (
    <>
      <mesh ref={blob} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.6, 1]}>
        <circleGeometry args={[0.42, 18]} />
        <meshBasicMaterial color="#2b1a2a" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh ref={ref} material={mats["mochi-sitting"].mat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </>
  );
}

// ----------------------------------------------------------------------------
// the empty lot -> the adopted cat's new home (both solid 3D now)
// ----------------------------------------------------------------------------
export function PaperLot({ z, catSvg, reduced, tod }: { z: number; catSvg: string; reduced: boolean; tod: TimeOfDay }) {
  const ramp = useMemo(makeRamp, []);
  const lot = useMemo(() => buildLot(ramp), [ramp]);
  const built = useMemo(() => buildPopupHouse(tod, ramp), [tod, ramp]);
  const root = useRef<THREE.Group>(null);
  const lotRef = useRef<THREE.Group>(null);
  const houseRef = useRef<THREE.Group>(null);
  const catRef = useRef<THREE.Mesh>(null);
  const popAt = useRef<number | null>(null);
  const [cat, setCat] = useState<SpriteTex | null>(null);

  useEffect(() => {
    let live = true;
    svgToTexture(catSvg, 512).then((t) => live && setCat(t)).catch(() => {});
    return () => {
      live = false;
    };
  }, [catSvg]);
  const catMat = useMemo(() => (cat ? cardMat(cat.tex) : null), [cat]);

  useFrame(({ clock }) => {
    const q = getQuest();
    const t = clock.elapsedTime;
    const up = q.stage !== "quest";
    if (up && popAt.current === null) popAt.current = t;
    if (lotRef.current) lotRef.current.visible = !up;
    if (houseRef.current) {
      let s = 0.0001;
      if (up) {
        const p = reduced ? 1 : Math.min(1, (t - (popAt.current ?? t)) / 0.9);
        s = 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2); // ease-out-back "pop"
      }
      houseRef.current.scale.setScalar(Math.max(s, 0.0001));
      const seal = houseRef.current.getObjectByName("door-seal");
      if (seal) seal.visible = q.stage !== "open"; // the wax seal breaks when the door opens
    }
    if (catRef.current && !reduced) catRef.current.rotation.z = Math.sin(t * 3) * 0.1; // waving hello
  });

  return (
    <group ref={root} position={[0, 0, z]}>
      <group ref={lotRef}>
        <primitive object={lot} />
      </group>
      <group ref={houseRef} scale={0.0001}>
        <primitive object={built.group} />
        {/* the adopted cat, waving from the window */}
        {catMat && cat && (
          <mesh ref={catRef} position={built.catAt} scale={[0.95, 0.95 / cat.aspect, 1]} material={catMat}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/** Fireflies: soft butter glows drifting over the street (a night visit). */
function Fireflies({ seed, reduced }: { seed: number; reduced: boolean }) {
  const COUNT = 44;
  const ref = useRef<THREE.Points>(null);
  const tex = useMemo(() => new THREE.TextureLoader().load("/assets/world/firefly.png"), []);
  const data = useMemo(() => {
    const r = mulberry32(seed ^ 0xf1f1);
    const base = new Float32Array(COUNT * 3);
    const phase = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      base[i * 3] = (r() - 0.5) * 22;
      base[i * 3 + 1] = 0.5 + r() * 2.6;
      base[i * 3 + 2] = 6 - r() * 20;
      phase[i] = r() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
    return { geo, base, phase };
  }, [seed]);
  useFrame(({ clock }) => {
    if (reduced || !ref.current) return; // calm mode: they hang still
    const t = clock.elapsedTime;
    const pos = data.geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < COUNT; i++) {
      const ph = data.phase[i];
      pos.setXYZ(
        i,
        data.base[i * 3] + Math.sin(t * 0.35 + ph) * 0.9,
        data.base[i * 3 + 1] + Math.sin(t * 0.8 + ph * 2) * 0.3,
        data.base[i * 3 + 2] + Math.cos(t * 0.3 + ph) * 0.9,
      );
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={data.geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={0.55} color="#ffe9a0" transparent depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

// ----------------------------------------------------------------------------
export function PaperWorld({ kit, layout, tod, reduced }: { kit: Kit; layout: PaperLayout; tod: TimeOfDay; reduced: boolean }) {
  return (
    <>
      <QuestProps kit={kit} />
      {tod === "night" && <Fireflies seed={layout.seed} reduced={reduced} />}
    </>
  );
}
