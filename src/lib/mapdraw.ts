// Drawing for the map (a round mini-map and a big map). Plain canvas, no React.
//  - the island, the street, the houses, trees and lamps are drawn ONCE into a picture ("bake"),
//    then both maps just copy a piece of it each frame;
//  - the things that change (you, letters, the route, the parcel, lamps, shy critters) are drawn on top.
// World units are metres. x runs right, z runs toward the viewer (so "up" on a north-up map is -z).
import type { Collider } from "./colliders";
import type { TimeOfDay } from "./visits";

export const ISLAND_R = 14;
const R = 15; // the baked picture covers -R..R metres
const B = 26; // pixels per metre in the baked picture
const INK = "#592a35";

type Pal = { sea: string; rim: string; grass: string; grass2: string; road: string; walk: string; curb: string; house: string[]; roof: string[]; tree: string; tree2: string; prop: string; ring: string; text: string };
export const PAL: Record<TimeOfDay, Pal> = {
  day: { sea: "#cfe9ff", rim: "#e0ad8f", grass: "#93d673", grass2: "#7fc861", road: "#e6bfae", walk: "#f6ecd6", curb: "#f3e8cd", house: ["#f4c9b4", "#f7e3bf", "#d7e6c3", "#c9dff1"], roof: ["#c9575f", "#9b6a8a", "#6f8fbf", "#d58a4a"], tree: "#5fb25a", tree2: "#7ccb6e", prop: "#d9b48c", ring: "rgba(255,255,255,.16)", text: INK },
  sunset: { sea: "#f6c4a2", rim: "#c98a8a", grass: "#9bc46c", grass2: "#86b45c", road: "#dba995", walk: "#efd9bd", curb: "#ecd2b4", house: ["#efb9a0", "#f1d3a8", "#c7d6b0", "#b9cfe0"], roof: ["#b5495a", "#8a5c7c", "#5f7fae", "#c27a3e"], tree: "#58a052", tree2: "#72b865", prop: "#cfa57c", ring: "rgba(255,255,255,.14)", text: INK },
  night: { sea: "#3b3556", rim: "#6d5772", grass: "#4d7a63", grass2: "#43695a", road: "#6d5f72", walk: "#8a7f93", curb: "#8d8296", house: ["#8f7f96", "#9a8f9a", "#7d8f94", "#7f8aa8"], roof: ["#7a3f58", "#5b4a78", "#445a88", "#8a5a46"], tree: "#2f6a4f", tree2: "#3a7d5d", prop: "#8c7a78", ring: "rgba(255,255,255,.1)", text: "#fff1cb" },
};

