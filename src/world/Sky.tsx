"use client";

// The sky and the far world around the floating paper island:
//   gradient sky dome -> sun / moon + glow -> stars (night) -> paper clouds drifting
//   -> layered paper hills (each layer hazier than the one in front) -> sea of mist
// One palette per time of day. Everything is unlit and ignores fog (colours are
// hand-mixed so each layer fades into the horizon), and the whole thing costs
// about a dozen draw calls.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mulberry32 } from "../lib/seed";
import type { TimeOfDay } from "../lib/visits";

type Pal = {
  zenith: string;
  mid: string;
  horizon: string; // also the fog colour, so the island melts into the sky
  mist: string;
  hills: [string, string, string]; // far, middle, near
  cloud: string;
  cloudAlpha: number;
  lowCloud: string;
  sun: string;
  glow: string;
  glowAlpha: number;
  stars: boolean;
};

export const SKY_PAL: Record<TimeOfDay, Pal> = {
  day: {
    zenith: "#8fcfdc",
    mid: "#cfe9e0",
    horizon: "#fff1cb",
    mist: "#fde6cf",
    hills: ["#cfe2c8", "#b6d3a6", "#9fc287"],
    cloud: "#ffffff",
    cloudAlpha: 1,
    lowCloud: "#fff7e6",
    sun: "#ffd57a",
    glow: "#fff3b8",
    glowAlpha: 0.75,
    stars: false,
  },
  sunset: {
    zenith: "#6a5a9c",
    mid: "#e98a9b",
    horizon: "#ffc592",
    mist: "#f4aa90",
    hills: ["#dc93a3", "#b86f90", "#8c5779"],
    cloud: "#ffd3c4",
    cloudAlpha: 1,
    lowCloud: "#ffbf9f",
    sun: "#ffae54",
    glow: "#ff9d66",
    glowAlpha: 0.85,
    stars: false,
  },
  night: {
    zenith: "#14122c",
    mid: "#2b2958",
    horizon: "#4a4175",
    mist: "#393365",
    hills: ["#51497d", "#3a3566", "#2b2751"],
    cloud: "#8a86bb",
    cloudAlpha: 0.6,
    lowCloud: "#5b5590",
    sun: "#fff1bd",
    glow: "#a9b4ff",
    glowAlpha: 0.55,
    stars: true,
  },
};

// where the sun / moon hangs (a direction from the player; the street runs toward -z)
const BODY_DIR: Record<TimeOfDay, [number, number, number]> = {
  day: [-0.55, 0.42, -1],
  sunset: [-0.5, 0.1, -1],
  night: [0.5, 0.5, -1],
};
const BODY_SIZE: Record<TimeOfDay, number> = { day: 5, sunset: 8.5, night: 5 };

