"use client";

// A smooth atmospheric sky and the far world around the floating island:
//   sky dome (gradient + warm horizon haze + sun/moon with a soft halo + stars, all in one shader)
//   -> 3D cloud puffs (softly lit from the sun side, drifting) -> low mist banks
//   -> layered hills, each hazier than the one in front -> the sea of mist the island floats on
// One palette per time of day; the horizon colour is also the scene fog, so everything melts into it.
// Everything is unlit and ignores fog (colours are mixed by hand), about ten draw calls.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mulberry32 } from "../lib/seed";
import type { TimeOfDay } from "../lib/visits";

type Pal = {
  sky: [string, string, string, string]; // from the horizon up
  mist: string;
  hills: [string, string, string]; // far, middle, near
  cloudLit: string;
  cloudShade: string;
  lowCloud: string;
  sun: string;
  glow: string;
  stars: boolean;
};

/** The horizon colour doubles as the fog colour, so the island melts into the sky. */
export const horizonOf = (t: TimeOfDay) => SKY_PAL[t].sky[0];

export const SKY_PAL: Record<TimeOfDay, Pal> = {
  day: {
    sky: ["#f6efd9", "#bfe0ee", "#86c3ea", "#4c97d8"],
    mist: "#eef6f4",
    hills: ["#a9c9a0", "#86b77d", "#639c5f"],
    cloudLit: "#ffffff",
    cloudShade: "#b7c9e0",
    lowCloud: "#ffffff",
    sun: "#fff1c4",
    glow: "#ffe7a8",
    stars: false,
  },
  sunset: {
    sky: ["#ffcf94", "#ff9e72", "#d9688f", "#5d4797"],
    mist: "#f2a98f",
    hills: ["#c98aa0", "#a4678f", "#7a4f7d"],
    cloudLit: "#ffd9bd",
    cloudShade: "#a8658f",
    lowCloud: "#ffb99a",
    sun: "#ffc27a",
    glow: "#ff9a62",
    stars: false,
  },
  night: {
    sky: ["#4d4a8c", "#34327a", "#1f1d5c", "#0d0b34"],
    mist: "#363163",
    hills: ["#4a4478", "#37326a", "#282456"],
    cloudLit: "#8f8bd0",
    cloudShade: "#3d3a7c",
    lowCloud: "#5b5590",
    sun: "#fff3c2",
    glow: "#8d9cff",
    stars: true,
  },
};

// the direction of the sun / moon (the street runs toward -z)
const BODY_DIR: Record<TimeOfDay, [number, number, number]> = {
  day: [-0.55, 0.42, -1],
  sunset: [-0.5, 0.12, -1],
  night: [0.5, 0.5, -1],
};
const BODY_SIZE: Record<TimeOfDay, number> = { day: 0.045, sunset: 0.075, night: 0.05 }; // radius in radians

