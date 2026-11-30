"use client";

// The Postmaster's round, in the 3D world: hidden kittens, shy critters and the parcel dash.
// Rules and counters live in lib/side.ts; where things go comes from lib/sidelogic.ts.
// Everything here is small and cheap: a handful of meshes, no physics, one frame loop each.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { surfaceMaps } from "../lib/three/surfaceTextures";
import { findPath, getColliders, resolve } from "../lib/colliders";
import { SPOTS, player } from "../lib/quest";
import { mulberry32 } from "../lib/seed";
import { catchCritter, deliverLeg, findKitten, getSide, live, registerSide, resetSide, startParcel, tickParcel } from "../lib/side";
import { buildSideLayout, parcelSeconds, routeLength, warmth } from "../lib/sidelogic";
import type { SideLayout } from "../lib/sidelogic";
import type { TimeOfDay } from "../lib/visits";
import { CatModel } from "./Characters";

const FURS = ["#e6a35e", "#cfc8bf", "#7d6c68", "#f1dfc2", "#b57e58"];

export default function Extras({ seed, radius, reduced, tod }: { seed: number; radius: number; reduced: boolean; tod: TimeOfDay }) {
  const [lay, setLay] = useState<SideLayout | null>(null);

  // runs after the houses have registered their walls (this component is mounted after them)
  useEffect(() => {
    const rnd = mulberry32((seed ^ 0x5eed1e55) >>> 0);
    const L = buildSideLayout(rnd, getColliders(), [{ x: 0, z: 3 }, ...SPOTS.map((s) => ({ x: s.x, z: s.z }))], radius);
    // a fair clock: the shortest route crate -> pad 1 -> pad 2 -> pad 3
    let total = 0;
    let from = L.crate;
    for (const p of L.pads) {
      const r = findPath(from.x, from.z, p.x, p.z);
      total += Math.max(routeLength(r.points, from), Math.hypot(p.x - from.x, p.z - from.z));
      from = p;
    }
    resetSide();
    registerSide(
      L.kittens.map((k, i) => ({ ...k, fur: FURS[(seed + i * 3) % FURS.length] })),
      parcelSeconds(total),
      L.crate,
      L.pads,
    );
    setLay(L);
    if (typeof location !== "undefined" && location.search.includes("debug")) (window as unknown as { __side?: unknown }).__side = { layout: L, getSide, live, catchCritter }; // for tests
    return () => resetSide();
  }, [seed, radius]);

  if (!lay) return null;
  return (
    <>
      <Driver lay={lay} />
      <Kittens reduced={reduced} />
      <Critters homes={lay.critters} tod={tod} radius={radius} reduced={reduced} />
      <Parcel lay={lay} reduced={reduced} />
    </>
  );
}

// ------------------------------------------------------------------------------------------ rules per frame
function Driver({ lay }: { lay: SideLayout }) {
  const { camera } = useThree();
  const dwell = useRef([0, 0, 0]);
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = getSide();
    const px = camera.position.x;
    const pz = camera.position.z;

    // hide & seek: stand next to a kitten for a moment and you have found it
    let nearest = Infinity;
    s.kittens.forEach((k, i) => {
      if (k.found) return;
      const d = Math.hypot(px - k.x, pz - k.z);
      if (d < nearest) nearest = d;
      if (d < 1.6) {
        dwell.current[i] += dt;
        if (dwell.current[i] > 0.25) findKitten(i);
      } else dwell.current[i] = 0;
    });
    live.warm += ((nearest === Infinity ? 0 : warmth(nearest)) - live.warm) * Math.min(1, dt * 4);

    // parcel dash
    const p = s.parcel;
    if (p.status === "idle") {
      live.target = null;
      if (Math.hypot(px - lay.crate.x, pz - lay.crate.z) < 1.8) startParcel();
    } else if (p.status === "run") {
      live.target = lay.pads[p.leg] ?? null;
      tickParcel(dt);
      const pad = lay.pads[p.leg];
      if (pad && Math.hypot(px - pad.x, pz - pad.z) < 1.9) deliverLeg();
    } else live.target = null;
  });
  return null;
}

