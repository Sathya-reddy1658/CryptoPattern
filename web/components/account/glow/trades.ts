import { DOWN, ease, FIRE, GLASS, GOLD, mix, UP, type Frame, type Glow, type Rgb, type Scene } from "./engine";

export interface TradeDot {
  id: string;
  /** Null while the trade is open. */
  result: number | null;
  /** Which piles it belongs to. */
  groups: number[];
}
export interface TradesInput {
  /** Oldest first. */
  trades: TradeDot[];
  /** Null: one after another, as a chart. A number: that many piles. */
  piles: number | null;
  /** The pile to put light on, or -1. */
  hot: number;
  /** A trade that is being written down now. */
  ghost: number | null;
}
interface Body {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  colour: Rgb;
  heat: number;
  /** How quickly this one flies. Different for each, so they move like a flock. */
  speed: number;
}
type Place = Omit<Body, "speed">;

const LINE = 3.1;
const colourOf = (r: number | null): Rgb => (r === null ? GOLD : r > 0 ? UP : r < 0 ? DOWN : GLASS);
/** More piles than this do not fit beside each other. The page lists the rest. */
export const pilesThatFit = (width: number) => (width < 640 ? 4 : 7);

/** Every trade is one candle. In a row they are the person's own chart; asked a question, they fly into piles. */
export default class Trades implements Scene<TradesInput> {
  private input: TradesInput = { trades: [], piles: null, hot: -1, ghost: null };
  private readonly bodies = new Map<string, Body>();
  private goals = new Map<string, Place>();
  private span = 12;
  private width = 12;
  private shape = 0;

  set(input: TradesInput) {
    this.input = input;
    this.shape = 0;
  }

  private plan(aspect: number) {
    const { trades, piles, ghost, hot } = this.input;
    const goals = new Map<string, Place>();
    if (piles === null) {
      const all = ghost === null ? trades : [...trades, { id: "ghost", result: ghost, groups: [] }];
      // The person's own chart: every candle opens where the one before it closed.
      let level = 0;
      const steps = all.map((t) => ({ t, from: level, to: (level += t.result ?? 0) }));
      const top = Math.max(0, ...steps.map((s) => s.to));
      const low = Math.min(0, ...steps.map((s) => s.to));
      const room = Math.max(1.4, Math.min(aspect, 2.6)) * 4.6;
      const tall = 4.4 / Math.max(0.03, top - low);
      const step = room / Math.max(9, all.length);
      this.span = room;
      steps.forEach(({ t, from, to }, i) => {
        const h = Math.max(0.05, Math.abs(to - from) * tall);
        goals.set(t.id, {
          x: (i + 0.5 - all.length / 2) * step,
          y: 0.7 + (Math.min(from, to) - low) * tall,
          z: 0,
          w: step * 0.62,
          h: t.result === null ? 0.5 : h,
          colour: colourOf(t.result),
          heat: t.id === "ghost" ? 1.2 : i === all.length - 1 ? 0.6 : 0.16,
        });
      });
    } else {
      const gap = 2.1;
      const members = Array.from({ length: piles }, (_, p) => trades.filter((t) => t.result !== null && t.groups.includes(p)));
      // The same number of columns in every pile, so their heights can be compared.
      const side = Math.max(1, Math.ceil(Math.sqrt(Math.max(1, ...members.map((m) => m.length)) / 9)));
      const sums = members.map((m) => [m.reduce((n, t) => n + Math.max(0, t.result!), 0), m.reduce((n, t) => n + Math.max(0, -t.result!), 0)]);
      const scale = Math.min(2.3 / Math.max(0.01, ...sums.map((s) => s[0])), 2.6 / Math.max(0.01, ...sums.map((s) => s[1])));
      const wide = 1.15 / side;
      this.span = piles * gap;
      members.forEach((list, p) => {
        const stacks = Array.from({ length: side * side }, () => [0.05, 0.05]);
        for (const t of [...list].sort((a, b) => Math.abs(b.result!) - Math.abs(a.result!))) {
          const down = t.result! < 0 ? 1 : 0;
          const column = stacks.reduce((best, s, i) => (s[down] < stacks[best][down] ? i : best), 0);
          const h = Math.max(0.015, Math.abs(t.result!) * scale * side * side);
          const id = goals.has(t.id) ? `${t.id}+${p}` : t.id;
          goals.set(id, {
            x: (p + 0.5 - piles / 2) * gap + ((column % side) + 0.5 - side / 2) * wide,
            y: down ? LINE - stacks[column][1] - h : LINE + stacks[column][0],
            z: (Math.floor(column / side) + 0.5 - side / 2) * wide,
            w: wide * 0.88,
            h: h * 0.94,
            colour: colourOf(t.result),
            heat: hot === p ? 0.55 : hot < 0 ? 0.2 : 0.04,
          });
          stacks[column][down] += h;
        }
      });
    }
    // A trade with two mistakes stands in two piles, and is one candle again in the chart.
    for (const id of this.bodies.keys()) if (!goals.has(id)) this.bodies.delete(id);
    this.goals = goals;
  }

