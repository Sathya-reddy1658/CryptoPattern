import { ACESFilmicToneMapping, Color, Group, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { BACKDROP, DOWN, GlowBoxes, GOLD, UP } from "@/components/stage/glow-candles";
import type { Ohlc } from "@/lib/ui/chart";

export interface Pin {
  at: number;
  price: number;
  el: HTMLElement;
}
const GAP = 0.62;
const LINES = 3;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const DIM = new Color("#6d5a35");

/** One pattern as glass candles you can spin. Plain three.js, drawn only while something moves. */
export class PatternScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(32, 1, 0.1, 200);
  private readonly group = new Group();
  private boxes: GlowBoxes | null = null;
  private data: { candles: Ohlc[]; focus: [number, number]; levels: number[]; from: number } | null = null;
  private scale = (p: number) => p;
  private tall = 7;
  private frame = 0;
  private clock = 0;
  private spin = { x: 0.16, y: -0.42, vx: 0, vy: 0 };
  private built = 0;
  private goal = 0;
  private pins: Pin[] = [];
  private readonly point = new Vector3();
  running = true;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly still: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(BACKDROP, 0);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.scene.add(this.group);
  }

  resize(width: number, height: number) {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.fit();
    this.draw(0);
  }

  /** Moves the camera back until the whole pattern fits, on any shape of screen. */
  private fit() {
    const wide = (this.data?.candles.length ?? 40) * GAP;
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    // The drawing grows as tall as the screen's shape allows, so a long pattern never looks like a thin thread.
    this.tall = Math.max(6, (wide * 0.8) / this.camera.aspect);
    this.camera.position.set(0, 0, Math.max((this.tall * 1.2) / 2 / half, (wide * 0.94) / 2 / half / this.camera.aspect) + 1);
    this.camera.updateProjectionMatrix();
  }

  show(candles: Ohlc[], focus: [number, number], levels: number[], from: number, pins: Pin[]) {
    const prices = [...candles.flatMap((c) => [c.high, c.low]), ...levels];
    const [low, high] = [Math.min(...prices), Math.max(...prices)];
    this.scale = (p) => ((p - low) / (high - low) - 0.5) * this.tall;
    this.data = { candles, focus, levels, from };
    this.pins = pins;
    if (this.boxes) {
      this.group.remove(this.boxes.mesh);
      this.boxes.dispose();
    }
    this.boxes = new GlowBoxes(candles.length * 2 + LINES, [400, 500]);
    this.group.add(this.boxes.mesh);
    this.fit();
    this.wake();
  }

  /** 0 to 1: how much of the pattern is standing. */
  build(share: number, now = false) {
    this.goal = share;
    if (now || this.still) this.built = share;
    this.wake();
  }

  push(dx: number, dy: number) {
    this.spin.y += dx * 0.008;
    this.spin.x = Math.max(-0.7, Math.min(0.9, this.spin.x + dy * 0.006));
    this.spin.vx = this.still ? 0 : dx * 0.008;
    this.wake();
  }

  wake() {
    if (this.running && !this.frame) this.frame = requestAnimationFrame(this.loop);
  }

  private last = 0;
  private loop = (now: number) => {
    const delta = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.built += (this.goal - this.built) * Math.min(1, delta * 5);
    this.spin.vx *= 0.93;
    this.spin.y += this.spin.vx;
    this.draw(delta);
    // Embers keep rising unless animation is off, or the viewer has scrolled away.
    this.frame = this.running && !this.still ? requestAnimationFrame(this.loop) : 0;
  };

  private draw(delta: number) {
    const { boxes, data } = this;
    if (!boxes || !data) return;
    this.clock += delta;
    const { candles, focus, levels, from } = data;
    const head = this.built * (candles.length + 2);
    const x = (i: number) => (i - (candles.length - 1) / 2) * GAP;
    candles.forEach((c, i) => {
      const grown = clamp(head - i);
      const ease = 1 - (1 - grown) ** 3;
      const mine = i >= focus[0] && i <= focus[1];
      const tone = c.close >= c.open ? UP : DOWN;
      const [top, bottom] = [this.scale(Math.max(c.open, c.close)), this.scale(Math.min(c.open, c.close))];
      const body = Math.max(0.09, top - bottom) * ease;
      const wick = (this.scale(c.high) - this.scale(c.low)) * ease;
      const drop = (1 - ease) * 2.4;
      const heat = (mine ? 0.55 : 0) + (grown > 0 && grown < 1 ? 1.4 : 0);
      boxes.set(i * 2, x(i), (top + bottom) / 2 + drop, 0, 0.44 * ease, body, (mine ? 0.7 : 0.44) * ease, tone, heat);
      boxes.set(i * 2 + 1, x(i), (this.scale(c.high) + this.scale(c.low)) / 2 + drop, 0, 0.07 * ease, wick, 0.07 * ease, tone, heat);
    });
    levels.slice(0, LINES).forEach((p, n) => {
      const seen = clamp((head - from) / 4);
      const width = (candles.length - from) * GAP * seen;
      boxes.set(candles.length * 2 + n, x(from) + width / 2, this.scale(p), 0, width, 0.05, 1.1, n === 0 ? UP : n === 1 ? GOLD : n === 2 ? DOWN : DIM, 0.3);
    });
    boxes.commit();
    boxes.material.uniforms.uTime.value = this.clock;
    this.group.rotation.set(this.spin.x, this.spin.y + (this.still ? 0 : Math.sin(this.clock * 0.35) * 0.07), 0);
    this.group.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
    const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight];
    for (const pin of this.pins) {
      this.point.set(x(pin.at), this.scale(pin.price), 0.4).applyMatrix4(this.group.matrixWorld).project(this.camera);
      const half = pin.el.offsetWidth / 2;
      const left = Math.min(w - half - 4, Math.max(half + 4, (this.point.x * 0.5 + 0.5) * w));
      pin.el.style.transform = `translate(${left}px, ${(0.5 - this.point.y * 0.5) * h}px) translate(-50%, -50%)`;
      pin.el.style.opacity = String(clamp(head - pin.at));
    }
  }

  dispose() {
    this.running = false;
    cancelAnimationFrame(this.frame);
    this.boxes?.dispose();
    this.renderer.dispose();
  }
}