const hash = (n: number) => {
  let h = Math.imul(Math.round(n * 100) ^ 0x9e3779b1, 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};

/** Draw the parts of the world that never move into one picture. */
export function bake(colliders: Collider[], lotZ: number, tod: TimeOfDay): HTMLCanvasElement {
  const pal = PAL[tod];
  const c = document.createElement("canvas");
  c.width = c.height = Math.round(2 * R * B);
  const g = c.getContext("2d")!;
  g.translate(R * B, R * B);
  g.scale(B, B);
  const px = 1 / B;

  // the island: a grass disc with a rim like the paper-stack sides
  g.fillStyle = pal.rim;
  g.beginPath();
  g.arc(0, 0, ISLAND_R + 0.55, 0, 7);
  g.fill();
  g.fillStyle = pal.grass;
  g.beginPath();
  g.arc(0, 0, ISLAND_R, 0, 7);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2.5 * px;
  g.beginPath();
  g.arc(0, 0, ISLAND_R + 0.55, 0, 7);
  g.stroke();
  // lawn patches and distance rings (a little like a radar, so distances can be judged by eye)
  for (let i = 0; i < 26; i++) {
    const a = hash(i * 3.1) * Math.PI * 2;
    const r = 2 + hash(i * 7.7) * 11;
    g.fillStyle = pal.grass2;
    g.beginPath();
    g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 0.7 + hash(i) * 1.4, 0.5 + hash(i + 9) * 0.9, hash(i + 3) * 3, 0, 7);
    g.fill();
  }
  g.strokeStyle = pal.ring;
  g.lineWidth = 1.5 * px;
  g.setLineDash([6 * px, 8 * px]);
  for (const r of [5, 10]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.stroke();
  }
  g.setLineDash([]);

  // the street: cobbles, curbs and sidewalks, from the café to the empty lot
  const top = 6.4;
  const end = lotZ - 1.2;
  g.fillStyle = pal.walk;
  g.fillRect(-3.4, end, 6.8, top - end);
  g.fillStyle = pal.road;
  g.fillRect(-1.55, end, 3.1, top - end);
  g.strokeStyle = pal.curb;
  g.lineWidth = 0.28;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 1.68, end);
    g.lineTo(s * 1.68, top);
    g.stroke();
  }
  g.strokeStyle = "rgba(255,255,255,.55)";
  g.lineWidth = 0.1;
  g.setLineDash([0.6, 0.55]);
  g.beginPath();
  g.moveTo(0, end);
  g.lineTo(0, top);
  g.stroke();
  g.setLineDash([]);

  // houses, trees, lamps and props: everything the visitor cannot walk through
  let n = 0;
  for (const col of colliders) {
    n++;
    if (col.kind === "box") {
      if (Math.abs(col.x) < 0.01 && Math.abs(col.z - lotZ) < 0.01) continue; // the empty lot is drawn live
      const w = col.hw * 2;
      const d = col.hd * 2;
      const i = Math.floor(hash(col.z * 1.7 + col.x) * 4);
      g.fillStyle = "rgba(60,30,40,.2)"; // soft shadow
      g.fillRect(col.x - col.hw + 0.12, col.z - col.hd + 0.14, w, d);
      g.fillStyle = pal.house[i];
      g.strokeStyle = INK;
      g.lineWidth = 2.2 * px;
      g.beginPath();
      g.roundRect(col.x - col.hw, col.z - col.hd, w, d, 0.18);
      g.fill();
      g.stroke();
      g.fillStyle = pal.roof[i]; // the roof
      g.beginPath();
      g.roundRect(col.x - col.hw + 0.22, col.z - col.hd + 0.22, w - 0.44, d - 0.44, 0.12);
      g.fill();
      g.strokeStyle = "rgba(255,255,255,.35)"; // roof ridge
      g.lineWidth = 0.07;
      g.beginPath();
      if (w >= d) {
        g.moveTo(col.x - col.hw + 0.4, col.z);
        g.lineTo(col.x + col.hw - 0.4, col.z);
      } else {
        g.moveTo(col.x, col.z - col.hd + 0.4);
        g.lineTo(col.x, col.z + col.hd - 0.4);
      }
      g.stroke();
    } else if (col.r < 0.4) {
      g.fillStyle = INK; // lamp posts and mailboxes
      g.globalAlpha = 0.7;
      g.beginPath();
      g.arc(col.x, col.z, Math.max(0.16, col.r * 0.8), 0, 7);
      g.fill();
      g.globalAlpha = 1;
    } else if (col.r < 1.15) {
      g.fillStyle = "rgba(60,30,40,.18)";
      g.beginPath();
      g.arc(col.x + 0.1, col.z + 0.12, col.r * 1.35, 0, 7);
      g.fill();
      g.fillStyle = pal.tree; // a tree: two greens and an outline
      g.strokeStyle = INK;
      g.lineWidth = 2 * px;
      g.beginPath();
      g.arc(col.x, col.z, col.r * 1.35, 0, 7);
      g.fill();
      g.stroke();
      g.fillStyle = pal.tree2;
      g.beginPath();
      g.arc(col.x - col.r * 0.3, col.z - col.r * 0.3, col.r * 0.7, 0, 7);
      g.fill();
    } else {
      g.fillStyle = pal.prop; // the quest places' props
      g.strokeStyle = INK;
      g.lineWidth = 2 * px;
      g.beginPath();
      g.arc(col.x, col.z, col.r, 0, 7);
      g.fill();
      g.stroke();
    }
  }
  void n;
  return c;
}