// ------------------------------------------------------------------------------------------------ kittens
function Kittens({ reduced }: { reduced: boolean }) {
  const kittens = getSide().kittens; // fixed list for this walk
  return (
    <>
      {kittens.map((k, i) => (
        <Kitten key={i} i={i} x={k.x} z={k.z} fur={k.fur} reduced={reduced} />
      ))}
    </>
  );
}

function Kitten({ i, x, z, fur, reduced }: { i: number; x: number; z: number; fur: string; reduced: boolean }) {
  const g = useRef<THREE.Group>(null);
  const gone = useRef(0);
  const { camera } = useThree();
  useFrame(({ clock }, dt) => {
    const node = g.current;
    if (!node) return;
    const found = !!getSide().kittens[i]?.found;
    if (found) {
      gone.current += dt;
      const s = Math.max(0, 1 - gone.current * 3);
      node.scale.setScalar(0.55 * s);
      node.position.y = gone.current * 2.2; // a little hop up as it vanishes
      node.visible = s > 0.01;
      return;
    }
    // it peeks at the visitor when they are near, and bobs a little
    const dx = camera.position.x - x;
    const dz = camera.position.z - z;
    const near = Math.hypot(dx, dz) < 9;
    const want = near ? Math.atan2(dx, dz) : node.rotation.y;
    const diff = Math.atan2(Math.sin(want - node.rotation.y), Math.cos(want - node.rotation.y));
    node.rotation.y += diff * Math.min(1, 4 * dt);
    node.position.y = reduced ? 0 : Math.max(0, Math.sin(clock.elapsedTime * 2.5 + i) * 0.05);
  });
  return (
    <group ref={g} position={[x, 0, z]} scale={0.55}>
      <CatModel fur={fur} mood="curious" reduced={reduced} />
    </group>
  );
}

// ------------------------------------------------------------------------------------------------ critters
type Crit = { x: number; z: number; vx: number; vz: number; ph: number; caught: boolean; pop: number };

/** One butterfly wing lying flat (a big front lobe and a small back one), hinged at x = 0, with a dark rim. */
function wingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.05);
  s.bezierCurveTo(0.06, 0.2, 0.24, 0.24, 0.26, 0.14);
  s.bezierCurveTo(0.27, 0.05, 0.2, 0.01, 0.15, 0);
  s.bezierCurveTo(0.22, -0.03, 0.2, -0.16, 0.12, -0.16);
  s.bezierCurveTo(0.06, -0.16, 0.02, -0.08, 0, -0.04);
  const g = new THREE.ShapeGeometry(s, 8);
  const p = g.getAttribute("position");
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getY(i));
    const k = d > 0.2 ? 0.25 : d > 0.02 ? 0.8 : 1;
    col.set([k, k, k], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.rotateX(Math.PI / 2); // flat, front lobe toward +z (the way it flies)
  g.computeVertexNormals();
  return g;
}