const dirTo = (d: [number, number, number], r: number) => new THREE.Vector3(...d).normalize().multiplyScalar(r);

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d");
  if (c) draw(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ------------------------------------------------------------------ dome
function Dome({ pal }: { pal: Pal }) {
  const ref = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  const uniforms = useMemo(
    () => ({
      zenith: { value: new THREE.Color() },
      mid: { value: new THREE.Color() },
      horizon: { value: new THREE.Color() },
      mist: { value: new THREE.Color() },
    }),
    [],
  );
  useLayoutEffect(() => {
    uniforms.zenith.value.set(pal.zenith);
    uniforms.mid.value.set(pal.mid);
    uniforms.horizon.value.set(pal.horizon);
    uniforms.mist.value.set(pal.mist);
  }, [pal, uniforms]);
  useFrame(() => ref.current?.position.copy(camera.position)); // the sky never gets closer

  return (
    <mesh ref={ref} renderOrder={-100} frustumCulled={false}>
      <sphereGeometry args={[70, 24, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        depthTest={false}
        fog={false}
        uniforms={uniforms}
        vertexShader={`varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
        fragmentShader={`
          uniform vec3 zenith; uniform vec3 mid; uniform vec3 horizon; uniform vec3 mist;
          varying vec3 vDir;
          void main(){
            float h = vDir.y;
            vec3 c = mix(horizon, mid, smoothstep(0.0, 0.28, h));
            c = mix(c, zenith, smoothstep(0.22, 0.85, h));
            c = mix(c, mist, smoothstep(0.0, -0.12, h)); // below the horizon: the sea of mist
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

// ------------------------------------------------------------------ sun / moon
function Body({ tod, pal }: { tod: TimeOfDay; pal: Pal }) {
  const night = tod === "night";
  const size = BODY_SIZE[tod];
  const pos = useMemo(() => dirTo(BODY_DIR[tod], 56), [tod]);
  const glowTex = useMemo(
    () =>
      canvasTex(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, "rgba(255,255,255,1)");
        g.addColorStop(0.35, "rgba(255,255,255,0.45)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }),
    [],
  );
  const moonTex = useMemo(
    () =>
      canvasTex(256, 256, (c) => {
        c.fillStyle = "#592a35";
        c.beginPath();
        c.arc(128, 128, 100, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(128, 128, 94, 0, Math.PI * 2);
        c.fill();
        c.globalCompositeOperation = "destination-out"; // carve the crescent
        c.beginPath();
        c.arc(166, 108, 86, 0, Math.PI * 2);
        c.fill();
      }),
    [],
  );
  const discTex = useMemo(
    () =>
      canvasTex(256, 256, (c) => {
        c.fillStyle = "#592a35";
        c.beginPath();
        c.arc(128, 128, 112, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(128, 128, 106, 0, Math.PI * 2);
        c.fill();
      }),
    [],
  );
  useEffect(() => () => [glowTex, moonTex, discTex].forEach((t) => t.dispose()), [glowTex, moonTex, discTex]);

  const face = (m: THREE.Object3D | null) => m?.lookAt(0, 0, 0);

  return (
    <group position={pos}>
      <mesh ref={face} renderOrder={-90}>
        <planeGeometry args={[size * 5, size * 5]} />
        <meshBasicMaterial map={glowTex} color={pal.glow} transparent opacity={pal.glowAlpha} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={face} renderOrder={-89}>
        <planeGeometry args={[size * 2, size * 2]} />
        <meshBasicMaterial map={night ? moonTex : discTex} color={pal.sun} transparent depthWrite={false} fog={false} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ stars
function Stars({ reduced }: { reduced: boolean }) {
  const mat = useRef<THREE.PointsMaterial>(null);
  const positions = useMemo(() => {
    const r = mulberry32(404);
    const a: number[] = [];
    for (let i = 0; i < 110; i++) {
      const th = r() * Math.PI * 2;
      const y = 0.12 + r() * 0.88; // upper sky only
      const k = Math.sqrt(1 - y * y);
      a.push(Math.cos(th) * k * 62, y * 62, Math.sin(th) * k * 62);
    }
    return new Float32Array(a);
  }, []);
  useFrame(({ clock }) => {
    if (mat.current && !reduced) mat.current.opacity = 0.75 + Math.sin(clock.elapsedTime * 1.7) * 0.2;
  });
  return (
    <points renderOrder={-95} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={mat} color="#fff6d6" size={2.6} sizeAttenuation={false} transparent opacity={0.85} depthWrite={false} fog={false} />
    </points>
  );
}

// ------------------------------------------------------------------ clouds
// Flat paper clouds with a thin ink edge and a soft apricot belly. All clouds of
// one layer share one merged mesh (one draw call); the layer turns slowly.
function cloudTexture() {
  return canvasTex(256, 128, (c) => {
    const blobs: [number, number, number][] = [
      [58, 86, 32],
      [100, 66, 42],
      [152, 62, 46],
      [198, 82, 34],
      [128, 90, 38],
    ];
    c.globalAlpha = 0.55;
    c.fillStyle = "#592a35";
    for (const [x, y, r] of blobs) {
      c.beginPath();
      c.arc(x, y, r + 3.5, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    c.fillStyle = "#ffffff";
    for (const [x, y, r] of blobs) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = "destination-in"; // flat bottom, like cut paper
    c.fillRect(0, 0, 256, 108);
    c.globalCompositeOperation = "source-atop";
    const g = c.createLinearGradient(0, 56, 0, 108);
    g.addColorStop(0, "rgba(248,201,186,0)");
    g.addColorStop(1, "rgba(248,201,186,0.75)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 128);
  });
}

function cloudGeometry(count: number, seed: number, radius: [number, number], y: [number, number], size: [number, number]) {
  const r = mulberry32(seed);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.5;
    const rad = radius[0] + r() * (radius[1] - radius[0]);
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;
    const cy = y[0] + r() * (y[1] - y[0]);
    const w = size[0] + r() * (size[1] - size[0]);
    const h = w * 0.5;
    // the quad faces the middle of the island; its "right" is the tangent
    const tx = -Math.sin(a);
    const tz = Math.cos(a);
    const flip = r() > 0.5 ? 1 : 0;
    const base = pos.length / 3;
    for (const [sx, sy, u, v] of [
      [-1, -1, 0, 0],
      [1, -1, 1, 0],
      [1, 1, 1, 1],
      [-1, 1, 0, 1],
    ] as const) {
      pos.push(cx + tx * sx * (w / 2), cy + sy * (h / 2), cz + tz * sx * (w / 2));
      uv.push(flip ? 1 - u : u, v);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// soft, outline-free mist banks for the low layer (an inked edge looks dirty over the hills)
function mistTexture() {
  return canvasTex(256, 128, (c) => {
    const blobs: [number, number, number][] = [
      [60, 78, 40],
      [110, 66, 46],
      [160, 66, 48],
      [204, 78, 38],
      [130, 84, 44],
    ];
    for (const [x, y, r] of blobs) {
      const g = c.createRadialGradient(x, y, 0, x, y, r * 1.25);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(0.6, "rgba(255,255,255,0.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 128);
    }
  });
}

function Clouds({ pal, reduced }: { pal: Pal; reduced: boolean }) {
  const high = useRef<THREE.Group>(null);
  const low = useRef<THREE.Group>(null);
  const tex = useMemo(cloudTexture, []);
  const mistTex = useMemo(mistTexture, []);
  const highGeo = useMemo(() => cloudGeometry(9, 7, [34, 52], [9, 18], [12, 20]), []);
  const lowGeo = useMemo(() => cloudGeometry(8, 21, [22, 36], [-2.6, -0.6], [18, 28]), []);
  useEffect(
    () => () => {
      tex.dispose();
      mistTex.dispose();
      highGeo.dispose();
      lowGeo.dispose();
    },
    [tex, mistTex, highGeo, lowGeo],
  );
  useFrame((_, dt) => {
    if (reduced) return;
    const d = Math.min(dt, 0.1);
    if (high.current) high.current.rotation.y += d * 0.006;
    if (low.current) low.current.rotation.y -= d * 0.004;
  });
  return (
    <>
      <group ref={high}>
        <mesh geometry={highGeo} renderOrder={-80}>
          <meshBasicMaterial map={tex} color={pal.cloud} transparent opacity={pal.cloudAlpha} depthWrite={false} fog={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={low}>
        <mesh geometry={lowGeo} renderOrder={-70}>
          <meshBasicMaterial map={mistTex} color={pal.lowCloud} transparent opacity={0.85} depthWrite={false} fog={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ hills + mist
// A ring of layered paper hills. Each layer is a wavy wall; farther ones are
// taller and paler, so the valley reads as depth.
function hillGeometry(radius: number, base: number, amp: number, seed: number) {
  const r = mulberry32(seed);
  const p1 = r() * 6.28;
  const p2 = r() * 6.28;
  const p3 = r() * 6.28;
  const N = 120;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const wave = 0.5 + 0.5 * (0.55 * Math.sin(a * 3 + p1) + 0.3 * Math.sin(a * 7 + p2) + 0.15 * Math.sin(a * 13 + p3));
    const top = base + amp * wave;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    pos.push(x, -8, z, x, top, z);
    if (i < N) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

function Hills({ pal }: { pal: Pal }) {
  const geos = useMemo(
    () => [hillGeometry(52, 1.0, 9, 11), hillGeometry(42, 0.4, 6.5, 12), hillGeometry(33, -0.2, 4.2, 13)],
    [],
  );
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  return (
    <>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} renderOrder={-60 + i}>
          <meshBasicMaterial color={pal.hills[i]} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
      {/* the mist the island floats on */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, 0]} renderOrder={-65}>
        <circleGeometry args={[70, 48]} />
        <meshBasicMaterial color={pal.mist} fog={false} />
      </mesh>
    </>
  );
}

export default function Sky({ tod, reduced }: { tod: TimeOfDay; reduced: boolean }) {
  const pal = SKY_PAL[tod];
  return (
    <>
      <Dome pal={pal} />
      <Body tod={tod} pal={pal} />
      {pal.stars && <Stars reduced={reduced} />}
      <Clouds pal={pal} reduced={reduced} />
      <Hills pal={pal} />
    </>
  );
}
