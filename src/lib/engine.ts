import type { Emotion, GameEvent, Line, Rule } from "../contracts/types";

// Bark rules engine (Valve "dynamic dialog" idea, tiny version):
// an event arrives, current facts are matched against content/rules.json,
// the MOST SPECIFIC matching rule wins (more criteria = more specific), and
// less specific rules act as fallbacks. Rules on cooldown are skipped so a
// general rule can step in. Lines never repeat until all have been said.
// Pure and dependency-free so scripts/selftest.mjs can test it.

export type Facts = Record<string, string | number | boolean>;
export type Chattiness = "chatty" | "quiet" | "hush";

export type Pick = {
  ruleId: string;
  lineId: string;
  follow?: string[];
  priority: Rule["priority"];
  /** How many criteria the winning rule had (more = more specific). */
  specificity: number;
  emotion?: Emotion;
  action?: Line["action"];
  remember?: Rule["remember"];
};

/** chatty = everything; quiet = events only (no hints/idle); hush = essentials. */
export function maxPriorityFor(c: Chattiness): number {
  return c === "chatty" ? 4 : c === "quiet" ? 2 : 1;
}

export function createEngine(rules: Rule[], rng: () => number = Math.random) {
  const lastFired = new Map<string, number>();
  const said = new Map<string, Set<string>>();
  let lastLine = "";

  const satisfied = (rule: Rule, ctx: Record<string, unknown>) =>
    Object.entries(rule.criteria).every(([k, want]) => {
      if (k.endsWith("Gte")) return Number(ctx[k.slice(0, -3)] ?? 0) >= Number(want);
      return (ctx[k] ?? false) === want;
    });

  function pick(
    event: GameEvent,
    facts: Facts,
    opts: { now: number; maxPriority: number },
  ): Pick | null {
    const ctx = { ...facts, ...event } as Record<string, unknown>;
    const candidates = rules.filter(
      (r) =>
        r.concept === event.type &&
        r.priority <= opts.maxPriority &&
        satisfied(r, ctx) &&
        !(r.cooldown && opts.now - (lastFired.get(r.id) ?? -Infinity) < r.cooldown * 1000),
    );
    if (!candidates.length) return null;

    const top = Math.max(...candidates.map((r) => Object.keys(r.criteria).length));
    const best = candidates.filter((r) => Object.keys(r.criteria).length === top);
    const rule = best[Math.floor(rng() * best.length)];

    // shuffle-bag style choice: unseen lines first, never the same line twice in a row
    let seen = said.get(rule.id);
    if (!seen) said.set(rule.id, (seen = new Set()));
    let pool = rule.lines.filter((l) => !seen!.has(l));
    if (!pool.length) {
      seen.clear();
      pool = rule.lines.filter((l) => l !== lastLine);
      if (!pool.length) pool = rule.lines;
    }
    const lineId = pool[Math.floor(rng() * pool.length)];
    seen.add(lineId);
    lastLine = lineId;
    lastFired.set(rule.id, opts.now);

    return {
      ruleId: rule.id,
      lineId,
      follow: rule.follow,
      priority: rule.priority,
      specificity: top,
      emotion: rule.emotion,
      action: rule.action,
      remember: rule.remember,
    };
  }

  return { pick };
}
