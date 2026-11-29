"use client";

// The sky and the far world around the floating paper island, drawn like a
// cartoon: bold flat colours, banded (cel) sky, puffy clouds with a thick ink
// edge, a smiling sun, a sleepy moon, sparkle stars, a rainbow by day, and hills
// with a light rim and a dark outline.
//   sky dome -> sun/moon + rays -> stars (night) -> rainbow (day)
//   -> clouds (drifting, bobbing) -> layered hills -> sea of mist
// One palette per time of day. Everything is unlit and ignores fog (the colours
// are hand-picked so each layer fades toward the horizon), about 12 draw calls.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mulberry32 } from "../lib/seed";
import type { TimeOfDay } from "../lib/visits";

const INK = "#592a35";

type Pal = {
  sky: [string, string, string, string]; // sky bands from the horizon up
  mist: string;
  hills: [string, string, string]; // far, middle, near
  cloud: string;
  lowCloud: string;
  sun: string;
  rays: string;
  glow: string;
  glowAlpha: number;
  stars: boolean;
};

/** The horizon colour doubles as the fog colour, so the island melts into the sky. */
export const horizonOf = (t: TimeOfDay) => SKY_PAL[t].sky[0];

export const SKY_PAL: Record<TimeOfDay, Pal> = {
  day: {
    sky: ["#e4f7ff", "#a9e2fa", "#6cc8f4", "#3fa9ea"],
    mist: "#f2fbff",
    hills: ["#9fdc8c", "#78cb68", "#55b852"],
    cloud: "#ffffff",
    lowCloud: "#ffffff",
    sun: "#ffd83a",
    rays: "#ffb629",
    glow: "#fff6b0",
    glowAlpha: 0.5,
    stars: false,
  },
  sunset: {
    sky: ["#ffd884", "#ff9c63", "#f2638f", "#7c46b5"],
    mist: "#ffb597",
    hills: ["#d1649f", "#a34a98", "#703a86"],
    cloud: "#ffc4b4",
    lowCloud: "#ff9f86",
    sun: "#ff8a36",
    rays: "#ff6a2a",
    glow: "#ff9a5c",
    glowAlpha: 0.6,
    stars: false,
  },
  night: {
    sky: ["#5b54c4", "#3b36a0", "#241f73", "#120e45"],
    mist: "#403a96",
    hills: ["#5a4fb0", "#3e388c", "#2b276a"],
    cloud: "#9a94dc",
    lowCloud: "#6760b8",
    sun: "#fff1a6",
    rays: "#ffe27a",
    glow: "#98a4ff",
    glowAlpha: 0.45,
    stars: true,
  },
};

