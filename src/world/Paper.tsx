"use client";

// The paper-diorama world built from Jemin's pencil-style art (see
// public/assets/world/index.md and quests/index.md). Everything reads the quest
// state imperatively inside useFrame, like the primitive fallback in Scene.tsx.

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Emotion } from "../contracts/types";
import { SPOTS, getQuest, player, setLamps, walkTarget } from "../lib/quest";
import type { SpotId } from "../lib/quest";
import { mulberry32 } from "../lib/seed";
import { applyNight } from "../lib/three/loadCutout";
import type { TimeOfDay } from "../lib/visits";
import { svgToTexture } from "./kit";
import type { CutName, Kit, SpriteName, SpriteTex } from "./kit";
import { cloneAt, matrixAt, mergeInstances } from "./mergeCutout";

export type PaperLayout = {
  seed: number;
  scale: number; // houses shrink when the street gets long
  houses: { x: number; z: number }[];
  lotZ: number;
  trees: { x: number; z: number; s: number }[];
};

const GROUND_Y = 0.13; // the island meadow card is ~0.12 thick; things stand on top of it

/** True when enough of the art loaded to build the diorama (otherwise Scene keeps its primitives). */
export const kitReady = (kit: Kit | null): kit is Kit =>
  !!kit && (["island-top", "cafe-building", "house-a", "tree-round"] as CutName[]).every((n) => kit.cut[n]);

/** Where the street lamps stand (alternating sides, every 4.5 m, never right at the lot). */
export function lampSpots(L: PaperLayout): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let z = 0.5, i = 0; z > L.lotZ + 2; z -= 4.5, i++) out.push({ x: i % 2 ? 2.1 : -2.1, z });
  return out.slice(0, 4);
}