// ------------------------------------------------------------------------------------------------ the view
export type View = { cx: number; cz: number; scale: number; rot: number; W: number; H: number };

export function toScreen(v: View, x: number, z: number) {
  const dx = x - v.cx;
  const dz = z - v.cz;
  const c = Math.cos(v.rot);
  const s = Math.sin(v.rot);
  return { x: v.W / 2 + (dx * c - dz * s) * v.scale, y: v.H / 2 + (dx * s + dz * c) * v.scale };
}
export function toWorld(v: View, sx: number, sy: number) {
  const ux = (sx - v.W / 2) / v.scale;
  const uy = (sy - v.H / 2) / v.scale;
  const c = Math.cos(-v.rot);
  const s = Math.sin(-v.rot);
  return { x: v.cx + ux * c - uy * s, z: v.cz + ux * s + uy * c };
}

export type MapData = {
  tod: TimeOfDay;
  player: { x: number; z: number; yaw: number };
  stage: "quest" | "popup" | "door" | "open";
  lotZ: number;
  letters: { letter: string; x: number; z: number; found: boolean; name: string }[];
  lamps: { x: number; z: number; lit: boolean }[];
  critters: { x: number; z: number }[];
  kittensFound: { x: number; z: number }[];
  parcel: { status: "idle" | "run" | "done" | "fail"; leg: number } | null;
  crate: { x: number; z: number } | null;
  pads: { x: number; z: number }[];
  route: { x: number; z: number }[] | null; // from the player to the objective
  objective: { x: number; z: number; kind: "letter" | "pad" | "home" } | null;
  houses: { name: string; x: number; z: number }[]; // where each house name goes
  t: number; // seconds, for pulsing
  reduced: boolean;
  full: boolean;
  font: string;
  words: { cafe: string; start: string; lot: string; home: string };
};

