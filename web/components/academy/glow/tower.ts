import { seeded } from "@/lib/ui/random";
import { skies } from "@/lib/ui/sky";
import { Boxes, INK, clamp, mix, mix3, project, rgb, smooth, type Glow, type Vec3 } from "./gl";
import type { Frame } from "./run";

const RISE = 1.6;
const TURN = 0.52;
const RADIUS = 5.6;
const light = skies.map((s) => rgb(s.room));
const tones = skies.map((s) => ({ top: rgb(s.top), mid: rgb(s.mid), low: rgb(s.low) }));
const spot = (i: number, r = RADIUS): Vec3 => [Math.sin(i * TURN) * r, i * RISE, Math.cos(i * TURN) * r];

export interface Climb {
  /** Which lesson the camera stands at, with parts in between. */
  step: number;
  /** Which sky, 0 to 7, with parts in between. */
  sky: number;
  /** Where the tower stands on the screen, -1 to 1. */
  side: number;
  lift: number;
  /** 1 looks up the whole stair from the street, 0 stands level with a lesson. */
  up: number;
  /** The lesson under the cursor. */
  hot: number;
}

/** The spiral stair: 40 lessons as candles, with the scenery of each level around it. */
export class Tower {
  private readonly boxes: Boxes;
  private readonly ease = { step: -4, side: 0, lift: 0, up: 1 };
  private first = true;

