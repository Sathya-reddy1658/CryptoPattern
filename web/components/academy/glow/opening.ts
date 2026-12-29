import type { Ohlc } from "@/lib/ui/chart";
import { seeded } from "@/lib/ui/random";
import type { Scene, SceneOf } from "@/lib/ui/scene-types";
import type { Sky } from "@/lib/ui/sky";
import { Boxes, INK, clamp, mix, mix3, project, rgb, smooth, type Camera, type Glow, type Vec3 } from "./gl";
import type { Frame } from "./run";

type Ink = keyof typeof INK;
export interface Pin {
  text: string;
  strong?: string;
  tone: Ink;
}
interface PinSpot extends Pin {
  pos: () => Vec3;
  /** When it appears, in the same count as the boxes. */
  at: number;
}
export interface Place {
  side: number;
  lift: number;
  /** Share of the height, and on a wide screen of the width, that the picture may use. */
  room: number;
  width?: number;
  /** Turned by hand, in radians. */
  turn?: { x: number; y: number };
  /** The camera keeps its place instead of travelling along the chart. */
  steady?: boolean;
}
const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const rupee = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** The scene that opens a lesson, built from the numbers of that lesson. `t` from 0 to 1 plays it, forwards and back. */
export class Opening {
  readonly boxes = new Boxes(256);
  readonly pins: PinSpot[] = [];
  private length = 1;
  private wide = 12;
  private tall = 7;
  private follow = false;
  private yaw: [number, number] = [-0.75, -0.24];
  private live: ((t: number) => void) | null = null;
  private readonly room: Vec3;
  private readonly tones: { top: Vec3; mid: Vec3; low: Vec3 };
  private eased = -1;

  constructor(scene: Scene, sky: Sky, small: boolean, private readonly upright = false) {
    this.room = rgb(sky.room);
    this.tones = { top: rgb(sky.top), mid: rgb(sky.mid), low: rgb(sky.low) };
    if (scene.kind === "build") this.oneCandle(scene);
    else if (scene.kind === "chart" || scene.kind === "hide") this.candles(scene.chart.candles, scene.chart);
    else if (scene.kind === "pair") this.candles(scene.charts[0].chart.candles, scene.charts[0].chart);
    else if (scene.kind === "bars") this.bars(scene.rows);
    else if (scene.kind === "size") this.bars([{ label: scene.words.trade, value: scene.risk / (0.05 + scene.costs), show: rupee(scene.risk / (0.05 + scene.costs)), tone: "room" }, { label: scene.words.loss, value: scene.risk, show: rupee(scene.risk), tone: "down" }]);
    else if (scene.kind === "dots") this.field(small ? 420 : 900, scene.worked, scene.failed);
    else if (scene.kind === "days") this.days(scene);
    else if (scene.kind === "toss") this.coins();
    this.floor();
  }

  private floor() {
    const ink = mix3(this.room, [0, 0, 0], 0.82);
    const y = -this.tall / 2 - 0.9;
    for (let i = -9; i <= 9; i++) this.boxes.add([i * 2.4, y, -6], [0.035, 0.035, 44], ink, -0.72);
    for (let i = 0; i < 12; i++) this.boxes.add([0, y, 8 - i * 2.6], [46, 0.035, 0.035], ink, -0.72);
  }

