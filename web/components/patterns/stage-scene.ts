import { BoxGeometry, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector3, WebGLRenderer } from "three";
import type { Ohlc } from "@/lib/ui/chart";
import { seeded } from "@/lib/ui/random";
import { ending, forming, unpack, type StageData } from "@/lib/ui/stage-data";
import { GLASS_FRAGMENT, glowMaterial, TONES } from "./glass";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const soft = (t: number) => t * t * (3 - 2 * t);
const FOV = 30;

/** One moment of the page. Between two moments everything is blended by the scroll. */
interface Pose {
  head: number;
  levels: number;
  fork: number;
  burst: number;
  gold: number;
  labels: number;
  tide: number;
  yaw: number;
  pitch: number;
  /** What must fit: left, right, bottom, top in world units. */
  view: [number, number, number, number];
  /** Where on the screen it must fit: left, right, top, bottom, 0 to 1. */
  area: [number, number, number, number];
}
export interface StagePins {
  parts: HTMLElement[];
  target: HTMLElement;
  entry: HTMLElement;
  stop: HTMLElement;
  worked: HTMLElement;
  failed: HTMLElement;
  chance: HTMLElement;
}
export type Fate = "both" | "works" | "fails";

const blockVertex = /* glsl */ `
  attribute vec3 aAt, aSize, aTint, aMix; // heat, seen, tilt
  varying vec3 vUnit, vSpan, vFace, vNormalW, vTint;
  varying float vHeat, vSeen, vShine;
  varying vec2 vPlace;
  varying float vPad;
  uniform float uPixels;
  void main() {
    vec3 p = position * aSize;
    #ifdef GLOW
      vPad = min(0.3, min(aSize.x, aSize.y) * 0.5 + 0.06);
      p = vec3(position.xy * (aSize.xy + 2.0 * vPad), 0.0);
      vPlace = p.xy;
    #endif
    float c = cos(aMix.z), s = sin(aMix.z);
    p.xy = mat2(c, s, -s, c) * p.xy;
    vec4 view = viewMatrix * modelMatrix * vec4(p + aAt, 1.0);
    vUnit = position; vFace = abs(normal); vTint = aTint;
    vSpan = aSize * uPixels / max(1.0, -view.z);
    #ifdef GLOW
      vSpan = aSize;
    #endif
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vHeat = aMix.x; vSeen = aMix.y;
    vShine = (p.x + aAt.x + aAt.y) * 0.045 + cameraPosition.x * 0.02;
    gl_Position = projectionMatrix * view;
    if (aMix.y < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const caseVertex = /* glsl */ `
  attribute vec3 aFrom, aTo, aTint, aTintTo, aRand;
  uniform float uBurst, uCell, uSmall, uPixels, uReach;
  varying vec3 vUnit, vSpan, vFace, vNormalW, vTint;
  varying float vHeat, vSeen, vShine;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main() {
    float t = clamp(uBurst * 1.7 - aRand.x * 0.7, 0.0, 1.0);
    float e = t * t * (3.0 - 2.0 * t);
    // Each case ends as a thin lit bar, like one line of an order book.
    vec3 size = mix(vec3(uSmall), uCell * vec3(0.9, 0.34, 0.1), e);
    vec3 p = position * size, n = normal;
    float turn = (1.0 - e) * (4.0 + aRand.y * 5.0) * step(0.001, t);
    p.xy = rot(turn) * p.xy; n.xy = rot(turn) * n.xy;
    p.yz = rot(turn * 0.7) * p.yz; n.yz = rot(turn * 0.7) * n.yz;
    vec3 out3 = normalize(aRand - 0.5) * sin(e * 3.14159) * uReach;
    vec3 at = mix(aFrom, aTo, e) + out3;
    vec4 view = viewMatrix * modelMatrix * vec4(p + at, 1.0);
    vUnit = position; vFace = abs(normal); vTint = mix(aTint, aTintTo, e);
    vSpan = size * uPixels / max(1.0, -view.z);
    vNormalW = normalize(mat3(modelMatrix) * n);
    vHeat = sin(e * 3.14159) * 0.55; vSeen = step(0.001, uBurst);
    vShine = (at.x + at.y) * 0.045;
    gl_Position = projectionMatrix * view;
    if (uBurst < 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

/** Share of the picture kept below the price for buying and selling. */
const FLOOR = 0.42;
const cubeGeometry = (count: number) => {
  const cube = new BoxGeometry(1, 1, 1);
  const g = new InstancedBufferGeometry();
  g.index = cube.index;
  g.setAttribute("position", cube.getAttribute("position"));
  g.setAttribute("normal", cube.getAttribute("normal"));
  g.instanceCount = count;
  return g;
};

/** One pattern page as a place: the shape builds, the levels land, the road forks, and it all breaks into the real cases. */
export class StageScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.5, 3000);
  private readonly group = new Group();
  private readonly blocks: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly cases: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly glow: ShaderMaterial | null = null;
  private readonly columns: Record<"aAt" | "aSize" | "aTint" | "aMix", InstancedBufferAttribute>;
  private readonly candles: Ohlc[];
  private readonly good: Ohlc[];
  private readonly bad: Ohlc[];
  private readonly sparks: { x: number; y: number; z: number; pace: number; size: number }[];
  private readonly low: number;
  private readonly unit: number;
  private readonly tower: { width: number; height: number; x: number; y: number };
  private poses: Pose[] = [];
  private width = 1;
  private height = 1;
  private text = 0.4;
  private title = 0.4;
  private edges: number[] = [];
  private now = 0;
  private at = -1;
  private used = 0;
  private slow = 0.016;
  private ratio: number;
  private calmTide = 0;
  private pull = { yaw: 0, held: false };
  private lean = { x: 0, y: 0 };
  private shares = { good: 1, bad: 1 };
  private readonly point = new Vector3();
  fate: Fate = "both";
  /** Pointer from -1 to 1. */
  aim = { x: 0, y: 0 };
  /** Buyers above zero, sellers below. Read by the page after each frame. */
  tide = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly data: StageData,
    private readonly pins: StagePins,
    private readonly light: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0, 0);
    this.ratio = Math.min(devicePixelRatio, light ? 1.5 : 1.75);
    this.candles = unpack(data.packed);
    this.good = ending(data, "target");
    this.bad = ending(data, "stop");
    const [low, high] = [Math.min(...this.candles.map((c) => c.low)), Math.max(...this.candles.map((c) => c.high))];
    const n = this.candles.length;
    this.low = low;
    this.unit = Math.max(6.5, n * 0.52) / (high - low);

    const random = seeded(data.cases + n);
    this.sparks = Array.from({ length: light ? 24 : 60 }, () => ({ x: (random() - 0.5) * 9, y: random(), z: -2 - random() * 8, pace: 0.4 + random(), size: 0.025 + random() * 0.03 }));
    const count = (n + this.good.length + this.bad.length) * 2 + n * 2 + data.lines.length + 4 + this.sparks.length;
    const geometry = cubeGeometry(count);
    const column = (name: string) => {
      const a = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
      a.setUsage(DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return a;
    };
    this.columns = { aAt: column("aAt"), aSize: column("aSize"), aTint: column("aTint"), aMix: column("aMix") };
    this.blocks = new Mesh(geometry, new ShaderMaterial({ uniforms: { uPixels: { value: 1 } }, vertexShader: blockVertex, fragmentShader: GLASS_FRAGMENT }));

    // Every case is one cube in a wall. Its rows are exact, so the height of the green is the share that worked.
    const total = data.cases;
    const across = Math.max(1, Math.round(total / Math.max(10, Math.sqrt(total / 1.5))));
    const rows = total / across;
    const tall = Math.max(7, n * 0.5);
    const cell = tall / rows;
    this.tower = { width: across * cell, height: tall, x: (n - 1) / 2, y: ((high - low) * this.unit) / 2 };
    const lists = { aFrom: [] as number[], aTo: [] as number[], aTint: [] as number[], aTintTo: [] as number[], aRand: [] as number[] };
    for (let i = 0; i < total; i++) {
      const k = Math.floor(random() * n);
      const c = this.candles[k];
      lists.aFrom.push(k + (random() - 0.5) * 0.6, this.y(mix(c.open, c.close, random())), (random() - 0.5) * 0.7);
      const row = Math.floor(i / across);
      lists.aTo.push(this.tower.x + ((i % across) + 0.5) * cell - this.tower.width / 2, this.tower.y - tall / 2 + (row + 0.5) * cell, 0);
      lists.aTint.push(...(c.close >= c.open ? TONES.up : TONES.down).toArray());
      lists.aTintTo.push(...(i < data.worked ? TONES.up : i < total - data.failed ? TONES.grey : TONES.down).toArray());
      lists.aRand.push((row / rows) * 0.6 + random() * 0.4, random(), random());
    }
    const wall = cubeGeometry(total);
    for (const [name, list] of Object.entries(lists)) wall.setAttribute(name, new InstancedBufferAttribute(new Float32Array(list), 3));
    this.cases = new Mesh(wall, new ShaderMaterial({ uniforms: { uBurst: { value: 0 }, uCell: { value: cell }, uSmall: { value: 0.16 }, uPixels: { value: 1 }, uReach: { value: Math.max(5, n * 0.3) } }, vertexShader: caseVertex, fragmentShader: GLASS_FRAGMENT }));
    this.blocks.frustumCulled = this.cases.frustumCulled = false;
    this.group.add(this.blocks, this.cases);
    if (!light) {
      const glow = new Mesh(geometry, (this.glow = glowMaterial(blockVertex, this.blocks.material.uniforms)));
      glow.frustumCulled = false;
      this.group.add(glow);
    }
    this.scene.add(this.group);
  }

  private y(price: number) {
    return (price - this.low) * this.unit;
  }

  /**
   * `text` and `title` are where the words and the big name end, 0 to 1. On a wide screen the picture starts there.
   * `edges` are for a narrow screen: where the first words end, then where each chapter's card begins.
   */
  resize(width: number, height: number, text: number, title: number, edges: number[]) {
    [this.width, this.height, this.text, this.title, this.edges] = [width, height, text, title, edges];
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.plan();
  }

  /** The moments of the page, in the order of its chapters: whole shape, road, each part, levels, fork, cases. */
  private plan() {
    const { data, candles } = this;
    const n = candles.length;
    const wide = this.width >= 900;
    const tops = (from: number, to: number) => {
      const part = candles.slice(Math.max(0, from), Math.min(n, to));
      return [this.y(Math.min(...part.map((c) => c.low))), this.y(Math.max(...part.map((c) => c.high)))] as const;
    };
    // On a phone the picture has the room between the menu and the card, which is less for a long chapter.
    const area = (step: number, right = 0.95, gap = 0.07): Pose["area"] => (wide ? [this.text + 0.03, Math.min(right, 0.95), 0.17, 0.84] : [0.05, right, 0.17, Math.max(0.3, (this.edges[step] ?? 0.5) - gap)]);
    const base = { levels: 0, fork: 0, burst: 0, gold: 0, labels: 0, tide: 0 };
    const [l0, h0] = tops(0, n);
    const all: Pose["view"] = [-0.6, n - 0.4, l0, h0];
    // On a phone a long pattern would be a thread, so the camera walks along with it and steps back at the end.
    const reach = wide ? Math.max(15, n * 0.62) : Math.min(n, 17);
    const near = (at: number): Pose["view"] => {
      const right = clamp(at + reach * 0.3, reach - 0.6, n + 0.5);
      const left = right - reach;
      const [a, b] = tops(Math.floor(left), Math.ceil(at) + 1);
      // Room below the price for what was bought and sold in each candle.
      return [left, right, a - (b - a) * FLOOR, b];
    };
    const { stop, target } = data.levels;
    const road = data.start;
    const [lowest, highest] = [Math.min(this.y(stop), this.y(target), l0), Math.max(this.y(stop), this.y(target), h0)];
    const poses: Pose[] = [
      { ...base, head: n, gold: 1, yaw: -0.5, pitch: 0.16, view: all, area: wide ? [Math.min(0.58, this.title + 0.02), 0.96, 0.16, 0.8] : [0.06, 0.94, clamp((this.edges[0] ?? 0.45) + 0.06, 0.4, 0.7), 0.87] },
      { ...base, head: road, tide: 0.6, yaw: -0.62, pitch: 0.2, view: near(road + 2), area: area(1) },
    ];
    data.parts.forEach((p, i) => poses.push({ ...base, head: p.at + 1, labels: 1, tide: 1, yaw: i % 2 ? 0.34 : -0.38, pitch: 0.12, view: near(p.at), area: area(i + 2) }));
    const next = poses.length;
    const from = Math.max(0, n - Math.max(14, n * (wide ? 0.6 : 0.4)));
    poses.push({ ...base, head: n, labels: wide ? 1 : 0, levels: 1, yaw: -0.3, pitch: 0.1, view: [wide ? -0.6 : from, n + 9, lowest, highest], area: area(next, 0.9, 0.03) });
    poses.push({ ...base, head: n, levels: 1, fork: 1, yaw: -0.74, pitch: 0.24, view: [Math.max(from, n - 13), n + 13, lowest, highest], area: area(next + 1, wide ? 0.86 : 0.82) });
    const { width, height, x, y } = this.tower;
    poses.push({ ...base, head: n, burst: 1, gold: 1, yaw: -0.42, pitch: 0.08, view: [x - width / 2 - 1, x + width / 2 + 1, y - height / 2, y + height / 2], area: wide ? [this.text + 175 / this.width, 0.86, 0.12, 0.88] : [0.2, 0.74, 0.13, Math.max(0.3, (this.edges[next + 2] ?? 0.46) - 0.04)] });
    this.poses = poses;
  }

  grab(held: boolean) {
    this.pull.held = held;
  }
  turn(dx: number) {
    this.pull.yaw = clamp(this.pull.yaw + dx * 0.006, -2.6, 2.6);
  }

  private put(x: number, y: number, z: number, w: number, h: number, d: number, tint: Color, heat = 0, seen = 1, tilt = 0) {
    const { aAt, aSize, aTint, aMix } = this.columns;
    const i = this.used++;
    aAt.setXYZ(i, x, y, z);
    aSize.setXYZ(i, Math.max(w, 1e-4), Math.max(h, 1e-4), Math.max(d, 1e-4));
    aTint.setXYZ(i, tint.r, tint.g, tint.b);
    aMix.setXYZ(i, heat, seen, tilt);
  }

  /** Draws a candle that is `t` of the way through its life. Returns where its price is now. */
  private candle(c: Ohlc, x: number, z: number, t: number, seen: number, deep: number): number {
    if (t <= 0 || seen < 0.02) {
      this.used += 2;
      this.columns.aMix.setXYZ(this.used - 1, 0, 0, 0);
      this.columns.aMix.setXYZ(this.used - 2, 0, 0, 0);
      return c.open;
    }
    const f = t >= 1 ? { price: c.close, high: c.high, low: c.low } : forming(c, t);
    const tint = f.price >= c.open ? TONES.up : TONES.down;
    const heat = t < 1 ? 0.25 + 0.45 * Math.abs(Math.sin(this.now * 7)) : 0;
    const [a, b] = [this.y(Math.min(c.open, f.price)), this.y(Math.max(c.open, f.price))];
    const body = Math.max(0.14, b - a);
    this.put(x, (a + b) / 2, z, 0.5, body, deep, tint, heat, seen);
    this.put(x, (this.y(f.high) + this.y(f.low)) / 2, z, 0.06, this.y(f.high) - this.y(f.low), 0.06, tint, heat, seen);
    return f.price;
  }

  /** `p` is the chapter the reader is at, with its fraction. */
  draw(p: number, delta: number) {
    this.now += delta;
    if (this.at < 0) this.at = p;
    this.at += (p - this.at) * (1 - Math.exp(-delta * 6.5));
    const last = this.poses.length - 1;
    const k = clamp(Math.floor(this.at), 0, last);
    const [a, b] = [this.poses[k], this.poses[Math.min(last, k + 1)]];
    const raw = clamp(this.at - k);
    // The middle of a chapter rests, so its words and its picture belong together.
    const t = soft(clamp((raw - 0.12) / 0.76));
    const now = (key: "head" | "levels" | "fork" | "burst" | "gold" | "labels" | "tide" | "yaw" | "pitch") => mix(a[key], b[key], t);
    const four = (key: "view" | "area") => a[key].map((v, i) => mix(v, b[key][i], t));

    const { data, candles } = this;
    const n = candles.length;
    const deep = clamp(n / 60, 0.32, 0.6);
    const head = now("head");
    const burst = now("burst");
    const whole = 1 - clamp(burst * 2.2);
    this.used = 0;
    let tide = 0;
    let tip = { x: 0, y: this.y(candles[0].open) };
    const typical = (Math.max(...candles.map((c) => c.high)) - this.low) / Math.sqrt(n) / 1.6;
    candles.forEach((c, i) => {
      const price = this.candle(c, i, 0, clamp(head - i), whole, deep);
      if (head > i) {
        tip = { x: i, y: this.y(price) };
        tide = tide * 0.45 + ((price - c.open) / typical) * 0.55;
      }
    });
    // Buying and selling inside each candle, on the floor: the taller, the more price moved; the split is where it closed.
    const floor = now("tide") * whole;
    const [ground, roof] = [four("view")[2], four("view")[3]];
    const most = Math.max(...candles.map((c) => c.high - c.low));
    candles.forEach((c, i) => {
      const range = c.high - c.low || 1e-6;
      const tall = ((roof - ground) * FLOOR * 0.62 * (0.25 + (0.75 * range) / most) * soft(clamp(head - i))) / (1 + FLOOR);
      const bought = clamp((c.close - c.low) / range, 0.04, 0.96);
      const seen = floor > 0.02 && head > i ? floor * 0.95 : 0;
      this.put(i, ground + (tall * bought) / 2, 0, 0.5, tall * bought, 0.2, TONES.up, 0, seen);
      this.put(i, ground + tall * (bought + (1 - bought) / 2), 0, 0.5, tall * (1 - bought), 0.2, TONES.down, 0, seen);
    });
    for (const [x1, p1, x2, p2] of data.lines) {
      const shown = clamp((head - x1) / Math.max(1, x2 - x1));
      const [ya, yb] = [this.y(p1), this.y(p2)];
      const [ex, ey] = [mix(x1, x2, shown), mix(ya, yb, shown)];
      this.put((x1 + ex) / 2, (ya + ey) / 2, 0, Math.hypot(ex - x1, ey - ya), 0.09, deep * 2.4, TONES.room, 0, shown > 0 ? whole * 0.9 : 0, Math.atan2(yb - ya, x2 - x1));
    }

    const levels = now("levels") * whole;
    const fork = now("fork");
    const long = 9 + fork * 4;
    (["target", "entry", "stop"] as const).forEach((name, i) => {
      const grown = soft(clamp(levels * 1.8 - i * 0.35));
      this.put(n - 1 + (long * grown) / 2, this.y(data.levels[name]), 0, long * grown, 0.13, 1.3 + fork * 0.5, name === "target" ? TONES.up : name === "entry" ? TONES.gold : TONES.down, 0, grown > 0.01 ? 0.92 : 0);
    });
    const ease = 1 - Math.exp(-delta * 6);
    this.shares.good += ((this.fate === "fails" ? 0.08 : 1) - this.shares.good) * ease;
    this.shares.bad += ((this.fate === "works" ? 0.08 : 1) - this.shares.bad) * ease;
    const runs = [
      [this.good, 1, this.shares.good],
      [this.bad, -1, this.shares.bad],
    ] as const;
    for (const [road, side, share] of runs) road.forEach((c, i) => void this.candle(c, n + i, side * (0.8 + i * 0.55), clamp(fork * (road.length + 1) - i), whole * share, 0.4));

    // The gold line of chance. Under the whole shape it lies as far away as the result was from chance; in the wall it marks the score.
    const gold = now("gold");
    const { tower } = this;
    const points = (data.worked / data.cases - data.chance) * 100;
    const [l, r, lo, hi] = this.poses[0].view;
    const horizon = (lo + hi) / 2 - (points / 22) * (hi - lo);
    const mark = tower.y - tower.height / 2 + data.chance * tower.height;
    const inWall = burst > 0.001;
    const goldWide = inWall ? tower.width * 1.35 + 2 : (r - l) * 5 * gold;
    // Beside the words on a wide screen, never through them.
    const goldAt = this.width >= 900 ? l - 0.4 + goldWide / 2 : (l + r) / 2;
    const goldSeen = inWall ? clamp((burst - 0.55) / 0.35) : gold > 0.02 ? gold : 0;
    this.put(inWall ? tower.x : goldAt, inWall ? mark : horizon, 0, goldWide, inWall ? tower.height * 0.012 : 0.09, inWall ? tower.height * 0.22 : 0.5, TONES.gold, 0.25, goldSeen);

    // Buyers stream up, sellers press down, around the candle that is forming.
    this.calmTide += (clamp(tide, -1, 1) - this.calmTide) * ease;
    const flow = now("tide") * whole;
    this.tide = this.calmTide * flow;
    const force = Math.abs(this.tide);
    const tint = this.tide > 0 ? TONES.up : TONES.down;
    for (const s of this.sparks) {
      s.y = (s.y + delta * s.pace * this.tide * 1.3 + 1) % 1;
      const fade = Math.sin(s.y * Math.PI) * clamp(force * 1.6);
      this.put(tip.x + s.x, tip.y + (s.y - 0.5) * 11, s.z, s.size, s.size * (1.5 + force * 9), s.size, tint, 0.2, flow > 0.05 ? fade * 0.35 : 0);
    }
    for (const c of Object.values(this.columns)) c.needsUpdate = true;
    this.cases.material.uniforms.uBurst.value = burst;

    this.look(four("view"), four("area"), now("yaw"), now("pitch"), delta);
    this.renderer.render(this.scene, this.camera);

    const labels = now("labels") * whole;
    // The newest name comes first. An older one that would lie under it stays away.
    const taken: number[][] = [];
    let i = this.pins.parts.length;
    for (const part of [...data.parts].reverse()) {
      const c = candles[part.at];
      const seen = clamp((head - part.at - 0.3) * 2) * labels;
      for (const { below } of [...part.labels].reverse()) {
        const el = this.pins.parts[--i];
        const box = this.pin(el, part.at, this.y(below ? c.low : c.high), below ? 1 : -1, seen);
        if (!box) continue;
        if (taken.some((t) => box[0] < t[2] && t[0] < box[2] && box[1] < t[3] && t[1] < box[3])) el.style.opacity = "0";
        else if (seen > 0.3) taken.push(box);
      }
    }
    const far = n - 1 + long;
    // Prices that lie close together would write over each other, so their names keep apart.
    const names = (["target", "entry", "stop"] as const).map((name, i) => ({ el: this.pins[name], box: this.pin(this.pins[name], far, this.y(data.levels[name]), 0, clamp(levels * 2 - 0.6 - i * 0.2)) })).filter((x) => x.box !== null);
    names.sort((a, b) => a.box![1] - b.box![1]);
    const middle = names.findIndex((x) => x.el === this.pins.entry);
    names.forEach(({ el, box }, i) => {
      const gap = i === middle || middle < 0 ? 0 : box![1] - names[middle].box![1];
      const tall = box![3] - box![1];
      el.style.translate = Math.abs(gap) < tall && gap ? `0 ${(Math.sign(gap) * (tall - Math.abs(gap))).toFixed(1)}px` : "";
    });
    const settled = clamp((burst - 0.8) * 6);
    const [side, foot] = [tower.x + tower.width / 2, tower.y - tower.height / 2];
    this.pin(this.pins.worked, side, foot + (data.worked / data.cases) * tower.height * 0.5, 0, settled, 1);
    this.pin(this.pins.failed, side, foot + (1 - data.failed / data.cases / 2) * tower.height, 0, settled, 1);
    if (inWall) this.pin(this.pins.chance, tower.x - tower.width / 2 - tower.width * 0.12, mark, -1, settled, -1);
    else {
      // The word stands at the end of the line with the most air.
      const air = (c: Ohlc) => Math.abs(this.y((c.high + c.low) / 2) - horizon);
      const left = air(candles[0]) > air(candles[n - 1]);
      this.pin(this.pins.chance, left ? l + 1 : r, horizon, this.y(candles[left ? 0 : n - 1].low) > horizon ? 1 : -1, gold);
    }
    this.pace(delta);
  }

  /** Stands the camera so that `view` fills `area`, whatever the shape of the screen. */
  private look(view: number[], area: number[], yaw: number, pitch: number, delta: number) {
    if (!this.pull.held) this.pull.yaw *= Math.exp(-delta * 0.9);
    const ease = 1 - Math.exp(-delta * 4);
    this.lean.x += (this.aim.x - this.lean.x) * ease;
    this.lean.y += (this.aim.y - this.lean.y) * ease;
    const turned = yaw + this.pull.yaw + this.lean.x * 0.22 + Math.sin(this.now * 0.4) * 0.09;
    const tipped = pitch + this.lean.y * 0.1;
    const [x, y] = [(view[0] + view[1]) / 2, (view[2] + view[3]) / 2];
    const half = Math.tan((FOV * Math.PI) / 360);
    // Where the four corners land on the screen for a camera this far away, 0 to 1. The free turning by hand is left out, so it never zooms.
    const [w, h] = [(view[1] - view[0]) / 2, (view[3] - view[2]) / 2];
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const seen = (distance: number) => {
      const box = [9, -9, 9, -9];
      for (const px of [-w, w])
        for (const py of [-h, h]) {
          const deep = Math.max(1, distance - px * sy * cp - py * sp) * half * 2;
          const [sx, up] = [(px * cy) / deep / this.camera.aspect, (py * cp - px * sy * sp) / deep];
          box[0] = Math.min(box[0], sx);
          box[1] = Math.max(box[1], sx);
          box[2] = Math.min(box[2], -up);
          box[3] = Math.max(box[3], -up);
        }
      return box;
    };
    let distance = (w + h) * 5;
    let box = seen(distance);
    for (let i = 0; i < 6; i++) {
      distance = Math.max(w * 1.2 + 2, distance * Math.max((box[1] - box[0]) / (area[1] - area[0]), (box[3] - box[2]) / (area[3] - area[2])));
      box = seen(distance);
    }
    this.group.position.set(-x, -y, 0);
    this.camera.position.set(Math.sin(turned) * Math.cos(tipped) * distance, Math.sin(tipped) * distance, Math.cos(turned) * Math.cos(tipped) * distance);
    this.camera.lookAt(0, 0, 0);
    const [dx, dy] = [((area[0] + area[1] - box[0] - box[1]) / 2 - 0.5) * this.width, ((area[2] + area[3] - box[2] - box[3]) / 2 - 0.5) * this.height];
    this.camera.setViewOffset(this.width, this.height, -dx, -dy, this.width, this.height);
    this.group.updateMatrixWorld();
    this.camera.updateMatrixWorld();
    const pixels = (this.height * this.ratio) / 2 / half;
    this.blocks.material.uniforms.uPixels.value = this.cases.material.uniforms.uPixels.value = pixels;
  }

  private pin(el: HTMLElement, x: number, y: number, lift: number, seen: number, side = 0) {
    el.style.opacity = seen.toFixed(2);
    if (seen < 0.01) return null;
    this.point.set(x, y, 0).applyMatrix4(this.group.matrixWorld).project(this.camera);
    // A thing that has left the picture takes its name with it.
    const across = this.point.x * 0.5 + 0.5;
    if (across < (this.width >= 900 ? this.text : 0) || across > 1 || Math.abs(this.point.y) > 1) {
      el.style.opacity = "0";
      return null;
    }
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    const left = clamp((this.point.x * 0.5 + 0.5) * this.width - w / 2 + side * (w / 2 + 10), 6, this.width - w - 6);
    const top = clamp((0.5 - this.point.y * 0.5) * this.height - h / 2 + lift * (h / 2 + 12), 72, this.height - h - 6);
    el.style.transform = `translate3d(${left.toFixed(1)}px,${top.toFixed(1)}px,0)`;
    return [left, top, left + w, top + h];
  }

  private pace(delta: number) {
    this.slow = this.slow * 0.96 + delta * 0.04;
    if (this.slow > 0.03 && this.ratio > 0.9) {
      this.ratio = Math.max(0.9, this.ratio - 0.25);
      this.slow = 0.016;
      this.renderer.setPixelRatio(this.ratio);
    }
  }

  dispose() {
    this.glow?.dispose();
    for (const m of [this.blocks, this.cases]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.renderer.dispose();
  }
}
