"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import { findPath, resolve } from "./colliders";
import { player, walkTarget } from "./quest";
import { playStep } from "./samples";

// First-person controller with NO physics engine and NO head bob.
//  - W/↑ forward, S/↓ back, A/D strafe, Q/E or ←/→ turn
//  - drag (mouse or touch) to look; pointer lock is never used
//  - touch: the HUD "Walk" button sets touchRef.current.forward
//  - reduced motion: turning snaps in 30° steps and velocity is not smoothed
// Collision against houses is added by the world (Track B); this clamps to the island.

// moveX / moveY: the phone's virtual joystick, -1..1 (x: right is +, y: forward is +); same as D/A and W/S
export type TouchInput = { forward: boolean; moveX?: number; moveY?: number };

type Props = {
  touchRef: MutableRefObject<TouchInput>;
  reducedMotion: boolean;
  radius: number; // island clamp
  start: [number, number, number]; // x, eye height, z
};

const SPEED = 3.2; // m/s
const TIPTOE = 1.5; // m/s while Shift is held: shy critters allow it
const PLAYER_R = 0.45; // body radius for collisions
const TURN = 1.9; // rad/s
const SNAP = Math.PI / 6;
const PITCH_LIMIT = (60 * Math.PI) / 180;

export default function FirstPerson({ touchRef, reducedMotion, radius, start }: Props) {
  const { camera, gl } = useThree();
  const keys = useRef(new Set<string>());
  const yaw = useRef(0);
  const pitch = useRef(0);
  const vel = useRef({ x: 0, z: 0 });
  const stepT = useRef(0);
  const looked = useRef(false); // the visitor dragged to look: takes control back from auto-walk
  const facing = useRef<{ x: number; z: number } | null>(null); // turn to look at this after arriving
  // the route around solid things for the current auto-walk target
  const route = useRef<{ tgt: object | null; points: { x: number; z: number }[]; i: number; reach: number }>({ tgt: null, points: [], i: 0, reach: 0 });

  useEffect(() => {
    camera.position.set(start[0], start[1], start[2]);
    camera.rotation.order = "YXZ";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handled = new Set([
      "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight",
    ]);
    const isField = (t: EventTarget | null) =>
      t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);

    const down = (e: KeyboardEvent) => {
      if (isField(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!handled.has(e.code)) return; // never touch Tab / Enter / Space / Esc
      e.preventDefault();
      if (reducedMotion && !e.repeat) {
        if (e.code === "KeyQ" || e.code === "ArrowLeft") yaw.current += SNAP;
        if (e.code === "KeyE" || e.code === "ArrowRight") yaw.current -= SNAP;
      }
      keys.current.add(e.code);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);

    // drag-to-look
    const el = gl.domElement;
    el.style.touchAction = "none";
    let dragging = false;
    let lx = 0;
    let ly = 0;
    const pd = (e: PointerEvent) => {
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
      el.setPointerCapture?.(e.pointerId);
    };
    const pm = (e: PointerEvent) => {
      if (!dragging) return;
      looked.current = true;
      yaw.current -= (e.clientX - lx) * 0.005;
      pitch.current = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch.current - (e.clientY - ly) * 0.004));
      lx = e.clientX;
      ly = e.clientY;
    };
    const pu = (e: PointerEvent) => {
      dragging = false;
      el.releasePointerCapture?.(e.pointerId);
    };
    el.addEventListener("pointerdown", pd);
    el.addEventListener("pointermove", pm);
    el.addEventListener("pointerup", pu);
    el.addEventListener("pointercancel", pu);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pd);
      el.removeEventListener("pointermove", pm);
      el.removeEventListener("pointerup", pu);
      el.removeEventListener("pointercancel", pu);
    };
  }, [gl, reducedMotion]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1); // a slow phone should not get slow-motion walking
    const k = keys.current;

    if (!reducedMotion) {
      if (k.has("KeyQ") || k.has("ArrowLeft")) yaw.current += TURN * dt;
      if (k.has("KeyE") || k.has("ArrowRight")) yaw.current -= TURN * dt;
    }

    const stickX = touchRef.current.moveX ?? 0;
    const stickY = touchRef.current.moveY ?? 0;
    const stick = Math.hypot(stickX, stickY) > 0.05;
    let fwd = Math.max(-1, Math.min(1, (k.has("KeyW") || k.has("ArrowUp") || touchRef.current.forward ? 1 : 0) -
      (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) + stickY));
    const str = Math.max(-1, Math.min(1, (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0) + stickX));

    // "Where next?" auto-walk: any manual input takes control straight back
    const tg = walkTarget.current;
    if (tg) {
      if (k.size > 0 || touchRef.current.forward || stick || looked.current) {
        walkTarget.current = null;
      } else {
        if (route.current.tgt !== tg) {
          const p = findPath(camera.position.x, camera.position.z, tg.x, tg.z);
          route.current = { tgt: tg, points: p.points, i: 0, reach: p.reach };
        }
        const rt = route.current;
        const dx = tg.x - camera.position.x;
        const dz = tg.z - camera.position.z;
        // arrived: close enough to the target, or as close as the solid things allow
        if (Math.hypot(dx, dz) < Math.max(tg.r, rt.reach + 0.4)) {
          facing.current = tg.face ?? null;
          walkTarget.current = null;
          route.current.tgt = null;
        } else {
          // head for the next waypoint of the route
          let wp = rt.points[Math.min(rt.i, rt.points.length - 1)] ?? { x: tg.x, z: tg.z };
          if (Math.hypot(wp.x - camera.position.x, wp.z - camera.position.z) < 0.55 && rt.i < rt.points.length - 1) {
            rt.i++;
            wp = rt.points[rt.i];
          }
          const wx2 = wp.x - camera.position.x;
          const wz2 = wp.z - camera.position.z;
          const want = Math.atan2(-wx2, -wz2); // forward is -z at yaw 0
          const diff = Math.atan2(Math.sin(want - yaw.current), Math.cos(want - yaw.current));
          yaw.current += reducedMotion ? diff : diff * Math.min(1, 6 * dt);
          fwd = 1;
        }
      }
    }
    // after arriving, turn to look at the thing we came to see (manual input cancels)
    const fc = facing.current;
    if (fc) {
      if (k.size > 0 || touchRef.current.forward || stick || looked.current) {
        facing.current = null;
      } else {
        const want = Math.atan2(-(fc.x - camera.position.x), -(fc.z - camera.position.z));
        const diff = Math.atan2(Math.sin(want - yaw.current), Math.cos(want - yaw.current));
        yaw.current += reducedMotion ? diff : diff * Math.min(1, 6 * dt);
        if (Math.abs(diff) < 0.03) facing.current = null;
      }
    }
    looked.current = false;

    const tiptoe = k.has("ShiftLeft") || k.has("ShiftRight");
    const speed = tiptoe ? TIPTOE : SPEED;
    player.sneak = tiptoe;
    player.yaw = yaw.current;
    // wish vector in world space (forward is -z at yaw 0)
    const sin = Math.sin(yaw.current);
    const cos = Math.cos(yaw.current);
    let wx = (-sin * fwd + cos * str) * speed;
    let wz = (-cos * fwd - sin * str) * speed;
    const len = Math.hypot(wx, wz);
    if (len > speed) {
      wx = (wx / len) * speed;
      wz = (wz / len) * speed;
    }

    // smoothed velocity (instant under reduced motion)
    const a = reducedMotion ? 1 : 1 - Math.exp(-10 * dt);
    vel.current.x += (wx - vel.current.x) * a;
    vel.current.z += (wz - vel.current.z) * a;

    let x = camera.position.x + vel.current.x * dt;
    let z = camera.position.z + vel.current.z * dt;
    const r = Math.hypot(x, z);
    if (r > radius) {
      x = (x / r) * radius;
      z = (z / r) * radius;
    }
    // solid things (houses, trees, lamps...) stop the visitor; sliding along them comes for free
    const solid = resolve(x, z, PLAYER_R);
    x = solid.x;
    z = solid.z;
    player.x = x;
    player.z = z;
    player.moving = Math.hypot(vel.current.x, vel.current.z) > 0.4;
    // footsteps: one per stride, quicker when walking fast, softer on tiptoe
    if (player.moving) {
      stepT.current -= dt * Math.hypot(vel.current.x, vel.current.z);
      if (stepT.current <= 0) {
        stepT.current = 1.25; // metres per step
        playStep(tiptoe);
      }
    } else stepT.current = 0.2;
    camera.position.set(x, start[1], z); // constant eye height: no bob
    camera.rotation.set(pitch.current, yaw.current, 0);
  });

  return null;
}
