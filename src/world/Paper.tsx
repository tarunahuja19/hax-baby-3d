"use client";

// The empty lot that becomes the adopted cat's new home, and the butterflies over the island. (The solid 3D
// neighbourhood lives in Solid.tsx; the characters and letters in Characters.tsx.) Everything here
// reads the quest state imperatively inside useFrame, like the rest of the scene.

import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { getQuest } from "../lib/quest";
import type { TimeOfDay } from "../lib/visits";
import { ButterflySwarm } from "./Butterflies";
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

// ----------------------------------------------------------------------------
/** The butterflies drifting over the island, at every time of day (they glow softly at night, where fireflies used to be). */
export function PaperWorld({ layout, tod, reduced }: { layout: PaperLayout; tod: TimeOfDay; reduced: boolean }) {
  return (
    <Suspense fallback={null}>
      <ButterflySwarm seed={layout.seed} tod={tod} reduced={reduced} radius={13} />
    </Suspense>
  );
}
