"use client";

// The empty lot that becomes the adopted cat's new home, and the night fireflies. (The solid 3D
// neighbourhood lives in Solid.tsx; the characters and letters in Characters.tsx.) Everything here
// reads the quest state imperatively inside useFrame, like the rest of the scene.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { getQuest } from "../lib/quest";
import { mulberry32 } from "../lib/seed";
import type { TimeOfDay } from "../lib/visits";
import { WindowCat } from "./Characters";
import { buildLot, buildPopupHouse } from "./Solid";
import type { PaperLayout } from "./layout";

export type { PaperLayout } from "./layout";
export { lampSpots } from "./layout";

/** Kept for callers that tint stand-up drawings; the world is lit properly now, so there is nothing to tint. */
export function setTint(_tod: TimeOfDay) {
  void _tod;
}

// ----------------------------------------------------------------------------
// the empty lot -> the adopted cat's new home (both solid 3D)
// ----------------------------------------------------------------------------
export function PaperLot({ z, fur, reduced, tod }: { z: number; fur: string; reduced: boolean; tod: TimeOfDay }) {
  const lot = useMemo(() => buildLot(), []);
  const built = useMemo(() => buildPopupHouse(tod), [tod]);
  const lotRef = useRef<THREE.Group>(null);
  const houseRef = useRef<THREE.Group>(null);
  const popAt = useRef<number | null>(null);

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
  });

  return (
    <group position={[0, 0, z]}>
      <group ref={lotRef}>
        <primitive object={lot} />
      </group>
      <group ref={houseRef} scale={0.0001}>
        <primitive object={built.group} />
        {/* the adopted cat, sitting on the window sill and waving hello */}
        <group position={[built.catAt[0], 0.98, built.catAt[2] + 0.12]}>
          <WindowCat fur={fur} reduced={reduced} />
        </group>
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
      <pointsMaterial toneMapped={false} map={tex} size={0.55} color="#ffe9a0" transparent depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

// ----------------------------------------------------------------------------
export function PaperWorld({ layout, tod, reduced }: { layout: PaperLayout; tod: TimeOfDay; reduced: boolean }) {
  return <>{tod === "night" && <Fireflies seed={layout.seed} reduced={reduced} />}</>;
}