  /** One real candle: price leaves the open, falls, climbs back and closes. */
  private oneCandle(s: SceneOf<"build">) {
    const { open, high, low, close } = s.start;
    this.tall = 7.2;
    this.wide = 11;
    this.yaw = [-0.5, -0.2];
    const y = (p: number) => ((p - low) / (high - low) - 0.5) * this.tall;
    const stops: [number, number][] = [[0, open], [0.1, high], [0.56, low], [0.94, close], [1, close]];
    const rand = seeded(9);
    const at = (t: number) => {
      const k = Math.max(1, stops.findIndex((x) => x[0] >= t));
      return mix(stops[k - 1][1], stops[k][1], smooth(clamp((t - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0]))));
    };
    const N = 72;
    this.length = N;
    for (let i = 0; i < N; i++) {
      const p = clamp(at(i / N) + (rand() - 0.5) * (high - low) * 0.05 * (i > 3 && i < N - 3 ? 1 : 0), low, high);
      this.boxes.add([-5.4 + (i / N) * 3.7, y(p), 0], [0.05, 0.2, 0.34], at((i + 1) / N) >= at(i / N) ? INK.up : INK.down, 0.35, i);
    }
    const body = this.boxes.count;
    let now = open;
    this.live = (t) => {
      now = at(t);
      let [top, bottom] = [open, open];
      for (let i = 0; i <= 40; i++) {
        const p = at((t * i) / 40);
        [top, bottom] = [Math.max(top, p), Math.min(bottom, p)];
      }
      const ink = now >= open ? INK.up : INK.down;
      this.boxes.set(body, [0.6, (y(open) + y(now)) / 2, 0], [2.6, Math.max(0.24, Math.abs(y(now) - y(open))), 2.6], ink, 0.35);
      this.boxes.set(body + 1, [0.6, (y(top) + y(bottom)) / 2, 0], [0.22, Math.max(0.1, y(top) - y(bottom)), 0.22], ink, 0.5);
    };
    this.live(0);
    const x = 3.1;
    this.pins.push(
      { text: s.words.open, strong: money(open), tone: "plain", at: 0, pos: () => [x, y(open) - 0.5, 1.3] },
      { text: s.words.high, strong: money(high), tone: "plain", at: N * 0.1, pos: () => [0.6, y(high) + 0.75, 0] },
      { text: s.words.low, strong: money(low), tone: "down", at: N * 0.56, pos: () => [x - 0.5, y(low) - 0.1, 0] },
      { text: s.words.close, strong: money(close), tone: "up", at: N * 0.95, pos: () => [x, y(close) + 0.5, 1.3] },
    );
  }

  private candles(list: Ohlc[], extra: { levels?: { price: number; label: string; tone: Ink; from?: number }[]; zones?: { low: number; high: number; from: number; to?: number; tone: Ink }[]; marks?: { at: number; text: string; below?: boolean }[]; lines?: { from: [number, number]; to: [number, number]; tone?: Ink }[] }) {
    const step = 0.66;
    const prices = [...list.flatMap((c) => [c.high, c.low]), ...(extra.lines ?? []).flatMap((l) => [l.from[1], l.to[1]]), ...(extra.levels ?? []).map((l) => l.price)];
    const [low, high] = [Math.min(...prices), Math.max(...prices)];
    this.wide = list.length * step;
    this.tall = Math.max(6, this.wide * (this.upright ? 0.85 : 0.5));
    this.follow = true;
    this.length = list.length + 2;
    const y = (p: number) => ((p - low) / (high - low || 1) - 0.5) * this.tall;
    const x = (i: number) => (i - (list.length - 1) / 2) * step;
    list.forEach((c, i) => {
      const ink = c.close >= c.open ? INK.up : INK.down;
      this.boxes.add([x(i), (y(c.open) + y(c.close)) / 2, 0], [0.46, Math.max(0.09, Math.abs(y(c.close) - y(c.open))), 0.6], ink, 0.18, i);
      this.boxes.add([x(i), (y(c.high) + y(c.low)) / 2, 0], [0.07, Math.max(0.05, y(c.high) - y(c.low)), 0.07], ink, 0.2, i);
    });
    // Trend lines are strings of small lights.
    for (const l of extra.lines ?? []) {
      const [a, b] = [l.from, l.to];
      const beads = Math.max(2, Math.round((b[0] - a[0]) * 2.2));
      const ink = l.tone === "room" ? this.room : INK[l.tone ?? "gold"];
      for (let i = 0; i <= beads; i++) this.boxes.add([x(mix(a[0], b[0], i / beads)), y(mix(a[1], b[1], i / beads)), 0.45], [0.2, 0.09, 0.09], ink, 0.8, mix(a[0], b[0], i / beads));
    }
    const band = (from: number, to: number, mid: number, thick: number, ink: Vec3) => this.boxes.add([(x(from) + x(to)) / 2, mid, 0], [Math.max(step, x(to) - x(from)), thick, 1.5], ink, 0.15, from);
    for (const z of extra.zones ?? []) band(z.from, z.to ?? list.length, y(z.low), 0.05, INK[z.tone] === INK.room ? this.room : INK[z.tone]);
    for (const z of extra.zones ?? []) band(z.from, z.to ?? list.length, y(z.high), 0.05, INK[z.tone]);
    for (const l of extra.levels ?? []) if (l.label.trim()) band(l.from ?? 0, list.length, y(l.price), 0.06, INK[l.tone]);
    for (const l of (extra.levels ?? []).slice(0, 4)) if (l.label.trim()) this.pins.push({ text: l.label, tone: l.tone, at: (l.from ?? 0) + 2, pos: () => [x(list.length - 1), y(l.price), 0.8] });
    for (const m of (extra.marks ?? []).slice(0, 4)) {
      const c = list[Math.min(m.at, list.length - 1)];
      this.pins.push({ text: m.text, tone: "plain", at: m.at, pos: () => [x(m.at), m.below ? y(c.low) - 0.55 : y(c.high) + 0.55, 0.4] });
    }
  }

  /** Sizes as towers. */
  private bars(rows: { label: string; value: number; show: string; tone: Ink }[]) {
    const top = Math.max(...rows.map((r) => Math.abs(r.value))) || 1;
    const many = rows.length > 12;
    const gap = many ? 0.36 : rows.length > 4 ? 2.5 : 3.3;
    this.wide = Math.max(10, rows.length * gap + 1);
    this.tall = 6.4;
    this.length = rows.length * 3;
    rows.forEach((r, i) => {
      const h = Math.max(0.16, (Math.abs(r.value) / top) * this.tall);
      const x = (i - (rows.length - 1) / 2) * gap;
      const ink = r.tone === "room" ? this.room : INK[r.tone];
      // Every tower is a stack, so the build can be watched.
      const parts = many ? 1 : Math.max(1, Math.round(h / 0.8));
      const foot = many ? 0.27 : 1.9;
      for (let k = 0; k < parts; k++) this.boxes.add([x, -this.tall / 2 + (h / parts) * (k + 0.5), 0], [foot, (h / parts) * 0.94, many ? 1.1 : foot], ink, 0.12, i * 3 + (k / parts) * 2.4);
      if (r.label || r.show) this.pins.push({ text: r.label, strong: r.show, tone: r.tone, at: i * 3 + 1, pos: () => [x, -this.tall / 2 + h + 0.95, 0] });
    });
  }

  /** A share of all cases, as a wall of cubes. */
  private field(count: number, worked: number, failed: number) {
    const cols = Math.round(Math.sqrt(count * 2.1));
    this.wide = cols * 0.4;
    this.tall = (count / cols) * 0.4;
    this.length = cols;
    for (let i = 0; i < count; i++) {
      const [c, r] = [i % cols, Math.floor(i / cols)];
      const share = (c + 0.5) / cols;
      const ink = share < worked ? INK.up : share < 1 - failed ? INK.dim : INK.down;
      this.boxes.add([(c - (cols - 1) / 2) * 0.4, (r - (count / cols - 1) / 2) * 0.4, Math.sin(c * 0.5 + r * 0.7) * 0.25], [0.31, 0.31, 0.31], ink, 0.12, c + (r % 5) * 0.2);
    }
  }

  /** Every day of the test as one cube. The days that end the trade light up red. */
  private days(s: SceneOf<"days">) {
    const stop = s.stops.find((x) => x.leverage === 20) ?? s.stops[Math.floor(s.stops.length / 2)];
    const cols = 86;
    const rows = Math.ceil(s.total / cols);
    this.wide = cols * 0.2;
    this.tall = rows * 0.2;
    this.length = stop.days;
    const rand = seeded(5);
    const order = Array.from({ length: s.total }, (_, k) => [rand(), k]).sort((a, b) => a[0] - b[0]);
    order.forEach(([, k], n) => {
      const bad = n < stop.days;
      const at: Vec3 = [((k % cols) - (cols - 1) / 2) * 0.2, ((rows - 1) / 2 - Math.floor(k / cols)) * 0.2, 0];
      this.boxes.add(at, [0.13, 0.13, 0.13], INK.dim, -0.4);
      if (bad) this.boxes.add([at[0], at[1], 0.22], [0.19, 0.19, 0.5], INK.down, 0.5, n);
    });
    this.pins.push({ text: s.words.result.replace("{move}", `${(stop.move * 100).toFixed(1).replace(/\.0$/, "")}%`).replace("{days}", stop.days.toLocaleString("en-IN")).replace("{total}", s.total.toLocaleString("en-IN")), strong: `${stop.leverage}x`, tone: "down", at: 0, pos: () => [0, this.tall / 2 + 1.2, 0] });
  }

  private coins() {
    const rand = seeded(4);
    this.wide = 13;
    this.tall = 6;
    this.length = 100;
    for (let i = 0; i < 100; i++) this.boxes.add([((i % 20) - 9.5) * 0.66, (2 - Math.floor(i / 20)) * 1.15, 0], [0.5, 0.5, 0.5], rand() < 0.5 ? INK.up : INK.down, 0.15, i);
  }

  private words: { size: string; taken: Box4[] } = { size: "", taken: [] };
  private readonly shift: number[] = [];

  paint(glow: Glow, f: Frame, goal: number, spots: HTMLElement[], place: Place) {
    if (this.eased < 0 || f.still) this.eased = goal;
    this.eased += (goal - this.eased) * Math.min(1, f.delta * 7);
    const t = this.eased;
    this.live?.(t);
    const head = mix(this.follow ? 4 : 0.4, this.length + 1.5, t);
    const half = Math.tan((34 * Math.PI) / 360);
    const aspect = f.width / f.height;
    // How far back the camera must stand for the whole picture to fit in the free part of the screen.
    const fit = Math.max((this.tall * 1.35) / 2 / half / place.room, (this.wide * 1.12) / 2 / half / aspect / (aspect > 1 ? (place.width ?? 0.52) : 0.94));
    const end = smooth(clamp((t - 0.55) / 0.45));
    const close = place.steady ? 1 : this.follow ? mix(this.upright ? 0.5 : 0.72, 1, end) : mix(0.86, 1, smooth(t));
    const x = this.follow && !place.steady ? mix((clamp(head / this.length) - 0.5) * this.wide * 0.8, 0, end) : 0;
    const yaw = mix(this.yaw[0], this.yaw[1], smooth(t)) + (place.turn?.x ?? 0) + f.aim.x * 0.12 + (f.still ? 0 : Math.sin(f.time * 0.3) * 0.03);
    const pitch = mix(0.05, 0.14, t) + f.aim.y * 0.05 + (place.turn?.y ?? 0);
    const far = fit * close;
    const camera: Camera = { eye: [x + Math.sin(yaw) * Math.cos(pitch) * far, Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far], at: [x, 0, 0], fov: 34, shift: [place.side, place.lift] };
    glow.draw(this.boxes, { camera, time: f.time, head, fog: [far + 4, far + 30], aura: f.light ? 0 : 0.9, drop: 3, sky: { ...this.tones, stars: 0.8, horizon: -0.5 } });
    this.label(glow, f, head, spots);
  }

  /** Labels follow the picture, and give way: first to the words of the page, then to each other. */
  private label(glow: Glow, f: Frame, head: number, spots: HTMLElement[]) {
    if (!spots.length) return;
    const size = `${f.width} ${f.height}`;
    if (this.words.size !== size) this.words = { size, taken: wordBoxes(spots[0].parentElement?.parentElement) };
    const taken = [...this.words.taken];
    this.pins.forEach((p, i) => {
      const el = spots[i];
      if (!el) return;
      const at = project(glow.both, p.pos());
      const [w, h] = [el.offsetWidth / 2, el.offsetHeight / 2];
      const x = clamp(at.x * f.width, w + 8, f.width - w - 8);
      const y = clamp(at.y * f.height, 84 + h, f.height - h - 8);
      const seen = at.front ? clamp((head - p.at) / 1.5) : 0;
      const free = (dy: number) => y + dy - h > 72 && y + dy + h < f.height && !taken.some((r) => x - w < r[2] + 4 && x + w > r[0] - 4 && y + dy - h < r[3] + 4 && y + dy + h > r[1] - 4);
      const goal = seen ? [0, h * 1.1, -h * 1.1, h * 2.2, -h * 2.2, h * 3.4].find(free) : 0;
      if (seen && goal !== undefined) taken.push([x - w, y + goal - h, x + w, y + goal + h]);
      const old = this.shift[i] ?? goal ?? 0;
      const dy = (this.shift[i] = f.still ? (goal ?? 0) : old + ((goal ?? old) - old) * Math.min(1, f.delta * 9));
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y + dy).toFixed(1)}px) translate(-50%, -50%)`;
      el.style.opacity = goal === undefined ? "0" : seen.toFixed(2);
    });
  }
}

type Box4 = [left: number, top: number, right: number, bottom: number];

/** Where the page has words or controls on top of the picture. */
function wordBoxes(stage: Element | null | undefined): Box4[] {
  if (!stage) return [];
  const o = stage.getBoundingClientRect();
  const boxes: Box4[] = [];
  for (const el of stage.querySelectorAll(":is(.film-words, .stage-words) :is(h1, p, button, label), .film-tag")) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    if (r.width) boxes.push([r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]);
  }
  return boxes;
}