// where the sun / moon hangs (a direction from the player; the street runs toward -z)
const BODY_DIR: Record<TimeOfDay, [number, number, number]> = {
  day: [-0.55, 0.42, -1],
  sunset: [-0.5, 0.13, -1],
  night: [0.5, 0.5, -1],
};
const BODY_SIZE: Record<TimeOfDay, number> = { day: 5.2, sunset: 8, night: 5.5 };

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
// Four flat bands with crisp edges (cel shading) instead of a smooth gradient.
function Dome({ pal }: { pal: Pal }) {
  const ref = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  const uniforms = useMemo(
    () => ({
      b0: { value: new THREE.Color() },
      b1: { value: new THREE.Color() },
      b2: { value: new THREE.Color() },
      b3: { value: new THREE.Color() },
      mist: { value: new THREE.Color() },
    }),
    [],
  );
  useLayoutEffect(() => {
    uniforms.b0.value.set(pal.sky[0]);
    uniforms.b1.value.set(pal.sky[1]);
    uniforms.b2.value.set(pal.sky[2]);
    uniforms.b3.value.set(pal.sky[3]);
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
          uniform vec3 b0; uniform vec3 b1; uniform vec3 b2; uniform vec3 b3; uniform vec3 mist;
          varying vec3 vDir;
          void main(){
            float h = vDir.y;
            float e = 0.012; // edge softness: crisp, but not jaggy
            vec3 c = b0;
            c = mix(c, b1, smoothstep(0.10 - e, 0.10 + e, h));
            c = mix(c, b2, smoothstep(0.26 - e, 0.26 + e, h));
            c = mix(c, b3, smoothstep(0.48 - e, 0.48 + e, h));
            c = mix(c, mist, smoothstep(-0.0, -0.01, h)); // below the horizon: the sea of mist
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

// ------------------------------------------------------------------ sun / moon
function ink(c: CanvasRenderingContext2D, w: number) {
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.lineCap = "round";
}

function sunTexture(closedEyes: boolean) {
  return canvasTex(256, 256, (c) => {
    c.fillStyle = INK;
    c.beginPath();
    c.arc(128, 128, 118, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(128, 128, 108, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,110,110,0.55)"; // cheeks
    for (const x of [74, 182]) {
      c.beginPath();
      c.ellipse(x, 150, 17, 11, 0, 0, Math.PI * 2);
      c.fill();
    }
    ink(c, 9);
    if (closedEyes) {
      for (const x of [94, 162]) {
        c.beginPath();
        c.arc(x, 120, 15, Math.PI * 1.12, Math.PI * 1.88); // happy ^ ^ eyes
        c.stroke();
      }
    } else {
      c.fillStyle = INK;
      for (const x of [94, 162]) {
        c.beginPath();
        c.ellipse(x, 112, 10, 15, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#ffffff"; // eye glints
      for (const x of [97, 165]) {
        c.beginPath();
        c.arc(x, 106, 4.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    ink(c, 8);
    c.beginPath();
    c.arc(128, 138, 27, Math.PI * 0.14, Math.PI * 0.86); // smile
    c.stroke();
  });
}

function raysTexture() {
  return canvasTex(512, 512, (c) => {
    const tri = (a: number, w: number) => {
      c.beginPath();
      c.moveTo(256 + Math.cos(a - w) * 126, 256 + Math.sin(a - w) * 126);
      c.lineTo(256 + Math.cos(a) * 248, 256 + Math.sin(a) * 248);
      c.lineTo(256 + Math.cos(a + w) * 126, 256 + Math.sin(a + w) * 126);
      c.closePath();
    };
    c.lineJoin = "round";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const w = i % 2 ? 0.1 : 0.14; // alternate long and short
      tri(a, w);
      ink(c, 12);
      c.stroke();
    }
    c.fillStyle = "#ffffff";
    for (let i = 0; i < 12; i++) {
      tri((i / 12) * Math.PI * 2, i % 2 ? 0.1 : 0.14);
      c.fill();
    }
  });
}

function moonTexture() {
  return canvasTex(256, 256, (c) => {
    // A crescent drawn as one closed path (the big disc minus a smaller, offset disc), so the
    // outline and the fill always agree: no carving, no leftovers.
    const [x1, y1, r1] = [128, 128, 104];
    const [x2, y2, r2] = [170, 104, 88];
    const d = Math.hypot(x2 - x1, y2 - y1);
    const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
    const h = Math.sqrt(r1 * r1 - a * a);
    const ux = (x2 - x1) / d;
    const uy = (y2 - y1) / d;
    const px = x1 + a * ux;
    const py = y1 + a * uy;
    const top = { x: px + h * uy, y: py - h * ux }; // the crescent's two tips
    const bottom = { x: px - h * uy, y: py + h * ux };
    const ang = (cx: number, cy: number, p: { x: number; y: number }) => Math.atan2(p.y - cy, p.x - cx);
    c.beginPath();
    c.arc(x1, y1, r1, ang(x1, y1, top), ang(x1, y1, bottom), true); // the outer edge, round the left
    c.arc(x2, y2, r2, ang(x2, y2, bottom), ang(x2, y2, top), false); // back along the inner edge
    c.closePath();
    c.fillStyle = "#ffffff";
    c.fill();
    c.lineJoin = "round";
    ink(c, 10);
    c.stroke();
    // sleepy face on the fat part
    c.fillStyle = "rgba(255,110,130,0.5)";
    c.beginPath();
    c.ellipse(48, 142, 11, 7, 0, 0, Math.PI * 2);
    c.fill();
    ink(c, 7);
    c.beginPath();
    c.arc(54, 112, 10, Math.PI * 0.1, Math.PI * 0.9); // closed eye
    c.stroke();
    c.beginPath();
    c.arc(62, 142, 9, Math.PI * 0.2, Math.PI * 0.8); // tiny smile
    c.stroke();
  });
}

function Body({ tod, pal, reduced }: { tod: TimeOfDay; pal: Pal; reduced: boolean }) {
  const night = tod === "night";
  const size = BODY_SIZE[tod];
  const pos = useMemo(() => dirTo(BODY_DIR[tod], 56), [tod]);
  const rays = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const glowTex = useMemo(
    () =>
      canvasTex(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, "rgba(255,255,255,1)");
        g.addColorStop(0.4, "rgba(255,255,255,0.4)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }),
    [],
  );
  const faceTex = useMemo(() => (night ? moonTexture() : sunTexture(tod === "sunset")), [night, tod]);
  const raysTex = useMemo(raysTexture, []);
  useEffect(() => () => [glowTex, faceTex, raysTex].forEach((t) => t.dispose()), [glowTex, faceTex, raysTex]);

  useFrame(({ clock }) => {
    if (reduced) return;
    if (rays.current) rays.current.rotation.z = clock.elapsedTime * 0.08; // slow spin
    if (glow.current) glow.current.opacity = pal.glowAlpha * (0.9 + Math.sin(clock.elapsedTime * 1.3) * 0.1); // gentle pulse
  });

  const face = (m: THREE.Object3D | null) => m?.lookAt(0, 0, 0);

  return (
    <group position={pos}>
      <mesh ref={face} renderOrder={-90}>
        <planeGeometry args={[size * 5, size * 5]} />
        <meshBasicMaterial ref={glow} map={glowTex} color={pal.glow} transparent opacity={pal.glowAlpha} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {!night && (
        <group ref={face} renderOrder={-89}>
          <mesh ref={rays}>
            <planeGeometry args={[size * 3.8, size * 3.8]} />
            <meshBasicMaterial map={raysTex} color={pal.rays} transparent depthWrite={false} fog={false} />
          </mesh>
        </group>
      )}
      <mesh ref={face} renderOrder={-88}>
        <planeGeometry args={[size * 2, size * 2]} />
        <meshBasicMaterial map={faceTex} color={pal.sun} transparent depthWrite={false} fog={false} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ stars
// Little four-point sparkles that twinkle.
function Stars({ reduced }: { reduced: boolean }) {
  const mat = useRef<THREE.PointsMaterial>(null);
  const tex = useMemo(
    () =>
      canvasTex(64, 64, (c) => {
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.moveTo(32, 2);
        c.quadraticCurveTo(35, 29, 62, 32);
        c.quadraticCurveTo(35, 35, 32, 62);
        c.quadraticCurveTo(29, 35, 2, 32);
        c.quadraticCurveTo(29, 29, 32, 2);
        c.fill();
      }),
    [],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  const positions = useMemo(() => {
    const r = mulberry32(404);
    const a: number[] = [];
    for (let i = 0; i < 80; i++) {
      const th = r() * Math.PI * 2;
      const y = 0.14 + r() * 0.86; // upper sky only
      const k = Math.sqrt(1 - y * y);
      a.push(Math.cos(th) * k * 62, y * 62, Math.sin(th) * k * 62);
    }
    return new Float32Array(a);
  }, []);
  useFrame(({ clock }) => {
    if (mat.current && !reduced) mat.current.size = 14 + Math.sin(clock.elapsedTime * 2.1) * 3; // twinkle
  });
  return (
    <points renderOrder={-95} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={mat} map={tex} color="#fff3a8" size={14} sizeAttenuation={false} transparent alphaTest={0.2} depthWrite={false} fog={false} />
    </points>
  );
}

// ------------------------------------------------------------------ rainbow (day)
function rainbowGeometry() {
  const colors = ["#ff5a5a", "#ff9a3c", "#ffd93a", "#5fd35f", "#3fb0f5", "#8a5cf0"].map((h) => new THREE.Color(h));
  const R0 = 24; // inner radius of the arc
  const BW = 1.6; // band width
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const N = 48;
  colors.forEach((c, k) => {
    const r0 = R0 + (colors.length - 1 - k) * BW; // red on the outside
    const r1 = r0 + BW;
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI;
      pos.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      if (i < N) {
        const j = base + i * 2;
        idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function Rainbow() {
  const geo = useMemo(rainbowGeometry, []);
  useEffect(() => () => geo.dispose(), [geo]);
  const pos = useMemo(() => dirTo([0.62, -0.03, -1], 60), []);
  return (
    <mesh geometry={geo} position={pos} ref={(m) => m?.lookAt(0, pos.y, 0)} renderOrder={-85}>
      <meshBasicMaterial vertexColors transparent opacity={0.88} side={THREE.DoubleSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

// ------------------------------------------------------------------ clouds
// Fat cartoon clouds: thick ink outline, flat bottom, a bluish belly. All clouds
// of one layer share one merged mesh (one draw call); the layer turns slowly and bobs.
function cloudTexture() {
  return canvasTex(256, 128, (c) => {
    const blobs: [number, number, number][] = [
      [62, 80, 30],
      [104, 62, 40],
      [156, 58, 44],
      [200, 78, 32],
      [40, 92, 16],
      [222, 92, 16],
    ];
    // 1) the outline: every blob stroked thick in ink
    c.lineJoin = "round";
    c.strokeStyle = INK;
    c.lineWidth = 11;
    for (const [x, y, r] of blobs) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = INK;
    c.fillRect(40, 84, 182, 24);
    // 2) the white body on top
    c.fillStyle = "#ffffff";
    for (const [x, y, r] of blobs) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    c.fillRect(40, 88, 182, 12);
    c.globalCompositeOperation = "source-atop"; // ink bottom edge, only where the cloud is
    c.fillStyle = INK;
    c.fillRect(0, 100, 256, 8);
    // 3) flat bottom: trim everything under the base line
    c.globalCompositeOperation = "destination-in";
    c.fillRect(0, 0, 256, 108);
    // 4) cel-shade belly + a highlight blob
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(120,150,230,0.35)";
    c.fillRect(0, 84, 256, 30);
    c.fillStyle = "rgba(255,255,255,0.9)";
    c.beginPath();
    c.ellipse(132, 44, 18, 8, -0.3, 0, Math.PI * 2);
    c.fill();
  });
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

function cloudGeometry(count: number, seed: number, radius: [number, number], y: [number, number], size: [number, number], avoid?: number) {
  const r = mulberry32(seed);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < count; i++) {
    let a = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.5;
    if (avoid !== undefined) {
      // keep the sun's patch of sky clear when the walk begins (the clouds drift over it later)
      const d = Math.atan2(Math.sin(a - avoid), Math.cos(a - avoid));
      if (Math.abs(d) < 0.55) a += d >= 0 ? 0.7 : -0.7;
    }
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

function Clouds({ tod, pal, reduced }: { tod: TimeOfDay; pal: Pal; reduced: boolean }) {
  const high = useRef<THREE.Group>(null);
  const low = useRef<THREE.Group>(null);
  const tex = useMemo(cloudTexture, []);
  const mistTex = useMemo(mistTexture, []);
  const highGeo = useMemo(() => cloudGeometry(9, 7, [34, 52], [9, 18], [13, 21], Math.atan2(BODY_DIR[tod][2], BODY_DIR[tod][0])), [tod]);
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
  useFrame(({ clock }, dt) => {
    if (reduced) return;
    const d = Math.min(dt, 0.1);
    if (high.current) {
      high.current.rotation.y += d * 0.006;
      high.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.5; // a gentle bob
    }
    if (low.current) low.current.rotation.y -= d * 0.004;
  });
  return (
    <>
      <group ref={high}>
        <mesh geometry={highGeo} renderOrder={-80}>
          <meshBasicMaterial map={tex} color={pal.cloud} transparent depthWrite={false} fog={false} side={THREE.DoubleSide} />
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
// Each hill layer is a wavy wall with flat colour bands: the body, a lighter rim
// near the top, and a thin dark outline along the edge. Farther layers are taller.
function hillGeometry(radius: number, base: number, amp: number, seed: number, body: string, rim: string, line: string) {
  const r = mulberry32(seed);
  const p1 = r() * 6.28;
  const p2 = r() * 6.28;
  const p3 = r() * 6.28;
  const N = 120;
  const cBody = new THREE.Color(body);
  const cRim = new THREE.Color(rim);
  const cLine = new THREE.Color(line);
  // rows from the bottom up: [offset below the crest, colour]
  const rows: [number, THREE.Color][] = [
    [99, cBody], // the very bottom (placed at y = -8)
    [1.1, cBody],
    [1.1, cRim],
    [0.22, cRim],
    [0.22, cLine],
    [0, cLine],
  ];
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const wave = 0.5 + 0.5 * (0.55 * Math.sin(a * 3 + p1) + 0.3 * Math.sin(a * 7 + p2) + 0.15 * Math.sin(a * 13 + p3));
    const top = base + amp * wave;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    // rows 0..5 form three flat bands: (0,1) body, (2,3) rim, (4,5) outline
    rows.forEach(([off, c]) => {
      pos.push(x, off === 99 ? -8 : top - off, z);
      col.push(c.r, c.g, c.b);
    });
    if (i < N) {
      const s = i * 6;
      const t = s + 6;
      for (const k of [0, 2, 4]) idx.push(s + k, s + k + 1, t + k, s + k + 1, t + k + 1, t + k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function Hills({ pal }: { pal: Pal }) {
  const geos = useMemo(() => {
    const rim = (h: string) => new THREE.Color(h).lerp(new THREE.Color(pal.glow), 0.32).getStyle();
    const line = (h: string) => new THREE.Color(h).multiplyScalar(0.3).getStyle();
    const specs: [number, number, number, number][] = [
      [52, 1.0, 9, 11],
      [42, 0.4, 6.5, 12],
      [33, -0.2, 4.2, 13],
    ];
    return specs.map(([radius, base, amp, seed], i) => hillGeometry(radius, base, amp, seed, pal.hills[i], rim(pal.hills[i]), line(pal.hills[i])));
  }, [pal]);
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  return (
    <>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} renderOrder={-60 + i}>
          <meshBasicMaterial vertexColors side={THREE.DoubleSide} fog={false} />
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
      <Body tod={tod} pal={pal} reduced={reduced} />
      {pal.stars && <Stars reduced={reduced} />}
      {tod === "day" && <Rainbow />}
      <Clouds tod={tod} pal={pal} reduced={reduced} />
      <Hills pal={pal} />
    </>
  );
}
