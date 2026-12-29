import { ease, FIRE, GLASS, GOLD, type Frame, type Glow, type Scene } from "./engine";

export interface PathInput {
  /** One for each lesson, in order: done or not. */
  done: boolean[];
  /** The lesson to carry on with, or -1 when all are done. */
  next: number;
  /** Which page: sign-in keeps its right side free for the form, the account its left side for the words. */
  side: "left" | "right";
  /** How bright the marked lesson burns, 0 to 1. */
  heat?: number;
  /** Light runs from the marked lesson to the end. */
  run?: boolean;
}

const WIDE = 12;
const tall = (i: number, n: number) => 0.7 + (i / Math.max(1, n - 1)) * 4.1 + Math.sin(i * 1.9) * 0.1;

/** The course as thin lines, one for each lesson. Lit: done. Gold: carry on here. */
export default class Path implements Scene<PathInput> {
  private input: PathInput = { done: [], next: 0, side: "right" };
  private readonly lit: number[] = [];
  private heat = 0;
  private since = -1;

  set(input: PathInput) {
    this.input = input;
  }

  private place(i: number) {
    return (i / Math.max(1, this.input.done.length - 1) - 0.5) * WIDE;
  }

  frame(g: Glow, f: Frame) {
    const { done, next, side, run, heat = 0 } = this.input;
    const n = done.length;
    if (!n) return;
    const wide = g.width >= 900;
    if (run && this.since < 0) this.since = f.time;
    if (!run) this.since = -1;
    this.heat = ease(this.heat, heat, 6, f);

    const fov = 32;
    const share = wide ? (side === "left" ? 0.47 : 0.46) : 0.76;
    const away = Math.max(9, WIDE / 2 / (Math.tan((fov * Math.PI) / 360) * (g.width / g.height) * share));
    const swing = Math.sin(f.time * 0.18) * 0.05 + f.aim.x * 0.08 - 0.1;
    g.look([Math.sin(swing) * away, 2.6 - f.aim.y * 0.3, Math.cos(swing) * away], [0, 2.3, 0], fov, wide ? [side === "left" ? -0.19 : 0.2, side === "left" ? 0.2 : 0] : [0, side === "left" ? 0.09 : 0]);
    g.light = FIRE;
    g.sun = [0, 0.02, 0.3];

    g.box(0, 0.01, 0, WIDE + 0.4, 0.02, 0.02, GOLD, 0.1, 1);
    for (let i = 0; i < n; i++) {
      const mine = i === next;
      const reached = run && (f.still || (f.time - this.since) * 46 > i - next);
      // The first look lights the way up to today.
      this.lit[i] = ease(this.lit[i] ?? (f.still ? 1 : 0), done[i] || reached ? (f.still || f.time * 45 > i ? 1 : 0) : 0, 8, f);
      const h = tall(i, n);
      const on = this.lit[i];
      if (mine) {
        g.box(this.place(i), h / 2, 0, 0.17, h, 0.17, GOLD, 0.5 + this.heat * 0.9, 1);
        // A fine line up to the name of the place.
        g.box(this.place(i), h + 0.45, 0, 0.018, 0.9, 0.018, GOLD, 0.6, 1);
        f.pin("here", this.place(i), h + 1, 0);
      } else g.box(this.place(i), h / 2, 0, 0.12, h, 0.12, on > 0.5 ? FIRE : GLASS, on > 0.5 ? 0.12 : 0.24, on > 0.5 ? 1 : 0);
    }
    f.pin("first", this.place(0), -0.75, 0);
    f.pin("last", this.place(n - 1), -0.75, 0);
  }

  pick(g: Glow, x: number, y: number) {
    const n = this.input.done.length;
    const from = g.spot(this.place(0), 0, 0);
    const to = g.spot(this.place(n - 1), 0, 0);
    const i = Math.round(((x - from.x) / (to.x - from.x)) * (n - 1));
    return i < 0 || i >= n || y > from.y + 30 || y < g.spot(0, 5.4, 0).y ? null : String(i);
  }
}
