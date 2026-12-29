import { DOWN, ease, FIRE, GLASS, GOLD, mix, UP, type Frame, type Glow, type Rgb, type Scene } from "./engine";
import { LATEST } from "./latest";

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
  /** Null: one after another, as a chart. A number: that many groups side by side. */
  piles: number | null;
  /** The group to put light on, or -1. */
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

const LINE = 2.9;
const MIDDLE = 2.9;
const GAP = 2.1;
const colourOf = (r: number | null): Rgb => (r === null ? GOLD : r > 0 ? UP : r < 0 ? DOWN : GLASS);

/** Every trade is one candle. In a row they are the person's own chart; asked a question, they line up in groups, one thin line each. */
export default class Trades implements Scene<TradesInput> {
  private input: TradesInput = { trades: [], piles: null, hot: -1, ghost: null };
  private readonly bodies = new Map<string, Body>();
  private goals = new Map<string, Place>();
  private span = 12;
  private width = 12;
  private shape = 0;
  /** Height of "nothing won, nothing lost" in the chart. */
  private start = MIDDLE;
  private under = false;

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
      const room = Math.max(1.2, Math.min(aspect, 2.6)) * 4.4;
      const tall = 4 / Math.max(0.08, top - low);
      const yOf = (v: number) => MIDDLE + (v - (top + low) / 2) * tall;
      const step = Math.min(0.8, room / Math.max(1, all.length));
      this.span = room;
      this.start = yOf(0);
      // The name of the line keeps out of the way of the first bar.
      this.under = all.length > 0 && (all[0].result ?? 0) > 0;
      steps.forEach(({ t, from, to }, i) => {
        goals.set(t.id, {
          x: (i + 0.5 - all.length / 2) * step,
          y: yOf(Math.min(from, to)),
          z: 0,
          w: Math.min(0.3, step * 0.6),
          h: t.result === null ? 0.4 : Math.max(0.04, Math.abs(to - from) * tall),
          colour: colourOf(t.result),
          heat: t.id === "ghost" ? 0.8 : 0.14,
        });
      });
    } else {
      // One thin line for each trade, side by side: the best on the left, the worst on the right.
      const most = Math.max(0.01, ...trades.map((t) => Math.abs(t.result ?? 0)));
      const scale = 2.2 / most;
      this.span = piles * GAP;
      for (let p = 0; p < piles; p++) {
        const list = trades.filter((t) => t.result !== null && t.groups.includes(p)).slice(-LATEST).sort((a, b) => b.result! - a.result!);
        const step = Math.min(0.24, 1.6 / Math.max(1, list.length));
        list.forEach((t, i) => {
          const h = Math.max(0.02, Math.abs(t.result!) * scale);
          goals.set(goals.has(t.id) ? `${t.id}+${p}` : t.id, {
            x: (p + 0.5 - piles / 2) * GAP + (i + 0.5 - list.length / 2) * step,
            y: t.result! < 0 ? LINE - h : LINE,
            z: 0,
            w: step * 0.6,
            h,
            colour: colourOf(t.result),
            heat: hot === p ? 0.28 : hot < 0 ? 0.16 : 0.05,
          });
        });
      }
    }
    // A trade with two mistakes stands in two piles, and is one candle again in the chart.
    for (const id of this.bodies.keys()) if (!goals.has(id)) this.bodies.delete(id);
    this.goals = goals;
  }

  frame(g: Glow, f: Frame) {
    const aspect = g.width / g.height;
    if (this.shape !== aspect) this.plan((this.shape = aspect));
    const { piles } = this.input;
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
    const swing = (piles === null ? -0.12 : 0.08) + Math.sin(f.time * 0.2) * 0.04 + f.aim.x * 0.08;
    g.look([Math.sin(swing) * away, 3.3 - f.aim.y * 0.3, Math.cos(swing) * away], [0, 2.9, 0], fov);
    g.light = mix(FIRE, GOLD, 0.1);
    g.sun = [0, 0.05, 0.28];

    // The gold line: nothing won, nothing lost.
    g.box(0, piles === null ? this.start : LINE, 0, this.width + (piles === null ? 0.6 : 0), 0.022, 0.022, GOLD, 0.35, 1);
    for (const b of this.bodies.values()) {
      if (piles === null) g.candle(b.x, b.y, b.z, b.w, b.h, Math.min(0.22, b.h * 0.25), b.colour, b.heat, b.colour === GOLD ? 0 : 1);
      else g.box(b.x, b.y + b.h / 2, b.z, b.w, b.h, Math.min(b.w, 0.14), b.colour, b.heat, 1);
    }
    if (piles === null) {
      const g1 = this.goals.get("ghost");
      f.pin("ghost", g1?.x ?? 0, (g1 ? Math.max(g1.y + g1.h, this.start) : this.start + 1.3) + 0.45, 0);
    }
    f.pin("start", -this.width / 2, this.start + (this.under ? -0.42 : 0.12), 0, piles === null);
    if (piles === null && !this.goals.size) g.candle(0, this.start, 0, 0.3, 1.3, 0.25, GLASS, 0.35 + 0.15 * Math.sin(f.time * 2), 0);
    if (piles !== null)
      for (let p = 0; p < piles; p++) {
        let top = LINE;
        const x = (p + 0.5 - piles / 2) * GAP;
        for (const to of this.goals.values()) if (Math.abs(to.x - x) < GAP / 2) top = Math.max(top, to.y + to.h);
        f.pin(`pile-${p}`, x, top + 0.2, 0);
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