// ----------------------------------------------------------------------------
// static world: meadow, street, café, houses, trees, bushes, flowers, lamps, sign
// ----------------------------------------------------------------------------
function buildStatic(kit: Kit, L: PaperLayout, tod: TimeOfDay): THREE.Group {
  const night = tod === "night";
  const g = new THREE.Group();
  const c = kit.cut;
  const rnd = mulberry32(L.seed ^ 0x51ed);

  // crossed pair of cards, so a standing piece reads from every side
  const cross = (x: number, z: number, s: number, rot = 0) => [
    matrixAt(x, GROUND_Y, z, rot, s),
    matrixAt(x, GROUND_Y, z, rot + Math.PI / 2, s),
  ];
  const scatter = (name: CutName, mats: THREE.Matrix4[]) => {
    const src = c[name];
    if (src && mats.length) g.add(mergeInstances(src, mats));
  };

  // meadow (flat card, covers the street area of the island)
  if (c["island-top"]) {
    const m = cloneAt(c["island-top"], [0, 0.003, 6.4], 0, 3.2);
    m.rotation.x = -Math.PI / 2;
    g.add(m);
  }

  // cobbled street from the café to the lot (tiles lie flat; art x runs along world -z)
  if (c["street-tile"]) {
    const s = 2;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, Math.PI / 2, 0, "YXZ"));
    const mats: THREE.Matrix4[] = [];
    const n = Math.ceil((4.8 - (L.lotZ + 1.5)) / s) + 1;
    for (let i = 0; i < n; i++) {
      mats.push(new THREE.Matrix4().compose(new THREE.Vector3(0.8 * s, 0.125, 4.8 - i * s), q, new THREE.Vector3(s, s, s)));
    }
    scatter("street-tile", mats);
  }

  // the café at the start of the street, turned to face it
  if (c["cafe-building"]) {
    const cafe = cloneAt(c["cafe-building"], [0, GROUND_Y, 7.8], Math.PI, 1.15);
    applyNight(cafe, night); // windows glow warm at night
    g.add(cafe);
  }

  // houses along the street, doors toward the street
  const types: CutName[] = ["house-a", "house-b", "house-c", "house-d"];
  L.houses.forEach((h) => {
    const t = c[types[Math.floor(rnd() * types.length)]];
    if (!t) return;
    const house = cloneAt(t, [h.x, GROUND_Y, h.z], h.x > 0 ? -Math.PI / 2 : Math.PI / 2, L.scale);
    applyNight(house, night);
    g.add(house);
  });

  // trees (three kinds), bushes and flowers
  const treeKinds: CutName[] = ["tree-round", "tree-pine", "tree-blossom"];
  const byKind = new Map<CutName, THREE.Matrix4[]>();
  L.trees.forEach((t) => {
    const k = treeKinds[Math.floor(rnd() * 3)];
    byKind.set(k, [...(byKind.get(k) ?? []), ...cross(t.x, t.z, t.s)]);
  });
  byKind.forEach((mats, k) => scatter(k, mats));

  const edge = (n: number, side: number) =>
    Array.from({ length: n }, () => ({ x: side * (2.4 + rnd() * 1.1), z: 3.5 - rnd() * (4.5 - L.lotZ) }));
  scatter("bush", edge(4, 1).concat(edge(4, -1)).flatMap((p) => cross(p.x, p.z, 0.8 + rnd() * 0.3)));
  scatter("flowers-a", edge(5, 1).flatMap((p) => cross(p.x, p.z, 0.8)));
  scatter("flowers-b", edge(5, -1).flatMap((p) => cross(p.x, p.z, 0.8)));

  // lampposts along the street and a signpost near the start. At night the
  // visitor lights the lamps themselves (NightLamps), so they are not static then.
  if (!night) scatter("lamppost-unlit", lampSpots(L).flatMap((p) => cross(p.x, p.z, 1)));
  if (c["signpost-double"]) g.add(cloneAt(c["signpost-double"], [2.7, GROUND_Y, 1.2], -0.35, 0.9));

  return g;
}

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
const cardMat = (tex: THREE.Texture) =>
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
  });

  if (!mats["mochi-sitting"]) return null;
  return (
    <mesh ref={ref} material={mats["mochi-sitting"].mat}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

// ----------------------------------------------------------------------------
// the empty lot -> the adopted cat's new home
// ----------------------------------------------------------------------------
export function PaperLot({ kit, z, catSvg, reduced, tod }: { kit: Kit; z: number; catSvg: string; reduced: boolean; tod: TimeOfDay }) {
  const lotSrc = kit.cut["empty-lot"];
  const houseSrc = kit.cut["popup-house-open"];
  const lot = useMemo(() => (lotSrc ? cloneAt(lotSrc, [0, 0, 0], 0, 0.85) : null), [lotSrc]);
  const house = useMemo(() => {
    if (!houseSrc) return null;
    const h = cloneAt(houseSrc, [0, 0, 0], 0, 1);
    applyNight(h, tod === "night"); // the new home's window is lit on a night visit
    return h;
  }, [houseSrc, tod]);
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
    <group ref={root} position={[0, GROUND_Y, z]}>
      {lot && (
        <group ref={lotRef}>
          <primitive object={lot} />
        </group>
      )}
      {house && (
        <group ref={houseRef} scale={0.0001}>
          <primitive object={house} />
          {/* the adopted cat, in the window (art position measured from popup-house-open) */}
          {catMat && cat && (
            <mesh ref={catRef} position={[-0.15, 1.5, 0.3]} scale={[0.95, 0.95 / cat.aspect, 1]} material={catMat}>
              <planeGeometry args={[1, 1]} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
}

// ----------------------------------------------------------------------------
// night visit: the street lamps the visitor lights for sleepy Mochi
// ----------------------------------------------------------------------------
function NightLamps({ kit, layout }: { kit: Kit; layout: PaperLayout }) {
  const spots = useMemo(() => lampSpots(layout), [layout]);
  useEffect(() => setLamps(spots), [spots]);
  const unlit = kit.cut["lamppost-unlit"];
  const lit = kit.cut["lamppost-lit"];
  const parts = useMemo(
    () =>
      spots.map((p) => ({
        root: new THREE.Group(),
        off: unlit ? cloneAt(unlit, [0, 0, 0]) : null,
        on: lit ? cloneAt(lit, [0, 0, 0]) : null,
        p,
      })),
    [spots, unlit, lit],
  );
  useFrame(({ camera }) => {
    const lamps = getQuest().lamps;
    parts.forEach((a, i) => {
      a.root.position.set(a.p.x, GROUND_Y, a.p.z);
      a.root.rotation.y = Math.atan2(camera.position.x - a.p.x, camera.position.z - a.p.z); // a paper card that faces you
      if (a.off) a.off.visible = !lamps[i];
      if (a.on) a.on.visible = !!lamps[i];
    });
  });
  return (
    <>
      {parts.map((a, i) => (
        <primitive key={i} object={a.root}>
          {a.off && <primitive object={a.off} />}
          {a.on && <primitive object={a.on} />}
        </primitive>
      ))}
    </>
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
  const root = useMemo(() => buildStatic(kit, layout, tod), [kit, layout, tod]);
  return (
    <>
      <primitive object={root} />
      <QuestProps kit={kit} />
      {tod === "night" && (
        <>
          <NightLamps kit={kit} layout={layout} />
          <Fireflies seed={layout.seed} reduced={reduced} />
        </>
      )}
    </>
  );
}
