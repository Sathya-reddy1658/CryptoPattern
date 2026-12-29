import type { Solid } from "@/lib/ui/solid";
import { Boxes, INK, clamp, mix, rgb, type Glow, type Vec3 } from "./gl";
import type { Frame } from "./run";

const STEP = 0.62;
const TALL = 6.4;
/** Puts one pattern into a set of boxes, standing at `turn` on a circle of the given radius. */
function build(boxes: Boxes, s: Solid, { turn = 0, radius = 0, wide = 0, after = 0 } = {}) {
  const count = s.c.length / 4;
  const step = wide ? wide / count : STEP;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const put = (x: number, y: number, z: number, size: Vec3, ink: Vec3, heat: number, at: number) => boxes.add([cos * x + sin * (z + radius), y, cos * (z + radius) - sin * x], size, ink, heat, at, turn);
  const y = (p: number) => (p / 999 - 0.5) * TALL;
  const x = (i: number) => (i - (count - 1) / 2) * step;
  for (let i = 0; i < count; i++) {
    const [o, h, l, c] = s.c.slice(i * 4, i * 4 + 4);
    const ink = c >= o ? INK.up : INK.down;
    put(x(i), (y(o) + y(c)) / 2, 0, [step * 0.7, Math.max(0.12, Math.abs(y(c) - y(o))), step * 0.95], ink, 0.16, after + i);
    put(x(i), (y(h) + y(l)) / 2, 0, [step * 0.11, Math.max(0.05, y(h) - y(l)), step * 0.11], ink, 0.2, after + i);
  }
  for (let i = 0; i < s.l.length; i += 4) {
    const [a, from, b, to] = s.l.slice(i, i + 4);
    const beads = Math.max(2, Math.round((b - a) * 2));
    for (let k = 0; k <= beads; k++) put(x(mix(a, b, k / beads)), y(mix(from, to, k / beads)), step * 0.75, [step * 0.32, 0.09, 0.09], INK.gold, 0.8, after + mix(a, b, k / beads));
  }
  return count;
}

/** Patterns standing in a slow circle. One is always in front. */
export class Ring {
  readonly boxes = new Boxes(900);
  /** Which one is in front, as a running number. */
  goal = 0;
  now = -0.9;
  constructor(private readonly solids: Solid[]) {
    solids.forEach((s, i) => build(this.boxes, s, { turn: (i / solids.length) * Math.PI * 2, radius: 15, wide: 9.2 }));
    // The floor is a ring of lights.
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      this.boxes.add([Math.sin(a) * 15, -4.4, Math.cos(a) * 15], [1, 0.05, 0.05], rgb("#7b5cff"), 0.5, -1, a);
      if (i % 3 === 0) this.boxes.add([Math.sin(a) * 21, -4.4, Math.cos(a) * 21], [2.4, 0.04, 0.04], rgb("#7b5cff"), 0, -1, a);
    }
  }
  paint(glow: Glow, f: Frame, place: { side: number; lift: number; far: number }) {
    this.now = f.still ? this.goal : this.now + (this.goal - this.now) * Math.min(1, f.delta * 3.2);
    const n = this.solids.length;
    glow.draw(this.boxes, {
      camera: { eye: [f.aim.x * 1.6, 3.2 - f.aim.y * 1.2, 15 + place.far], at: [0, -0.4, 10], fov: 36, shift: [place.side, place.lift] },
      time: f.time,
      spin: [0, -(this.now / n) * Math.PI * 2 + Math.sin(f.time * 0.4) * 0.03],
      fog: [place.far + 5, place.far + 40],
      near: 3,
      aura: f.light ? 0 : 0.9,
      sky: { top: rgb("#05050c"), mid: rgb("#0f0b2a"), low: rgb("#3a24a0"), stars: 0.35, horizon: -0.45 },
    });
  }
}

/** One small pattern on its own, for the cards of the gallery. */
export class Small {
  readonly boxes = new Boxes(90);
  readonly length: number;
  constructor(s: Solid) {
    this.length = build(this.boxes, s, { wide: 11 });
    this.boxes.add([0, -TALL / 2 - 0.55, 0], [12.4, 0.06, 3.4], rgb("#7b5cff"), 0.2);
  }
  paint(glow: Glow, { yaw, pitch, built, time }: { yaw: number; pitch: number; built: number; time: number }) {
    const far = 17.5;
    glow.draw(this.boxes, {
      camera: { eye: [Math.sin(yaw) * Math.cos(pitch) * far, Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far], at: [0, -0.1, 0], fov: 30 },
      time,
      head: clamp(built) * (this.length + 1.2),
      drop: 2,
      aura: 0.7,
    });
  }
}
