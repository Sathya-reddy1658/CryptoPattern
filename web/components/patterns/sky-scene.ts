import { BoxGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector4, WebGLRenderer } from "three";
import type { PackedShape } from "@/lib/ui/pattern-space";
import { GLASS_FRAGMENT, glowMaterial, TONES } from "./glass";

/** Where one pattern should be, in pixels of the page. `w` is the width it may fill. */
export interface Berth {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Target extends Berth {
  z: number;
  seen: number;
  /** How far it turns towards the pointer. */
  turn: number;
  /** It may grow when chosen. */
  big: boolean;
  /** A place in the round wall: it sits there exactly, at these angles, and follows the wall without delay. */
  wall?: { ry: number; rx: number; lean: number } | null;
}
interface Body extends Omit<Target, "wall"> {
  /** 1 when it has settled in the wall. */
  hold: number;
  lean: number;
  build: number;
  goal: number;
  rx: number;
  ry: number;
  delay: number;
  spin: number;
  lift: number;
}

/** Calm for the pages of drawings, wide inside the round wall, where near and far should feel different. */
const [CALM, WIDE_EYE] = [30, 54];
/** Drawings are 160 by 90, like their flat versions. */
const [WIDE, TALL] = [160, 90];
/** The canvas reaches past the screen, so quick scrolling never shows its edge. */
const SPARE = 0.22;

const vertex = (count: number) => /* glsl */ `
  attribute vec3 aAt, aSize, aTint;
  attribute vec3 aWho; // pattern, order 0..1, tilt
  uniform vec4 uPlace[${count}];
  uniform vec4 uPose[${count}];
  uniform float uLean[${count}];
  varying vec3 vUnit, vSpan, vFace, vNormalW, vTint;
  varying float vHeat, vSeen, vShine, vPad;
  varying vec2 vPlace;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main() {
    int who = int(aWho.x + 0.5);
    vec4 place = uPlace[who], pose = uPose[who];
    float grown = clamp((pose.z * 1.18 - aWho.y) / 0.16, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - grown, 3.0);
    vec3 size = aSize * vec3(ease, ease, ease);
    vec3 p = position * size;
    #ifdef GLOW
      vPad = min(3.0, min(size.x, size.y) * 0.5 + 0.8);
      p = vec3(position.xy * (size.xy + 2.0 * vPad), 0.0);
      vPlace = p.xy;
    #endif
    p.xy = rot(aWho.z) * p.xy;
    p += aAt;
    p.y += (1.0 - ease) * 26.0;
    vec3 n = normal;
    p.yz = rot(pose.y) * p.yz; n.yz = rot(pose.y) * n.yz;
    p.xz = rot(pose.x) * p.xz; n.xz = rot(pose.x) * n.xz;
    mat2 lean = rot(uLean[who]);
    p.yz = lean * p.yz; n.yz = lean * n.yz;
    vec4 world = vec4(place.xyz + p * place.w, 1.0);
    vUnit = position; vSpan = size * place.w; vFace = abs(normal); vNormalW = n; vTint = aTint;
    vHeat = grown > 0.0 && grown < 1.0 ? 1.0 - grown : 0.0;
    vSeen = grown > 0.0 ? pose.w : 0.0;
    vShine = (p.x + p.y * 0.6) / 170.0 - pose.x * 1.3;
    #ifdef GLOW
      vSpan = size;
    #endif
    gl_Position = projectionMatrix * viewMatrix * world;
    if (vSeen < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

/** All patterns in one draw call. The page says where each belongs; they fly there. */
export class SkyScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(CALM, 1, 10, 9000);
  private readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly glow: ShaderMaterial | null = null;
  private readonly places: Vector4[];
  private readonly poses: Vector4[];
  private readonly leans: number[];
  readonly bodies: Body[];
  private width = 1;
  private height = 1;
  private born = 0;
  private slow = 0;
  private ratio: number;
  /** The one that stands out: it comes forward and turns all the way round. */
  chosen = -1;
  /** Pointer in pixels of the page, or null when there is none. */
  pointer: { x: number; y: number } | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    shapes: PackedShape[],
    private readonly light: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: !light, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0, 0);
    this.ratio = Math.min(devicePixelRatio, light ? 1.6 : 1.75);
    const at: number[] = [];
    const size: number[] = [];
    const tint: number[] = [];
    const who: number[] = [];
    const box = (n: number, order: number, x: number, y: number, w: number, h: number, d: number, tone: keyof typeof TONES, tilt = 0, lit = 1) => {
      at.push(x, y, 0);
      size.push(w, h, d);
      tint.push(...TONES[tone].toArray().map((v) => v * lit));
      who.push(n, order, tilt);
    };
    shapes.forEach((shape, n) => {
      const count = shape.c.length / 4;
      const slot = WIDE / count;
      const X = (i: number) => (i + 0.5) * slot - WIDE / 2;
      const Y = (v: number) => (v / 999 - 0.5) * (TALL - 8);
      for (let i = 0; i < count; i++) {
        const [o, h, l, c] = shape.c.slice(i * 4, i * 4 + 4).map(Y);
        const tone = c >= o ? "up" : "down";
        const lit = shape.p && (i < shape.p[0] || i > shape.p[1]) ? 0.4 : 1;
        const deep = Math.min(5, Math.max(2.4, slot * 0.34));
        box(n, i / count, X(i), (o + c) / 2, slot * 0.5, Math.max(1.4, Math.abs(c - o)), deep, tone, 0, lit);
        box(n, i / count, X(i), (h + l) / 2, Math.max(0.5, slot * 0.06), h - l, Math.max(0.5, slot * 0.06), tone, 0, lit);
      }
      for (const [x1, y1, x2, y2] of shape.l) {
        const [dx, dy] = [X(x2) - X(x1), Y(y2) - Y(y1)];
        box(n, Math.min(0.97, x2 / count), (X(x1) + X(x2)) / 2, (Y(y1) + Y(y2)) / 2, Math.hypot(dx, dy), 0.7, 8, "room", Math.atan2(dy, dx));
      }
    });
    const geometry = new InstancedBufferGeometry();
    const cube = new BoxGeometry(1, 1, 1);
    geometry.index = cube.index;
    geometry.setAttribute("position", cube.getAttribute("position"));
    geometry.setAttribute("normal", cube.getAttribute("normal"));
    geometry.instanceCount = who.length / 3;
    for (const [name, list] of Object.entries({ aAt: at, aSize: size, aTint: tint, aWho: who })) geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(list), 3));
    this.places = shapes.map(() => new Vector4());
    this.poses = shapes.map(() => new Vector4());
    this.leans = shapes.map(() => 0);
    const material = new ShaderMaterial({ uniforms: { uPlace: { value: this.places }, uPose: { value: this.poses }, uLean: { value: this.leans } }, vertexShader: vertex(shapes.length), fragmentShader: GLASS_FRAGMENT });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    if (!light) {
      const glow = new Mesh(geometry, (this.glow = glowMaterial(material.vertexShader, material.uniforms)));
      glow.frustumCulled = false;
      this.scene.add(glow);
    }
    this.bodies = shapes.map((_, i) => ({ x: 0, y: 0, z: -2600, w: 60, h: 40, seen: 0, turn: 0, big: false, hold: 0, lean: 0, lift: 0, build: 0, goal: 1, rx: 0, ry: 2.4, delay: (i * 7919) % 45 / 45, spin: 0 }));
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = Math.round(height * (1 + SPARE * 2));
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(this.width, this.height);
    this.camera.aspect = this.width / this.height;
    this.eye(this.camera.fov);
  }

  /** One unit stays one pixel at depth zero, however wide the view is. */
  private eye(fov: number) {
    this.camera.fov = fov;
    this.camera.position.z = this.height / 2 / Math.tan((fov * Math.PI) / 360);
    this.camera.updateProjectionMatrix();
  }

  /** From where the page is seen: how far away, and where the middle is, in pixels of the space. */
  view(top: number, limit: number) {
    return { far: this.camera.position.z, x: this.width / 2, y: this.shift(top, limit) + this.height / 2 };
  }
  private shift(top: number, limit: number) {
    return Math.max(0, Math.min(top - (this.height - this.height / (1 + SPARE * 2)) / 2, Math.max(0, limit - this.height)));
  }
  /** `inside` is 1 in the round wall and 0 below it. */
  look(inside: number, delta: number) {
    const want = CALM + (WIDE_EYE - CALM) * inside;
    const now = this.camera.fov;
    if (Math.abs(want - now) > 0.02) this.eye(delta ? now + (want - now) * (1 - Math.exp(-delta * 4)) : want);
  }

  /** Puts everything where it belongs at once, for a page opened half-way down. */
  start(targets: Target[]) {
    this.bodies.forEach((b, i) => {
      const { wall, ...t } = targets[i];
      // In the wall the solid shape takes over from its flat drawing without a gap.
      Object.assign(b, wall ? { ...t, ...wall, hold: 1, build: 1, delay: 0 } : { x: t.x, y: t.y });
    });
  }

  rebuild(i: number) {
    this.bodies[i].build = 0;
  }

  spin(i: number, by: number) {
    this.bodies[i].spin += by;
  }

  /** `top` is where the visible page starts, in pixels of the space. */
  draw(targets: Target[], top: number, limit: number, now: number, delta: number) {
    this.born ||= now;
    const age = (now - this.born) / 1000;
    const shift = this.shift(top, limit);
    const [cx, cy] = [this.width / 2, shift + this.height / 2];
    const screen = this.height / (1 + SPARE * 2);
    this.bodies.forEach((b, i) => {
      const t = targets[i];
      if (age < b.delay * 0.7) return;
      b.hold = t.wall ? b.hold + (1 - b.hold) * Math.min(1, delta * 2.2) : 0;
      if (b.hold > 0.97) b.hold = 1;
      const pull = Math.max(b.hold ** 3, 1 - Math.exp(-delta * (5 + b.delay * 3)));
      const far = Math.hypot(t.x - b.x, t.y - b.y);
      b.x += (t.x - b.x) * pull;
      b.y += (t.y - b.y) * pull;
      b.w += (t.w - b.w) * pull;
      b.h += (t.h - b.h) * pull;
      b.seen += (t.seen - b.seen) * pull;
      b.turn += (t.turn - b.turn) * pull;
      // A long flight swings out towards the viewer.
      b.z += (t.z + (t.wall ? 0 : Math.min(far * 0.5, 320)) - b.z) * pull;
      b.build = Math.min(b.goal, b.build + delta * 1.05);
      const p = this.pointer;
      const sway = Math.sin(now / 1900 + i * 1.7);
      const wantY = (p ? Math.max(-1, Math.min(1, (p.x - b.x) / 420)) * b.turn : 0) + sway * 0.42 + Math.min(1.6, far / 340);
      const wantX = (p ? Math.max(-1, Math.min(1, (p.y - b.y) / 420)) * b.turn * 0.6 : 0) + Math.max(-0.5, Math.min(0.5, ((b.y - top) / screen - 0.45) * 0.55)) + 0.1;
      const quick = Math.max(b.hold ** 3, Math.min(1, delta * 6));
      b.ry += ((t.wall ? t.wall.ry : wantY) - b.ry) * quick;
      b.rx += ((t.wall ? t.wall.rx : wantX) - b.rx) * quick;
      b.lean += ((t.wall?.lean ?? 0) - b.lean) * quick;
      this.leans[i] = b.lean;
      const lead = i === this.chosen && t.big ? 1 : 0;
      b.lift += (lead - b.lift) * pull;
      const scale = Math.min(b.w / WIDE, b.h / TALL) * (1 + b.lift * 0.75);
      const drift = Math.sin(now / 1500 + i * 2.3) * Math.min(5, b.w * 0.02) * (1 - b.hold);
      this.places[i].set(b.x - cx, cy - b.y + drift, b.z + b.lift * 60, scale);
      this.poses[i].set(b.ry + b.spin, b.rx, b.build, b.seen);
    });
    this.canvas.style.transform = `translate3d(0,${shift}px,0)`;
    this.renderer.render(this.scene, this.camera);
    this.pace(delta);
  }

  /** Draws fewer pixels when a phone cannot keep up. */
  private pace(delta: number) {
    this.slow = this.slow * 0.96 + delta * 0.04;
    if (this.slow > 0.03 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.3);
      this.slow = 0.016;
      this.renderer.setPixelRatio(this.ratio);
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.glow?.dispose();
    this.renderer.dispose();
  }
}
