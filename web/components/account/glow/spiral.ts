import { ease, FIRE, GLASS, GOLD, mix, type Frame, type Glow, type Scene } from "./engine";

export interface SpiralInput {
  /** One for each lesson, in order. */
  steps: { done: boolean; pro: boolean }[];
  /** The lesson to do next, or -1 when all are done. */
  next: number;
}

const TURN = (Math.PI * 2) / 19;
const RADIUS = 4;
const RISE = 0.25;

/** The course as a staircase of candles around an empty middle. The camera stands in front of the next step. */
export default class Spiral implements Scene<SpiralInput> {
  private input: SpiralInput = { steps: [], next: 0 };
  private at = -1;
  private readonly lit: number[] = [];

  set(input: SpiralInput) {
    this.input = input;
  }

  frame(g: Glow, f: Frame) {
    const { steps, next } = this.input;
    if (!steps.length) return;
    const goal = next < 0 ? steps.length - 1 : next;
    // The first look climbs the stairs from the ground.
    if (this.at < 0) this.at = f.still ? goal : Math.max(0, goal - 9);
    this.at = ease(this.at, goal, 1.5, f);
    const wide = g.width / g.height > 1.15;
    const turn = -this.at * TURN + 0.14 + Math.sin(f.time * 0.22) * 0.2 + f.aim.x * 0.22;
    const level = this.at * RISE;
    const away = wide ? 13 : 14.2;
    g.look([0, level + 2.5 - f.aim.y * 0.5, away], [0, level + (wide ? 1.5 : 1.5), 0], wide ? 38 : 40, wide ? [0.17, 0.05] : [0, 0.03]);
    g.light = mix(FIRE, GOLD, 0.2);
    g.sun = [0.05, 0.02, 0.9];

    steps.forEach((s, i) => {
      this.lit[i] = ease(this.lit[i] ?? 0, s.done && i <= this.at + 1.5 ? 1 : 0, 7, f);
      const a = i * TURN + turn;
      const x = Math.sin(a) * RADIUS;
      const z = Math.cos(a) * RADIUS;
      const y = i * RISE;
      const mine = i === next;
      const colour = s.pro ? GOLD : mine ? GOLD : this.lit[i] > 0.02 ? FIRE : GLASS;
      const pulse = mine ? 0.85 + 0.35 * Math.sin(f.time * 2.6) : 0;
      const tall = 0.95 + (i % 5) * 0.09 + (mine ? 0.45 : 0);
      g.box(x, y - 0.05, z, 0.95, 0.05, 0.95, colour, 0.12 + pulse * 0.3, this.lit[i] > 0.5 || mine ? 1 : 0);
      g.candle(x, y, z, mine ? 0.58 : 0.46, tall, 0.2, s.pro && !s.done && !mine ? mix(GLASS, GOLD, 0.75) : colour, pulse + this.lit[i] * 0.3 + 0.12, mine ? 0.3 + 0.12 * Math.sin(f.time * 2.6) : this.lit[i]);
      if (mine) f.pin("next", x, y + tall + 0.42, z);
    });
  }
}