/** Draw one map frame. `round` clips to a circle (the mini-map). */
export function drawMap(ctx: CanvasRenderingContext2D, baked: HTMLCanvasElement | null, v: View, d: MapData, round: boolean) {
  const pal = PAL[d.tod];
  const { W, H } = v;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (round) {
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W / 2, 0, 7);
    ctx.clip();
  }
  ctx.fillStyle = pal.sea;
  ctx.fillRect(0, 0, W, H);

  // the baked world, turned and scaled into place
  if (baked) {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(v.rot);
    ctx.scale(v.scale, v.scale);
    ctx.translate(-v.cx, -v.cz);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(baked, -R, -R, 2 * R, 2 * R);
    ctx.restore();
  }
  const S = (x: number, z: number) => toScreen(v, x, z);
  const u = Math.min(W, H) / (d.full ? 560 : 170); // sizes of icons follow the size of the map
  ctx.font = `800 ${Math.round((d.full ? 13 : 10) * (d.full ? 1 : 1))}px ${d.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = (txt: string, x: number, y: number, size = 12) => {
    ctx.font = `800 ${size}px ${d.font}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = d.tod === "night" ? "rgba(40,30,70,.9)" : "rgba(255,250,240,.95)";
    ctx.lineJoin = "round";
    ctx.strokeText(txt, x, y);
    ctx.fillStyle = pal.text;
    ctx.fillText(txt, x, y);
  };
  // keep an icon on the map: an icon past the rim sits on the rim instead (so a far target still points the way)
  const clampToView = (p: { x: number; y: number }, pad: number) => {
    if (round) {
      const rad = W / 2 - pad;
      const dx = p.x - W / 2;
      const dy = p.y - H / 2;
      const dist = Math.hypot(dx, dy);
      return dist > rad ? { x: W / 2 + (dx / dist) * rad, y: H / 2 + (dy / dist) * rad, edge: true } : { ...p, edge: false };
    }
    const x = Math.min(Math.max(p.x, pad), W - pad);
    const y = Math.min(Math.max(p.y, pad), H - pad);
    return { x, y, edge: x !== p.x || y !== p.y };
  };

  // ---- labels on the big map: the café, the start, the house names (the pieces of the missing address)
  if (d.full) {
    const cafe = S(0, 7.9);
    label(d.words.cafe, cafe.x, cafe.y, 13);
    const st = S(0, 3);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 5 * u, 0, 7);
    ctx.fill();
    ctx.stroke();
    label(d.words.start, st.x + 38 * u, st.y, 11);
    for (const h of d.houses) {
      const p = S(h.x, h.z);
      label(h.name, p.x, p.y, 11);
    }
  }

  // ---- the empty lot: dashed until the letters make it pop up into a house
  {
    const p = S(0, d.lotZ);
    const w = 3.8 * v.scale;
    const hh = 3.2 * v.scale;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(v.rot);
    if (d.stage === "quest") {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.beginPath();
      ctx.roundRect(-w / 2, -hh / 2, w, hh, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = "#f8c9ba";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -hh / 2, w, hh, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#b87579";
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 5, -hh / 2 + 5, w - 10, hh - 10, 4);
      ctx.fill();
    }
    ctx.restore();
    if (d.full) label(d.stage === "quest" ? d.words.lot : d.words.home, p.x, p.y - hh / 2 - 12, 12);
  }

  // ---- the route to what comes next (dotted, around the houses)
  if (d.route && d.route.length) {
    const pts = [S(d.player.x, d.player.z), ...d.route.map((r) => S(r.x, r.z))];
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const draw = (col: string, w: number, dash: number[], off: number) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.setLineDash(dash);
      ctx.lineDashOffset = off;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    };
    const off = d.reduced ? 0 : -d.t * 18;
    draw("rgba(255,255,255,.95)", (d.full ? 7 : 6) * Math.max(u, 0.7), [], 0);
    draw("#2a9ed8", (d.full ? 3.6 : 3) * Math.max(u, 0.7), [7, 6], off);
    ctx.restore();
  }

  // ---- lamps (night): warm when lit
  for (const l of d.lamps) {
    const p = S(l.x, l.z);
    if (!round && (p.x < 0 || p.y < 0 || p.x > W || p.y > H)) continue;
    ctx.fillStyle = l.lit ? "#ffe39a" : "#6d5f72";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    if (l.lit) {
      const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 16 * u);
      gr.addColorStop(0, "rgba(255,227,154,.8)");
      gr.addColorStop(1, "rgba(255,227,154,0)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 16 * u, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#ffe39a";
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.6 * u, 0, 7);
    ctx.fill();
    ctx.stroke();
  }

  // ---- shy critters nearby (a little radar), and kittens already found
  for (const c of d.critters) {
    if (Math.hypot(c.x - d.player.x, c.z - d.player.z) > 10 && !d.full) continue;
    const p = S(c.x, c.z);
    const pulse = d.reduced ? 1 : 0.8 + 0.2 * Math.sin(d.t * 6 + c.x);
    ctx.fillStyle = "#ffd95e";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2 * u * pulse, 0, 7);
    ctx.fill();
    ctx.stroke();
  }
  for (const k of d.kittensFound) {
    const p = S(k.x, k.z);
    ctx.fillStyle = "#fff1cb";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5 * u, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `800 ${Math.round(8 * u + 2)}px ${d.font}`;
    ctx.fillText("♥", p.x, p.y + 0.5);
  }

  // ---- parcel: the crate while it waits, numbered pads while it is being delivered
  if (d.crate && d.parcel && (d.parcel.status === "idle" || d.parcel.status === "fail")) {
    const p = clampToView(S(d.crate.x, d.crate.z), 12);
    ctx.fillStyle = "#e9b98f";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(p.x - 7 * u, p.y - 6 * u, 14 * u, 12 * u, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff7f6e";
    ctx.fillRect(p.x - 1.5 * u, p.y - 6 * u, 3 * u, 12 * u);
    ctx.fillRect(p.x - 7 * u, p.y - 1.5 * u, 14 * u, 3 * u);
  }
  if (d.parcel && d.parcel.status === "run") {
    d.pads.forEach((pad, i) => {
      const cur = i === d.parcel!.leg;
      if (i < d.parcel!.leg) return;
      const p = clampToView(S(pad.x, pad.z), 14);
      const r = (cur ? 9 : 7) * u * (cur && !d.reduced ? 1 + 0.12 * Math.sin(d.t * 6) : 1);
      ctx.fillStyle = cur ? "#7fd0ff" : "rgba(127,208,255,.45)";
      ctx.strokeStyle = INK;
      ctx.lineWidth = cur ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `800 ${Math.round(r * 1.2)}px ${d.font}`;
      ctx.fillText(String(i + 1), p.x, p.y + 1);
    });
  }

  // ---- the four letters (little envelopes); one far away sits on the rim and points the way
  for (const l of d.letters) {
    if (l.found) continue;
    const raw = S(l.x, l.z);
    const p = clampToView(raw, 14);
    const bob = d.reduced ? 0 : Math.sin(d.t * 3 + l.x) * 1.2;
    const w = (d.full ? 24 : 19) * Math.max(u, 0.8);
    const h = w * 0.72;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    if (p.edge) ctx.globalAlpha = 0.95;
    ctx.fillStyle = "#f8c9ba";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 1, -h / 2 + 1);
    ctx.lineTo(0, 1);
    ctx.lineTo(w / 2 - 1, -h / 2 + 1);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `800 ${Math.round(h * 0.62)}px Georgia, serif`;
    ctx.fillText(l.letter, 0, h * 0.2);
    ctx.restore();
    if (d.full) label(l.name, p.x, p.y + h / 2 + 12, 11);
  }

  // ---- the objective: a bright ring so the eye finds it at once
  if (d.objective) {
    const o = clampToView(S(d.objective.x, d.objective.z), 10);
    const pulse = d.reduced ? 1 : 1 + 0.18 * Math.sin(d.t * 5);
    ctx.strokeStyle = "#2a9ed8";
    ctx.lineWidth = 3;
    ctx.globalAlpha = o.edge ? 0.9 : 0.8;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 15 * u * pulse, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // ---- you: a pointer with a soft view cone
  {
    const p = S(d.player.x, d.player.z);
    const fx = -Math.sin(d.player.yaw);
    const fz = -Math.cos(d.player.yaw);
    const c = Math.cos(v.rot);
    const s = Math.sin(v.rot);
    const ang = Math.atan2(fx * s + fz * c, fx * c - fz * s); // where "forward" points on this map
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    const cone = ctx.createRadialGradient(0, 0, 0, 0, 0, 62 * u);
    cone.addColorStop(0, "rgba(255,255,255,.55)");
    cone.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 62 * u, -0.78, 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff1cb";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(11 * u, 0);
    ctx.lineTo(-7 * u, -7.5 * u);
    ctx.lineTo(-3 * u, 0);
    ctx.lineTo(-7 * u, 7.5 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ---- north: a small "N" on the rim of the round map (it turns as you turn)
  if (round) {
    const a = -Math.PI / 2 + v.rot;
    const nx = W / 2 + Math.cos(a) * (W / 2 - 11);
    const ny = H / 2 + Math.sin(a) * (H / 2 - 11);
    ctx.fillStyle = "rgba(89,42,53,.9)";
    ctx.beginPath();
    ctx.arc(nx, ny, 8, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#fff1cb";
    ctx.font = `800 10px ${d.font}`;
    ctx.fillText("N", nx, ny + 0.5);
  }
  ctx.restore();
}