function Critters({ homes, tod, radius, reduced }: { homes: { x: number; z: number }[]; tod: TimeOfDay; radius: number; reduced: boolean }) {
  const { camera } = useThree();
  const refs = useRef<(THREE.Group | null)[]>([]);
  const wing = useMemo(wingGeometry, []);
  const sim = useRef<Crit[]>(homes.map((h, i) => ({ x: h.x, z: h.z, vx: 0, vz: 0, ph: i * 1.7, caught: false, pop: 0 })));
  const colours = useMemo(
    () => (tod === "night" ? ["#d8ff7a", "#a8ffb0"] : tod === "sunset" ? ["#ffb347", "#ffd27a", "#ff9ab8"] : ["#ff8fb8", "#ffb86b", "#7fd0ff", "#c8a2ff", "#ffe066", "#8fe3b0"]),
    [tod],
  );

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const t = clock.elapsedTime;
    const px = camera.position.x;
    const pz = camera.position.z;
    const moving = player.moving;
    const tip = player.sneak;
    live.critters.length = 0;
    sim.current.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      if (c.caught) {
        c.pop += dt;
        g.scale.setScalar(Math.max(0, 1 - c.pop * 4));
        g.position.y += dt * 2;
        if (c.pop > 0.3) g.visible = false;
        return;
      }
      const dx = c.x - px;
      const dz = c.z - pz;
      const d = Math.hypot(dx, dz) || 1e-3;
      // drift around home
      let ax = Math.sin(t * 0.7 + c.ph) * 1.1 + (homes[i].x - c.x) * 0.25;
      let az = Math.cos(t * 0.6 + c.ph * 1.3) * 1.1 + (homes[i].z - c.z) * 0.25;
      let cap = 1.1;
      if (d < 5.5 && moving && !tip) {
        // startled by a rushing visitor: runs away, faster than anyone can walk (so it can be cornered, not chased)
        ax += (dx / d) * 11;
        az += (dz / d) * 11;
        cap = 4.4;
      } else if (d < 9 && (!moving || tip)) {
        // curious about someone quiet: comes closer
        ax -= (dx / d) * 1.7;
        az -= (dz / d) * 1.7;
        cap = 1.15;
      }
      c.vx += ax * dt;
      c.vz += az * dt;
      const damp = Math.exp(-1.1 * dt);
      c.vx *= damp;
      c.vz *= damp;
      const sp = Math.hypot(c.vx, c.vz);
      if (sp > cap) {
        c.vx = (c.vx / sp) * cap;
        c.vz = (c.vz / sp) * cap;
      }
      let nx = c.x + c.vx * dt;
      let nz = c.z + c.vz * dt;
      const r = Math.hypot(nx, nz);
      if (r > radius - 1) {
        nx = (nx / r) * (radius - 1);
        nz = (nz / r) * (radius - 1);
      }
      const solid = resolve(nx, nz, 0.35); // it cannot flutter through a house
      c.x = solid.x;
      c.z = solid.z;
      if (d < 1.0) {
        c.caught = true;
        catchCritter();
      }
      live.critters.push({ x: c.x, z: c.z });
      g.position.set(c.x, 1.15 + (reduced ? 0 : Math.sin(t * 3 + c.ph) * 0.22), c.z);
      g.rotation.y = Math.atan2(c.vx, c.vz);
      const flap = reduced ? 0.5 : Math.sin(t * 22 + c.ph) * 0.95;
      const wl = g.children[1];
      const wr = g.children[2];
      if (wl) wl.rotation.z = flap;
      if (wr) wr.rotation.z = -flap;
    });
  });

  return (
    <>
      {homes.map((h, i) => {
        const col = colours[i % colours.length];
        return (
          <group key={i} ref={(n) => void (refs.current[i] = n)} position={[h.x, 1.2, h.z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <capsuleGeometry args={[0.018, 0.12, 4, 8]} />
              <meshStandardMaterial color="#3a2a30" roughness={0.6} />
            </mesh>
            {[1, -1].map((side) => (
              <group key={side} position={[0, 0, 0]}>
                <mesh geometry={wing} scale={[side, 1, 1]}>
                  <meshStandardMaterial vertexColors color={col} side={THREE.DoubleSide} roughness={0.7} emissive={col} emissiveIntensity={tod === "night" ? 0.9 : 0.18} />
                </mesh>
              </group>
            ))}
            {/* a soft glow, strongest at night */}
            <mesh>
              <sphereGeometry args={[0.24, 10, 8]} />
              <meshBasicMaterial color={col} transparent opacity={tod === "night" ? 0.35 : 0.05} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

// -------------------------------------------------------------------------------------------- parcel dash
const digit = (n: number) => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#fff1cb";
    g.beginPath();
    g.arc(64, 64, 56, 0, 7);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "#592a35";
    g.stroke();
    g.fillStyle = "#592a35";
    g.font = "800 78px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 64, 70);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** A light that is bright at the ground and gone at the top. */
function beamTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    const r = g.createLinearGradient(0, 128, 0, 0);
    r.addColorStop(0, "rgba(255,255,255,.9)");
    r.addColorStop(0.35, "rgba(255,255,255,.3)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 4, 128);
  }
  return new THREE.CanvasTexture(c);
}

function Parcel({ lay, reduced }: { lay: SideLayout; reduced: boolean }) {
  const crate = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const sprite = useRef<THREE.Sprite>(null);
  const digits = useMemo(() => [1, 2, 3].map(digit), []);
  const beam = useMemo(beamTexture, []);
  const paper = useMemo(() => surfaceMaps("clay"), []);
  const parcel = useMemo(() => new RoundedBoxGeometry(0.8, 0.6, 0.8, 3, 0.05), []);
  useFrame(({ clock }) => {
    const s = getSide().parcel;
    const t = clock.elapsedTime;
    if (crate.current) {
      crate.current.visible = s.status === "idle" || s.status === "fail";
      crate.current.position.y = reduced ? 0.45 : 0.45 + Math.sin(t * 2) * 0.12;
      crate.current.rotation.y = reduced ? 0.3 : t * 0.8;
    }
    const pad = lay.pads[s.leg];
    if (beacon.current) {
      beacon.current.visible = s.status === "run" && !!pad;
      if (pad) beacon.current.position.set(pad.x, 0, pad.z);
    }
    if (spin.current && !reduced) spin.current.rotation.z = t * 1.5;
    if (sprite.current) {
      (sprite.current.material as THREE.SpriteMaterial).map = digits[Math.min(s.leg, 2)];
      sprite.current.position.y = 2.6 + (reduced ? 0 : Math.sin(t * 3) * 0.15);
    }
  });
  return (
    <>
      {/* the parcel, waiting by the road: walk up to it to start the clock */}
      <group ref={crate} position={[lay.crate.x, 0.45, lay.crate.z]}>
        <mesh geometry={parcel} castShadow>
          <meshStandardMaterial color="#b98b5e" roughness={0.95} bumpMap={paper.bump} bumpScale={0.6} map={paper.color} />
        </mesh>
        {/* brown paper tied up with ribbon and a bow */}
        {[0, Math.PI / 2].map((r) => (
          <mesh key={r} rotation={[0, r, 0]}>
            <boxGeometry args={[0.13, 0.612, 0.812]} />
            <meshStandardMaterial color="#c2413f" roughness={0.45} />
          </mesh>
        ))}
        {[-1, 1].map((s2) => (
          <mesh key={s2} position={[s2 * 0.13, 0.37, 0]} rotation={[0.2, 0, s2 * 0.6]} scale={[1.35, 0.75, 0.6]}>
            <torusGeometry args={[0.11, 0.035, 10, 22]} />
            <meshStandardMaterial color="#c2413f" roughness={0.45} />
          </mesh>
        ))}
        <mesh position={[0, 0.33, 0]}>
          <sphereGeometry args={[0.065, 14, 10]} />
          <meshStandardMaterial color="#a8343a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.3, 0]}>
          <cylinderGeometry args={[0.62, 0.5, 3.2, 24, 1, true]} />
          <meshBasicMaterial map={beam} color="#ffc94a" transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} toneMapped={false} />
        </mesh>
      </group>
      {/* the next delivery pad */}
      <group ref={beacon} visible={false}>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.3, 1.9, 32]} />
          <meshBasicMaterial color="#7fd0ff" transparent opacity={0.8} side={THREE.DoubleSide} fog={false} />
        </mesh>
        <mesh ref={spin} position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.7, 0.95, 5]} />
          <meshBasicMaterial color="#fff1cb" transparent opacity={0.9} side={THREE.DoubleSide} fog={false} />
        </mesh>
        <mesh position={[0, 3.5, 0]}>
          <cylinderGeometry args={[0.8, 0.8, 7, 20, 1, true]} />
          <meshBasicMaterial map={beam} color="#5fb8f0" transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} toneMapped={false} />
        </mesh>
        <sprite ref={sprite} position={[0, 2.6, 0]} scale={[1, 1, 1]}>
          <spriteMaterial map={digits[0]} fog={false} depthTest={false} />
        </sprite>
      </group>
    </>
  );
}
