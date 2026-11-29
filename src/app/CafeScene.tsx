import CounterBell from "./CounterBell";
import type { TimeOfDay } from "../lib/visits";

// The café counter: first screen of the 404. Layers and positions come from
// public/assets/cafe/index.md (scene coordinate system 1200 x 800). Every layer
// is a decorative <img> (alt=""); the words of the page are real HTML below it.
// Pure markup (no hooks), so it renders on the server with no JavaScript; the
// only interactive piece is the counter bell.

const A = "/assets";

type Layer = { src: string; x: number; y: number; w: number; cls?: string };

const toStyle = (l: Layer) => ({
  left: `${(l.x / 1200) * 100}%`,
  top: `${(l.y / 800) * 100}%`,
  width: `${(l.w / 1200) * 100}%`,
});

export default function CafeScene({ tod = "day", interactive = true }: { tod?: TimeOfDay; interactive?: boolean }) {
  const night = tod === "night"; // visit 3: dark window, dim lamp, a sleepy Mochi
  const layers: Layer[] = [
    { src: `${A}/cafe/${night ? "window-night" : "window-day"}.svg`, x: 80, y: 60, w: 330 },
    { src: `${A}/cafe/${night ? "lamp-dim" : "lamp-on"}.svg`, x: 500, y: 0, w: 240 },
    { src: `${A}/cafe/back-shelf.svg`, x: 740, y: 128, w: 420 },
    { src: `${A}/cafe/counter.svg`, x: 0, y: 510, w: 1200 },
    // Mochi asleep on the letter that blew out of her sack; the postmark says why
    { src: `${A}/characters/mochi/${night ? "mochi-sleepy-night" : "mochi-asleep-letter"}.svg`, x: night ? 410 : 380, y: night ? 262 : 296, w: night ? 264 : 320, cls: "scene-mochi" },
    { src: `${A}/mail/postmark.svg`, x: 560, y: 372, w: 250, cls: "scene-postmark" },
  ];

  return (
    <div className="scene" aria-hidden="true">
      {layers.map((l) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={l.src} src={l.src} alt="" className={l.cls} style={toStyle(l)} draggable={false} />
      ))}
      {/* three puffs of steam from the kettle spout (scene 754,250) */}
      {[0, 1, 2].map((i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={`${A}/world/steam-puff.svg`}
          alt=""
          className="scene-steam"
          style={{ left: `${((754 - 12) / 1200) * 100}%`, top: `${(214 / 800) * 100}%`, width: `${(46 / 1200) * 100}%`, animationDelay: `${i * 1.1}s` }}
          draggable={false}
        />
      ))}
      {tod !== "day" && <div className={`scene-tint ${tod}`} />}
      {interactive && <CounterBell />}
    </div>
  );
}