  /** `levels` holds how many lessons each level has. */
  constructor(
    private readonly levels: number[],
    small: boolean,
  ) {
    this.boxes = new Boxes(900);
    const rand = seeded(12);
    let n = 0;
    levels.forEach((count, l) => {
      for (let k = 0; k < count; k++, n++) {
        const [x, y, z] = spot(n);
        const tall = 1.7 + rand() * 1.3;
        this.boxes.set(n * 3, [x, y + tall / 2 + 0.25, z], [1.05, tall, 1.05], light[l], 0, -1, n * TURN);
        this.boxes.set(n * 3 + 1, [x, y + tall / 2 + 0.25, z], [0.14, tall + 1.3, 0.14], light[l], 0.2, -1, n * TURN);
        this.boxes.set(n * 3 + 2, [x, y - 0.1, z], [2.3, 0.14, 2.3], mix3(light[l], INK.dim, 0.55), 0, -1, n * TURN);
      }
    });
    const around = (l: number, count: number, make: (a: number, y: number, i: number) => void) => {
      const from = levels.slice(0, l).reduce((a, b) => a + b, 0) * RISE;
      const high = levels[l] * RISE;
      const many = small ? Math.round(count * 0.6) : count;
      for (let i = 0; i < many; i++) make((i / many) * Math.PI * 2 + rand() * 0.3, from + rand() * high, i);
    };
    const ring = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, Math.cos(a) * r];
    const add = (...args: Parameters<Boxes["add"]>) => this.boxes.add(...args);
    const dark = (l: number, k = 0.6) => mix3(light[l], [0.01, 0.01, 0.02], k);
    // 1. A sleeping city.
    around(0, 90, (a, _, i) => {
      const tall = 3 + rand() * 9;
      add(ring(a, 13 + rand() * 20, -9 + tall / 2), [1.6 + rand() * 2, tall, 1.6 + rand() * 2], dark(0, 0.45), i % 7 === 0 ? 0.35 : 0, -1, rand() * 3);
    });
    // 2. A forest of candles.
    around(1, 64, (a, y) => {
      const up = rand() > 0.48;
      const at = ring(a, 13 + rand() * 13, y + rand() * 3 - 1);
      const tall = 0.8 + rand() * 2.8;
      const ink = mix3(up ? INK.up : INK.down, light[1], 0.35);
      add(at, [0.7, tall, 0.7], ink, 0.05, -1, a);
      add(at, [0.09, tall + 1.6, 0.09], ink, 0.1, -1, a);
    });
    // 3. Levels: long glass shelves, one above the other.
    around(2, 26, (a, y) => add(ring(a, 17 + rand() * 6, y), [9 + rand() * 6, 0.14, 1.6], light[2], rand() * 0.5, -1, a));
    // 4. A wall around your money.
    around(3, 70, (a, _, i) => add(ring((i / (small ? 42 : 70)) * Math.PI * 2, 17, 18 * RISE + Math.sin(i * 0.9) * 1.2), [1.15, 7.5, 0.3], dark(3, 0.25), i % 9 === 0 ? 0.7 : 0.05, -1, (i / (small ? 42 : 70)) * Math.PI * 2));
    // 5. Shapes in the air: flags, heads and triangles made of candles.
    around(4, 11, (a, y, i) => {
      const r = 14 + rand() * 7;
      const shape = [(k: number) => (k < 5 ? k * 0.7 : 3.5 - (k - 5) * 0.18), (k: number) => 2.6 * Math.exp(-((k - 5) ** 2) / 3) + 1.4 * (Math.exp(-((k - 1.5) ** 2) / 1.4) + Math.exp(-((k - 8.5) ** 2) / 1.4)), (k: number) => 1.6 + Math.sin(k * 1.9) * (1.7 - k * 0.15)][i % 3];
      for (let k = 0; k < 11; k++) {
        const b = a + (k - 5) * (0.55 / r);
        add(ring(b, r, y + shape(k)), [0.36, 0.45 + Math.abs(shape(k + 1) - shape(k)), 0.36], shape(k + 1) >= shape(k) ? INK.up : INK.down, 0.1, -1, b);
      }
    });
    // 6. Pages of a plan, turning around the stair.
    around(5, 44, (a, y) => add(ring(a, 12.5 + rand() * 9, y), [1.9, 2.6, 0.07], light[5], rand() * 0.45, -1, a + rand() - 0.5));
    // 7. The order book above the clouds.
    around(6, 54, (a, y, i) => add(ring(a, 15 + rand() * 5, y), [1.5 + rand() * 6, 0.42, 0.42], i % 2 ? light[6] : mix3(light[6], [1, 1, 1], 0.3), rand() * 0.4, -1, a));
    // 8. Rays around the last steps.
    around(7, 40, (a, y) => add(ring(a, 15 + rand() * 9, y + 2), [0.16, 5 + rand() * 12, 0.16], light[7], 0.5 + rand() * 0.6, -1, a));
  }

  mark(done: boolean[], open: number) {
    done.forEach((d, i) => {
      const base = this.colorOf(i);
      this.boxes.tint(i * 3, d ? INK.gold : base);
      this.boxes.tint(i * 3 + 1, d ? INK.gold : base);
      this.lit[i] = d ? 0.5 : i === open ? 0.8 : 0;
    });
  }
  private lit: number[] = [];
  private colorOf(i: number) {
    let l = 0;
    for (let sum = this.levels[0]; i >= sum && l < 7; sum += this.levels[++l]);
    return light[l];
  }

  paint(glow: Glow, f: Frame, c: Climb) {
    const e = this.ease;
    const k = this.first || f.still ? 1 : Math.min(1, f.delta * 5);
    this.first = false;
    e.step += (c.step - e.step) * k;
    e.side += (c.side - e.side) * k * 0.7;
    e.lift += (c.lift - e.lift) * k * 0.7;
    e.up += (c.up - e.up) * k * 0.7;
    const total = this.levels.reduce((a, b) => a + b, 0);
    for (let i = 0; i < total; i++) {
      const near = Math.max(0, 1 - Math.abs(i - e.step) / 2.6);
      const wave = f.still ? 0 : 0.08 * Math.sin(f.time * 1.6 + i * 0.8);
      const heat = Math.round((near * 0.5 + (this.lit[i] ?? 0) + (i === c.hot ? 1.5 : 0) + wave) * 24) / 24;
      this.boxes.heat(i * 3, heat);
      this.boxes.heat(i * 3 + 1, heat + 0.15);
    }
    const a = e.step * TURN + f.aim.x * 0.12 + (f.still ? 0 : Math.sin(f.time * 0.17) * 0.05);
    const y = e.step * RISE;
    const tall = f.height > f.width;
    const far = tall ? 21 : 17.5;
    const from = clamp(Math.floor(c.sky), 0, 7);
    const to = Math.min(7, from + 1);
    const t = smooth(c.sky - from);
    const s = { top: mix3(tones[from].top, tones[to].top, t), mid: mix3(tones[from].mid, tones[to].mid, t), low: mix3(tones[from].low, tones[to].low, t) };
    const sun = clamp((c.sky - 3.6) / 3.4);
    glow.draw(this.boxes, {
      camera: { eye: [Math.sin(a) * far, y + mix(3.6, -1.5, e.up) - f.aim.y * 1.2, Math.cos(a) * far], at: [0, y + mix(1.2, 8.5, e.up), 0], fov: tall ? 44 : 38, shift: [e.side, e.lift] },
      time: f.time,
      fog: [far + 1, far + mix(27, 40, e.up)],
      near: far - RADIUS - 2.6,
      aura: f.light ? 0 : 0.8,
      gain: 1.05,
      sky: { ...s, stars: clamp(1 - c.sky / 4.5), horizon: mix(mix(-0.55, -0.3, c.sky / 7), -0.95, e.up), look: [a * 3, y * 0.2], sun: [e.side * 0.75, mix(-1.05, 0.12, smooth(sun)), mix(0.12, 0.2, sun), sun] },
    });
  }

  /** The lesson whose candle is nearest to a point on the screen, or -1. */
  touch(glow: Glow, x: number, y: number, width: number, height: number): number {
    let best = -1;
    let gap = 46;
    const total = this.levels.reduce((a, b) => a + b, 0);
    for (let i = 0; i < total; i++) {
      const p = project(glow.both, [spot(i)[0], i * RISE + 1, spot(i)[2]]);
      // Only the near side of the stair can be touched.
      if (!p.front || p.w > 17.5) continue;
      const d = Math.hypot(p.x * width - x, p.y * height - y);
      if (d < gap) [gap, best] = [d, i];
    }
    return best;
  }
}