// ------------------------------------------------------------------ dome
function Dome({ tod, pal, reduced }: { tod: TimeOfDay; pal: Pal; reduced: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  const uniforms = useMemo(
    () => ({
      b0: { value: new THREE.Color() },
      b1: { value: new THREE.Color() },
      b2: { value: new THREE.Color() },
      b3: { value: new THREE.Color() },
      mist: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3() },
      sunCol: { value: new THREE.Color() },
      glow: { value: new THREE.Color() },
      size: { value: 0.05 },
      night: { value: 0 },
      time: { value: 0 },
    }),
    [],
  );
  useLayoutEffect(() => {
    uniforms.b0.value.set(pal.sky[0]);
    uniforms.b1.value.set(pal.sky[1]);
    uniforms.b2.value.set(pal.sky[2]);
    uniforms.b3.value.set(pal.sky[3]);
    uniforms.mist.value.set(pal.mist);
    uniforms.sunDir.value.set(...BODY_DIR[tod]).normalize();
    uniforms.sunCol.value.set(pal.sun);
    uniforms.glow.value.set(pal.glow);
    uniforms.size.value = BODY_SIZE[tod];
    uniforms.night.value = tod === "night" ? 1 : 0;
  }, [pal, tod, uniforms]);
  useFrame(({ clock }) => {
    ref.current?.position.copy(camera.position); // the sky never gets closer
    if (!reduced) uniforms.time.value = clock.elapsedTime;
  });

  return (
    <mesh ref={ref} renderOrder={-100} frustumCulled={false}>
      <sphereGeometry args={[70, 32, 20]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        depthTest={false}
        fog={false}
        uniforms={uniforms}
        vertexShader={`varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
        fragmentShader={`
          uniform vec3 b0; uniform vec3 b1; uniform vec3 b2; uniform vec3 b3; uniform vec3 mist;
          uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 glow;
          uniform float size; uniform float night; uniform float time;
          varying vec3 vDir;
          float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
          void main(){
            vec3 d = normalize(vDir);
            float h = d.y;
            // a smooth four-stop gradient
            vec3 c = mix(b0, b1, smoothstep(-0.02, 0.18, h));
            c = mix(c, b2, smoothstep(0.12, 0.5, h));
            c = mix(c, b3, smoothstep(0.4, 0.95, h));
            // warm haze hugging the horizon
            c = mix(c, b0, pow(1.0 - clamp(abs(h), 0.0, 1.0), 6.0) * 0.55);
            // below the horizon: the sea of mist
            c = mix(c, mist, smoothstep(0.0, -0.05, h));
            // sun or moon: a soft halo around a bright disc
            float s = max(dot(d, sunDir), 0.0);
            float ang = acos(clamp(s, 0.0, 1.0));
            float disc = 1.0 - smoothstep(size * 0.9, size, ang);
            float halo = pow(s, 14.0) * 0.5 + pow(s, 120.0) * 0.9;
            c += glow * halo * (1.0 - night * 0.45);
            c = mix(c, sunCol * 1.25, disc);
            // night: faint twinkling stars
            if (night > 0.5 && h > 0.05) {
              vec3 g = floor(d * 90.0);
              float r = hash(g);
              float star = step(0.9965, r) * (0.55 + 0.45 * sin(time * 2.0 + r * 60.0));
              c += vec3(1.0, 0.96, 0.85) * star * smoothstep(0.05, 0.25, h);
            }
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

// ------------------------------------------------------------------ clouds
// Cloud clusters made of faceted puffs, shaded from the sun side (light on top, shade underneath).
function puffClouds(count: number, seed: number, radius: [number, number], y: [number, number], size: [number, number], lit: THREE.Color, shade: THREE.Color) {
  const r = mulberry32(seed);
  const parts: THREE.BufferGeometry[] = [];
  const col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.5;
    const rad = radius[0] + r() * (radius[1] - radius[0]);
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;
    const cy = y[0] + r() * (y[1] - y[0]);
    const s = size[0] + r() * (size[1] - size[0]);
    // a heap of billows: a few big ones for the body, many small ones crowding its top and edges
    const puffs = 26;
    for (let p = 0; p < puffs; p++) {
      const big = p < 7;
      const t = big ? p / 6 - 0.5 : r() - 0.5;
      const dome = Math.max(0, 1 - Math.abs(t) * 1.9);
      const rr = s * (big ? 0.13 + 0.13 * dome : 0.055 + r() * 0.075) * (0.9 + r() * 0.25);
      const g = new THREE.IcosahedronGeometry(1, big ? 4 : 2);
      const wob = r() * 20;
      const q = g.getAttribute("position");
      for (let v = 0; v < q.count; v++) {
        const x = q.getX(v);
        const y = q.getY(v);
        const z = q.getZ(v);
        const k = 1 + 0.09 * Math.sin(x * 4.2 + wob) * Math.sin(y * 4.7 - wob) * Math.cos(z * 3.9 + wob) + 0.04 * Math.sin(x * 9 - wob) * Math.cos(y * 8 + z * 7 + wob);
        q.setXYZ(v, x * k * rr, Math.max(y, -0.35) * k * rr * 0.86, z * k * rr); // flat bases, like real fair-weather clouds
      }
      // tangent direction, so a cluster lies along the sky instead of pointing at the island
      const tx = -Math.sin(a);
      const tz = Math.cos(a);
      const along = t * s * 1.35;
      const up = big ? dome * s * 0.07 : (0.02 + r() * 0.2 * dome) * s;
      const out = big ? 0 : (r() - 0.6) * s * 0.16;
      g.translate(cx + tx * along - Math.cos(a) * -out, cy + up, cz + tz * along - Math.sin(a) * -out);
      const n = g.getAttribute("normal");
      const colors = new Float32Array(n.count * 3);
      for (let v = 0; v < n.count; v++) {
        const k = THREE.MathUtils.smoothstep(n.getY(v), -0.7, 0.7); // 0 = underside, 1 = sunlit top
        col.copy(shade).lerp(lit, k);
        colors[v * 3] = col.r;
        colors[v * 3 + 1] = col.g;
        colors[v * 3 + 2] = col.b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      g.deleteAttribute("uv");
      parts.push(g);
    }
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  return merged;
}

// soft, outline-free mist banks for the low layer
function mistTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    for (const [x, y, r] of [
      [60, 78, 40],
      [110, 66, 46],
      [160, 66, 48],
      [204, 78, 38],
      [130, 84, 44],
    ]) {
      const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.25);
      gr.addColorStop(0, "rgba(255,255,255,0.9)");
      gr.addColorStop(0.6, "rgba(255,255,255,0.5)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 128);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function bankGeometry(count: number, seed: number, radius: [number, number], y: [number, number], size: [number, number]) {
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
    const tx = -Math.sin(a);
    const tz = Math.cos(a);
    const base = pos.length / 3;
    for (const [sx, sy, u, v] of [
      [-1, -1, 0, 0],
      [1, -1, 1, 0],
      [1, 1, 1, 1],
      [-1, 1, 0, 1],
    ] as const) {
      pos.push(cx + tx * sx * (w / 2), cy + sy * (h / 2), cz + tz * sx * (w / 2));
      uv.push(u, v);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function Clouds({ pal, reduced }: { pal: Pal; reduced: boolean }) {
  const high = useRef<THREE.Group>(null);
  const low = useRef<THREE.Group>(null);
  const mistTex = useMemo(mistTexture, []);
  const highGeo = useMemo(() => puffClouds(8, 7, [36, 54], [10, 19], [11, 17], new THREE.Color(pal.cloudLit), new THREE.Color(pal.cloudShade)), [pal]);
  const lowGeo = useMemo(() => bankGeometry(8, 21, [22, 36], [-2.6, -0.6], [18, 28]), []);
  useEffect(
    () => () => {
      mistTex.dispose();
      highGeo?.dispose();
      lowGeo.dispose();
    },
    [mistTex, highGeo, lowGeo],
  );
  useFrame(({ clock }, dt) => {
    if (reduced) return;
    const d = Math.min(dt, 0.1);
    if (high.current) {
      high.current.rotation.y += d * 0.005;
      high.current.position.y = Math.sin(clock.elapsedTime * 0.5) * 0.35;
    }
    if (low.current) low.current.rotation.y -= d * 0.004;
  });
  return (
    <>
      <group ref={high}>
        {highGeo && (
          <mesh geometry={highGeo} renderOrder={-80}>
            <meshBasicMaterial toneMapped={false} vertexColors transparent opacity={0.96} depthWrite={false} fog={false} />
          </mesh>
        )}
      </group>
      <group ref={low}>
        <mesh geometry={lowGeo} renderOrder={-70}>
          <meshBasicMaterial toneMapped={false} map={mistTex} color={pal.lowCloud} transparent opacity={0.8} depthWrite={false} fog={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ hills + mist
// Layered hills with a soft gradient (lighter near the crest) and atmospheric haze: the farther
// the layer, the more it takes on the horizon colour. No outlines.
function hillGeometry(radius: number, base: number, amp: number, seed: number, body: THREE.Color, crest: THREE.Color) {
  const r = mulberry32(seed);
  const p1 = r() * 6.28;
  const p2 = r() * 6.28;
  const p3 = r() * 6.28;
  const N = 120;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const wave = 0.5 + 0.5 * (0.55 * Math.sin(a * 3 + p1) + 0.3 * Math.sin(a * 7 + p2) + 0.15 * Math.sin(a * 13 + p3));
    const top = base + amp * wave;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    pos.push(x, -8, z, x, top, z);
    col.push(body.r, body.g, body.b, crest.r, crest.g, crest.b);
    if (i < N) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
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
    const haze = new THREE.Color(pal.sky[0]);
    const specs: [number, number, number, number, number][] = [
      [52, 1.0, 9, 11, 0.45],
      [42, 0.4, 6.5, 12, 0.28],
      [33, -0.2, 4.2, 13, 0.12],
    ];
    return specs.map(([radius, base, amp, seed, mistAmount], i) => {
      const body = new THREE.Color(pal.hills[i]).lerp(haze, mistAmount);
      const crest = body.clone().lerp(new THREE.Color(pal.glow), 0.18); // sunlit crest
      return hillGeometry(radius, base, amp, seed, body, crest);
    });
  }, [pal]);
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  return (
    <>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} renderOrder={-60 + i}>
          <meshBasicMaterial toneMapped={false} vertexColors side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
      {/* the mist the island floats on */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, 0]} renderOrder={-65}>
        <circleGeometry args={[70, 48]} />
        <meshBasicMaterial toneMapped={false} color={pal.mist} fog={false} />
      </mesh>
    </>
  );
}

export default function Sky({ tod, reduced }: { tod: TimeOfDay; reduced: boolean }) {
  const pal = SKY_PAL[tod];
  return (
    <>
      <Dome tod={tod} pal={pal} reduced={reduced} />
      <Clouds pal={pal} reduced={reduced} />
      <Hills pal={pal} />
    </>
  );
}