  frame(g: Glow, f: Frame) {
    const aspect = g.width / g.height;
    if (this.shape !== aspect) this.plan((this.shape = aspect));
    const { piles, trades } = this.input;
    let n = 0;
    for (const [id, to] of this.goals) {
      let b = this.bodies.get(id);
      if (!b) {
        // New trades fall into place, one after another on the first look.
        const twin = this.bodies.get(id.split("+")[0]);
        b = twin ? { ...twin } : { ...to, y: to.y + 5 + n * (this.bodies.size > n + 3 ? 0 : 0.16), heat: 1.4, speed: 0 };
        b.speed = 3 + ((n * 37) % 23) / 8;
        this.bodies.set(id, b);
      }
      n++;
      b.x = ease(b.x, to.x, b.speed, f);
      b.y = ease(b.y, to.y, b.speed, f);
      b.z = ease(b.z, to.z, b.speed, f);
      b.w = ease(b.w, to.w, b.speed, f);
      b.h = ease(b.h, to.h, b.speed, f);
      b.heat = ease(b.heat, to.heat, 2.5, f);
      b.colour = to.colour;
    }
    this.width = ease(this.width, this.span, 3, f);

    const fov = 34;
    const half = Math.tan((fov * Math.PI) / 360);
    const away = Math.max((piles === null ? 8 : 7.4) / (2 * half), (this.width + 1.6) / (2 * half * aspect));
    const swing = (piles === null ? -0.2 : 0.16) + Math.sin(f.time * 0.24) * 0.07 + f.aim.x * 0.12;
    g.look([Math.sin(swing) * away, 3.7 - f.aim.y * 0.4, Math.cos(swing) * away], [0, 2.95, 0], fov);
    g.light = mix(FIRE, GOLD, 0.1);
    g.sun = [0, 0.05, 0.55];

    // Zero: nothing made, nothing lost.
    if (piles !== null) g.box(0, LINE, 0, this.width, 0.03, 1.5, GOLD, 0.16, 0);
    for (const b of this.bodies.values()) {
      if (piles === null) g.candle(b.x, b.y, b.z, Math.min(b.w, 0.62), b.h, Math.min(0.3, b.h * 0.3), b.colour, b.heat, b.colour === GOLD ? 0 : 1);
      else g.box(b.x, b.y + b.h / 2, b.z, b.w, b.h, b.w, b.colour, b.heat, 1);
    }
    if (piles === null && trades.length < 9) {
      // Empty places for the next trades.
      const step = this.span / 9;
      const from = trades.length + (this.input.ghost === null ? 0 : 1);
      const last = [...this.goals.values()].at(-1);
      for (let i = 0; i < Math.min(4, 9 - from); i++) {
        const y = (last ? last.y : 2) + i * 0.24;
        g.candle((last ? last.x : -step * 1.5) + (last ? i + 1 : i) * step, y, 0, 0.5, 1.1, 0.25, i ? GLASS : GOLD, (0.35 + 0.25 * Math.sin(f.time * 2.2 - i)) / (i + 1), 0);
      }
    }
    if (piles !== null)
      for (let p = 0; p < piles; p++) {
        let top = LINE + 0.1;
        for (const to of this.goals.values()) if (Math.abs(to.x - (p + 0.5 - piles / 2) * 2.1) < 0.9) top = Math.max(top, to.y + to.h);
        f.pin(`pile-${p}`, (p + 0.5 - piles / 2) * 2.1, top + 0.28, 0);
      }
  }

  pick(g: Glow, x: number, y: number) {
    if (this.input.piles !== null) return null;
    let best: string | null = null;
    let near = 26;
    for (const [id, b] of this.bodies) {
      const s = g.spot(b.x, b.y + b.h / 2, b.z);
      const d = Math.abs(s.x - x) + Math.abs(s.y - y) * 0.15;
      if (d < near) [near, best] = [d, id];
    }
    return best === "ghost" ? null : best;
  }
}
