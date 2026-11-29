"use client";

// PLACEHOLDER WORLD (Track A stub). Track B replaces the contents of this file
// with the real neighbourhood, Mochi, cats and letters. Keep the default export
// and the Props shape so CafeLoader does not change.
//
// Budget: < 50 draw calls, no model files, toon shading, fog = background.

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import * as THREE from "three";
import FirstPerson from "../lib/FirstPerson";
import type { TouchInput } from "../lib/FirstPerson";
import { mulberry32, normalizePath } from "../lib/seed";

export type SceneProps = {
  path: string;
  reducedMotion: boolean;
  touchRef: MutableRefObject<TouchInput>;
  onFail: () => void;
};

const PAPER = "#fff1cb";
const APRICOT = "#f8c9ba";
const WAX = "#b87579";
const INK = "#592a35";
const LEAF = "#a9c08f";
const RADIUS = 14;

function toonRamp() {
  const t = new THREE.DataTexture(new Uint8Array([90, 170, 225, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

function World({ path }: { path: string }) {
  const ramp = useMemo(toonRamp, []);
  const mat = useMemo(
    () => ({
      paper: new THREE.MeshToonMaterial({ color: PAPER, gradientMap: ramp }),
      apricot: new THREE.MeshToonMaterial({ color: APRICOT, gradientMap: ramp }),
      wax: new THREE.MeshToonMaterial({ color: WAX, gradientMap: ramp }),
      ink: new THREE.MeshToonMaterial({ color: INK, gradientMap: ramp }),
      leaf: new THREE.MeshToonMaterial({ color: LEAF, gradientMap: ramp }),
    }),
    [ramp],
  );

  const layout = useMemo(() => {
    const info = normalizePath(path);
    const rnd = mulberry32(info.seed);
    // one house per path segment along a street heading away from the café
    const houses = info.segments.map((_, i) => ({
      x: (rnd() > 0.5 ? 1 : -1) * (3.5 + rnd() * 2),
      z: 3 - (i + 1) * 5.5,
      w: 2.4 + rnd() * 1.2,
      h: 1.8 + rnd() * 1,
      wall: rnd() > 0.5 ? "apricot" : "paper",
    }));
    const lotZ = 3 - (info.segments.length + 1) * 5.5;
    const trees = Array.from({ length: 10 }, () => {
      const a = rnd() * Math.PI * 2;
      const r = 6 + rnd() * 6;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.8 + rnd() * 0.6 };
    });
    return { houses, lotZ, trees };
  }, [path]);

  return (
    <>
      {/* island: cream top, apricot paper-stack side */}
      <mesh position={[0, -0.6, 0]} material={[mat.apricot, mat.paper, mat.apricot]}>
        <cylinderGeometry args={[RADIUS, RADIUS, 1.2, 40]} />
      </mesh>
      {/* the café at the start of the street */}
      <group position={[0, 0, 7]}>
        <mesh position={[0, 1.4, 0]} material={mat.apricot}>
          <boxGeometry args={[5, 2.8, 3.6]} />
        </mesh>
        <mesh position={[0, 3.3, 0]} rotation={[0, Math.PI / 4, 0]} material={mat.wax}>
          <coneGeometry args={[4.2, 1.8, 4]} />
        </mesh>
        <mesh position={[0, 0.9, 1.85]} material={mat.ink}>
          <boxGeometry args={[1, 1.8, 0.1]} />
        </mesh>
      </group>
      {layout.houses.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]}>
          <mesh position={[0, h.h / 2, 0]} material={h.wall === "apricot" ? mat.apricot : mat.paper}>
            <boxGeometry args={[h.w, h.h, h.w]} />
          </mesh>
          <mesh position={[0, h.h + 0.7, 0]} rotation={[0, Math.PI / 4, 0]} material={mat.wax}>
            <coneGeometry args={[h.w * 0.85, 1.4, 4]} />
          </mesh>
        </group>
      ))}
      {/* the empty lot where the adopted cat's new home will pop up */}
      <mesh position={[0, 0.02, layout.lotZ]} rotation={[-Math.PI / 2, 0, 0]} material={mat.apricot}>
        <planeGeometry args={[4, 4]} />
      </mesh>
      <mesh position={[0, 0.8, layout.lotZ]} material={mat.ink}>
        <boxGeometry args={[0.12, 1.6, 0.12]} />
      </mesh>
      <mesh position={[0, 1.5, layout.lotZ]} material={mat.paper}>
        <boxGeometry args={[1.4, 0.7, 0.1]} />
      </mesh>
      {layout.trees.map((t, i) => (
        <mesh key={i} position={[t.x, 1.1 * t.s, t.z]} scale={t.s} material={mat.leaf}>
          <coneGeometry args={[0.9, 2.2, 6]} />
        </mesh>
      ))}
    </>
  );
}

export default function Scene({ path, reducedMotion, touchRef, onFail }: SceneProps) {
  const [visible, setVisible] = useState(true);
  const alive = useRef(true);
  const lossTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Closing the canvas makes the renderer drop its context on purpose; that
  // must NOT count as a failure (it would flip the page to Story mode).
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (lossTimer.current) clearTimeout(lossTimer.current);
    };
  }, []);

  // stop rendering entirely while the tab is hidden
  useEffect(() => {
    const f = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);

  return (
    <Canvas
      aria-hidden="true"
      flat
      dpr={[1, 1.5]}
      frameloop={visible ? "always" : "never"}
      camera={{ fov: 65, near: 0.1, far: 80, position: [0, 1.6, 3] }}
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        const el = gl.domElement;
        el.addEventListener("webglcontextlost", (e) => {
          if (!alive.current) return; // normal teardown, not a failure
          e.preventDefault(); // allow restoration
          lossTimer.current = setTimeout(() => alive.current && onFail(), 3000); // not restored in ~3 s -> Story mode
        });
        el.addEventListener("webglcontextrestored", () => {
          if (lossTimer.current) clearTimeout(lossTimer.current);
        });
      }}
    >
      <color attach="background" args={[PAPER]} />
      <fog attach="fog" args={[PAPER, 12, 38]} />
      <hemisphereLight args={["#fff1cb", "#f8c9ba", 1.1]} />
      <directionalLight position={[6, 10, 4]} intensity={1.1} />
      <World path={path} />
      <FirstPerson touchRef={touchRef} reducedMotion={reducedMotion} radius={RADIUS - 0.5} start={[0, 1.6, 3]} />
    </Canvas>
  );
}
