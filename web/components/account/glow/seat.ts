import { seeded } from "@/lib/ui/random";
import { DOWN, ease, FIRE, GOLD, mix, UP, type Frame, type Glow, type Scene } from "./engine";

export interface SeatInput {
  /** How far the person is with the form, 0 to 1. */
  fill: number;
  /** The code was accepted. */
  lit: boolean;
}

/** Candles from the horizon to the front of the room. The last place is empty glass, until somebody signs in. */
const ROAD = (() => {
  const rand = seeded(29);
  let price = 1.2;
  return Array.from({ length: 58 }, (_, i) => {
    const t = i / 57;
    const move = (rand() - 0.42) * 0.95;
    const open = price;
    price = Math.max(0.35, Math.min(5.2, price + move));
    const z = -46 + 43.5 * Math.pow(t, 0.72);
    return { x: Math.sin(t * 7.2 + 0.7) * (7.5 - 5.2 * t) - 0.9 * t, z, low: Math.min(open, price), tall: Math.abs(move) + 0.12, up: move > 0, wick: 0.12 + rand() * 0.5, far: (1 - t) * 46 };
  });
})();

export default class Seat implements Scene<SeatInput> {
  private input: SeatInput = { fill: 0, lit: false };
  private fill = 0;
  private flare = 0;
  private since = -1;
  private kick = 0;

  set(input: SeatInput) {
    if (input.fill > this.input.fill) this.kick = 1;
    this.input = input;
  }

  frame(g: Glow, f: Frame) {
    const wide = g.width >= 640;
    const { lit } = this.input;
    if (lit && this.since < 0) this.since = f.time;
    if (!lit) this.since = -1;
    const wave = lit ? (f.time - this.since) * 46 : -99;
    this.fill = ease(this.fill, lit ? 1 : this.input.fill, 6, f);
    this.flare = ease(this.flare, lit ? 1 : 0, 5, f);
    this.kick = ease(this.kick, 0, 3.2, f);

    const sway = Math.sin(f.time * 0.21);
    const eye = [sway * 0.5 + f.aim.x * 0.55, 1.75 - f.aim.y * 0.25 + Math.sin(f.time * 0.31) * 0.08, 8.9 - this.flare * 1.9];
    // The free seat stands where the page leaves room for it: beside the form, or in the strip above it.
    if (wide) g.look(eye, [0, 1.75, 0], 40, [g.width >= 1024 ? -0.012 : 0.35, 0.09]);
    else g.look([eye[0], 1.8, 9.2 - this.flare * 1.6], [0, 1.5, 0], 36, [0.36, 0.02]);
    g.light = mix(FIRE, GOLD, 0.15 + this.flare * 0.4);
    g.sun = [wide ? -0.32 : -0.5, 0.1, 1 + this.flare * 0.8];

    for (const c of ROAD) {
      const ring = Math.exp(-(((c.far - wave) / 5) ** 2)) * 1.6;
      const calm = Math.pow(0.5 + 0.5 * Math.sin(c.far * 0.24 + f.time * 0.9), 8) * 0.5;
      g.candle(c.x, c.low + ring * 0.35, c.z, 0.5, c.tall, c.wick, mix(FIRE, c.up ? UP : DOWN, 0.86), 0.16 + calm + ring);
    }

    const waiting = 0.35 + 0.2 * Math.sin(f.time * 2.2);
    const colour = GOLD;
    const tall = 2.5;
    const y = 0.45 + this.flare * 0.25 + Math.sin(f.time * 1.1) * 0.03;
    const turn = 0.98;
    g.box(0, y + tall / 2, 0, 0.09, tall + 1.5, 0.09, colour, 0.3 + this.kick + this.flare * 1.2, this.flare > 0.5 ? 1 : 0);
    g.box(0, y + tall / 2, 0, turn, tall, turn, this.fill > 0.02 ? mix(FIRE, GOLD, 0.35 + this.flare * 0.4) : colour, waiting * 1.1 + this.fill * 0.5 + this.kick * 0.9 + this.flare * 1.1, this.fill);
    // The place on the floor that is yours.
    for (const s of [0.9, 1.35]) g.box(0, 0.01, 0, s * 1.6, 0.012, s * 1.6, GOLD, 0.05 + waiting * 0.3 + this.flare, 0);
    f.pin("seat", 0, y + tall + 1.0, 0);
  }
}
