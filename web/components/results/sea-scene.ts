import {
  BoxGeometry,
  DataTexture,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene as World,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Scene } from "@/components/scenes/use-scene";

/** One finished signal. `v` is the result after fees, null when it was never entered. */
export interface Block {
  id: string;
  v: number | null;
}
/** Where the end of a block is on the picture, in CSS pixels. */
export type Place = (spot: number, block: number, x: number, y: number, below: boolean, seen: number) => void;

const GAP = 1.5;
/** Height of the biggest result. The others are drawn to the same scale, up or down. */
const TALL = 3.3;
const FRONT = 1.1;
const BACK = -26;
export const SPOTS = 16;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * A bar chart with depth. The polished plane is zero: what a trade made stands on it, what a trade lost
 * hangs under it, both on one scale, with a fine line for every percent. The camera glides along and goes under.
 */
export class SeaScene implements Scene {
  private readonly renderer: WebGLRenderer;
  private readonly world = new World();
  private readonly camera = new PerspectiveCamera(38, 1, 0.1, 120);
  private bars: InstancedMesh | null = null;
  private barPaint: ShaderMaterial | null = null;
  private lit = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat);
  private readonly surface: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly face: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly behind: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly scale: Mesh<PlaneGeometry, ShaderMaterial>;
  private blocks: Block[] = [];
  private heights: number[] = [];
  private grown = 0;
  private aim = { along: 0, height: 0, x: 0, y: 0 };
  private shown = { x: 0, z: 0, y: 1, px: 0, py: 0 };
  private fresh = true;
  private size = { w: 1, h: 1 };
  private wide = true;
  private place: Place | null = null;

  constructor(canvas: HTMLCanvasElement, light: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, light ? 1.4 : 1.75));
    this.renderer.setClearColor("#03060d");

    // Nearly black, with a cold light where the plane ends.
    this.behind = new Mesh(
      new PlaneGeometry(150, 80),
      new ShaderMaterial({
        depthWrite: false,
        vertexShader: `varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec3 at;
          void main() {
            float off = abs(at.y);
            float side = exp(-pow((at.x - cameraPosition.x - 5.0) * 0.05, 2.0));
            vec3 c = vec3(0.010, 0.014, 0.024) + vec3(0.05, 0.13, 0.25) * exp(-off * (at.y > 0.0 ? 0.42 : 0.6)) * side;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    );
    this.behind.position.z = BACK;
    this.behind.renderOrder = -2;

    const lit = { value: this.lit };
    const count = { value: 0 };
    this.surface = new Mesh(
      new PlaneGeometry(110, FRONT - BACK),
      new ShaderMaterial({
        side: DoubleSide,
        transparent: true,
        uniforms: { lit, count },
        vertexShader: `varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float count;
          uniform sampler2D lit;
          varying vec3 at;
          float rule(float v) { float w = max(fwidth(v), 0.0001); return (1.0 - smoothstep(0.4, 1.4, abs(fract(v - 0.5) - 0.5) / w)) * (1.0 - smoothstep(0.15, 0.5, w)); }
          void main() {
            vec2 p = at.xz;
            vec3 eye = normalize(cameraPosition - at);
            float over = step(0.0, cameraPosition.y);
            float fres = pow(1.0 - abs(eye.y), 4.0);
            float fade = smoothstep(${BACK.toFixed(1)}, ${(BACK + 18).toFixed(1)}, p.y);
            vec3 c = mix(vec3(0.008, 0.012, 0.020), vec3(0.030, 0.062, 0.115), fres);
            c += vec3(0.30, 0.44, 0.62) * (rule(p.x / ${GAP.toFixed(2)} + 0.5) + rule(p.y / ${GAP.toFixed(2)})) * 0.16 * fade;
            // In front of the bars the plane is clear glass, or it would dim the losses under it.
            // Each bar throws its light along the polished plane.
            float col = p.x / ${GAP.toFixed(2)};
            float i = floor(col + 0.5);
            if (count > 0.0 && i >= 0.0 && i < count) {
              vec4 l = texture2D(lit, vec2((i + 0.5) / count, 0.5));
              float off = (col - i) * ${GAP.toFixed(2)};
              float near = exp(-off * off * 16.0 / (1.0 + abs(p.y) * 0.5)) * exp(-abs(p.y) * 0.42);
              c += (vec3(0.10, 0.96, 0.55) * l.r + vec3(1.0, 0.29, 0.41) * l.g) * near * 0.5;
            }
            gl_FragColor = vec4(c, over > 0.5 ? mix(0.3, 0.92, fade) * (1.0 - 0.85 * smoothstep(-0.1, 0.35, p.y)) : 0.4 * smoothstep(-15.0, 0.0, p.y));
          }`,
      }),
    );
    this.surface.geometry.rotateX(-Math.PI / 2);
    this.surface.position.z = (FRONT + BACK) / 2;
    this.surface.renderOrder = 2;

    // The front edge of the plane: the zero line.
    this.face = new Mesh(new PlaneGeometry(110, 0.022), new ShaderMaterial({ vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `void main() { gl_FragColor = vec4(0.80, 0.90, 1.0, 1.0); }` }));
    this.face.position.z = FRONT;
    this.face.renderOrder = 3;

    // One fine line for every percent, up and down.
    this.scale = new Mesh(
      new PlaneGeometry(110, 2 * TALL + 1.6),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { percent: { value: 1 } },
        vertexShader: `varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float percent;
          varying vec3 at;
          void main() {
            float v = at.y / percent;
            float w = max(fwidth(v), 0.0001);
            float line = 1.0 - smoothstep(0.35, 1.35, abs(fract(v - 0.5) - 0.5) / w);
            gl_FragColor = vec4(0.62, 0.76, 0.95, line * 0.2 * step(0.5, abs(v)) * (1.0 - smoothstep(0.2, 0.5, w)));
          }`,
      }),
    );
    this.scale.position.z = -0.5;
    this.scale.renderOrder = 1;
    this.world.add(this.behind, this.surface, this.face, this.scale);
  }

  /** Puts in the trades, oldest first. They grow out of the line. */
  setBlocks(blocks: Block[]) {
    if (this.bars) {
      this.world.remove(this.bars);
      this.bars.geometry.dispose();
      this.barPaint?.dispose();
      this.bars.dispose();
      this.bars = null;
    }
    this.blocks = blocks;
    this.grown = 0;
    this.fresh = true;
    const n = blocks.length;
    const max = Math.max(0.0001, ...blocks.map((b) => Math.abs(b.v ?? 0)));
    this.heights = blocks.map((b) => (b.v === null ? 0 : (b.v / max) * TALL));
    this.scale.material.uniforms.percent.value = (0.01 / max) * TALL;
    const light = new Uint8Array(Math.max(1, n) * 4);
    this.heights.forEach((h, i) => light.set([h > 0 ? 255 : 0, h < 0 ? 255 : 0, 0, 255], i * 4));
    this.lit.dispose();
    this.lit = new DataTexture(light, Math.max(1, n), 1, RGBAFormat);
    this.lit.needsUpdate = true;
    this.surface.material.uniforms.lit.value = this.lit;
    this.surface.material.uniforms.count.value = n;
    if (!n) return;

    const box = new BoxGeometry(0.5, 1, 0.22).translate(0, 0.5, 0);
    box.setAttribute("tall", new InstancedBufferAttribute(new Float32Array(this.heights), 1));
    box.setAttribute("order", new InstancedBufferAttribute(new Float32Array(blocks.map((_, i) => i)), 1));
    this.barPaint = new ShaderMaterial({
      uniforms: { grown: { value: 0 }, lead: { value: 0 }, chosen: { value: -1 } },
      vertexShader: /* glsl */ `
        attribute float tall, order;
        uniform float grown, lead;
        varying vec2 spot;
        varying vec3 face;
        varying float kind, along, id, tip;
        varying vec3 at;
        void main() {
          // The bars near the camera come first.
          float t = clamp(grown * 1.6 - min(abs(order - lead), 12.0) * 0.07, 0.0, 1.0);
          float e = 1.0 - pow(1.0 - t, 4.0);
          vec3 p = position;
          kind = sign(tall);
          id = order;
          spot = uv;
          face = normal;
          along = position.y;
          if (kind == 0.0) p = vec3(p.x, (p.y - 0.5) * 0.05, p.z) * max(e, 0.001);
          else p.y *= tall * max(e, 0.001);
          tip = (1.0 - position.y) * abs(tall);
          at = (instanceMatrix * vec4(p, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float chosen;
        varying vec2 spot;
        varying vec3 face, at;
        varying float kind, along, id, tip;
        void main() {
          vec3 base = kind > 0.0 ? vec3(0.07, 0.94, 0.53) : kind < 0.0 ? vec3(1.35, 0.30, 0.45) : vec3(0.62, 0.63, 0.66);
          bool front = abs(face.z) > 0.5;
          float rim = min(spot.x, 1.0 - spot.x);
          float edge = front ? 1.0 - smoothstep(0.0, max(0.03, fwidth(spot.x) * 1.5), rim) : 0.0;
          // Dark glass at the zero line, full light at the end that counts. Red looks darker than green, so it gets more light.
          float body = kind == 0.0 ? 0.6 : (kind < 0.0 ? 0.2 : 0.10) + 0.45 * along * along;
          float cap = kind == 0.0 ? 0.0 : 1.0 - smoothstep(0.02, 0.045, tip);
          vec3 c = base * (front ? body : body * 0.45) + base * edge * (0.25 + 0.5 * along) + base * cap * 0.8;
          if (abs(id - chosen) < 0.5) c = mix(c, vec3(1.0), 0.18) * 1.3;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.bars = new InstancedMesh(box, this.barPaint, n);
    this.bars.frustumCulled = false;
    const m = new Matrix4();
    for (let i = 0; i < n; i++) this.bars.setMatrixAt(i, m.makeTranslation(i * GAP, 0, 0));
    this.world.add(this.bars);
  }

  /** `along` 0 to 1 glides from the first trade to the last. `height` is where the eye is: over zero is over the plane. */
  go(along: number, height: number) {
    this.aim.along = along;
    this.aim.height = height;
  }
  look(x: number, y: number) {
    this.aim.x = x;
    this.aim.y = y;
  }
  /** Who writes the names over the blocks. */
  onPlace(place: Place) {
    this.place = place;
  }
  choose(id: string | null) {
    if (this.barPaint) this.barPaint.uniforms.chosen.value = this.blocks.findIndex((b) => b.id === id);
  }

  /** The block under a point of the picture. */
  pick(x: number): string | null {
    let best: { id: string; far: number } | null = null;
    const v = new Vector3();
    this.blocks.forEach((b, i) => {
      v.set(i * GAP, 0, 0.11).project(this.camera);
      const px = ((v.x + 1) / 2) * this.size.w;
      const far = Math.abs(px - x);
      if (far < (best?.far ?? 1e9)) best = { id: b.id, far };
    });
    const half = new Vector3(0, 0, 0.11).project(this.camera).x - new Vector3(GAP / 2, 0, 0.11).project(this.camera).x;
    return best && (best as { far: number }).far < (Math.abs(half) * this.size.w) / 2 ? (best as { id: string }).id : null;
  }

  resize(width: number, height: number) {
    this.size = { w: width, h: height };
    this.wide = width / height > 1;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.fov = this.wide ? 38 : 52;
    this.camera.updateProjectionMatrix();
  }

  frame(seconds: number) {
    const still = seconds === 0;
    const s = this.shown;
    const last = Math.max(0, this.blocks.length - 1) * GAP;
    // A phone starts further back, so the first losses are on the screen in full, with their names.
    const back = this.wide ? 0 : 4.5 * clamp(1 - this.aim.along * 6);
    s.z += (back - s.z) * (still || this.fresh ? 1 : 1 - Math.exp(-seconds * 5));
    const z = (this.wide ? 11 : 14.5) + s.z;
    const half = Math.tan((this.camera.fov * Math.PI) / 360) * z * this.camera.aspect;
    // Few trades stand in the middle. Many start beside the words and are glided past.
    const from = this.wide ? half * 0.02 : last / 2 < half * 0.7 ? last / 2 : half * 0.55;
    const to = last < half * 1.2 ? last / 2 : last - half * 0.35;
    const x = this.wide ? -from + (to + from) * this.aim.along : from + (to - from) * this.aim.along;
    const k = still || this.fresh ? 1 : 1 - Math.exp(-seconds * 5);
    this.fresh = false;
    s.x += (x - s.x) * k;
    s.y += (this.aim.height - s.y) * k;
    s.px += (this.aim.x - s.px) * k * 0.7;
    s.py += (this.aim.y - s.py) * k * 0.7;
    this.grown = still ? 9 : this.grown + seconds * 0.75;
    if (this.barPaint) {
      this.barPaint.uniforms.grown.value = this.grown;
      this.barPaint.uniforms.lead.value = Math.max(0, s.x / GAP);
    }
    this.camera.position.set(s.x + s.px * 1.1, s.y + 0.35 * Math.sign(s.y || 1) * Math.min(1, Math.abs(s.y)) - s.py * 0.3, z);
    this.camera.lookAt(s.x - s.px * 0.5, s.y, 0);
    this.behind.position.x = this.surface.position.x = this.face.position.x = this.scale.position.x = s.x;
    this.camera.updateMatrixWorld();
    this.label();
    this.renderer.render(this.world, this.camera);
  }

  /** Tells the page where to write the names. */
  private label() {
    if (!this.place) return;
    const v = new Vector3();
    const first = Math.max(0, Math.round(this.shown.x / GAP) - SPOTS / 2);
    for (let s = 0; s < SPOTS; s++) {
      const i = first + s;
      const h = this.heights[i];
      if (h === undefined) {
        this.place(s, -1, 0, 0, false, 0);
        continue;
      }
      const late = clamp(this.grown * 1.6 - Math.min(Math.abs(i - Math.max(0, this.shown.x / GAP)), 12) * 0.07);
      v.set(i * GAP, h === 0 ? 0.25 : h * (1 - (1 - late) ** 4), 0.11).project(this.camera);
      const [x, y] = [((v.x + 1) / 2) * this.size.w, ((1 - v.y) / 2) * this.size.h];
      this.place(s, i, x, y, h < 0, x > -60 && x < this.size.w + 60 ? smooth(late) : 0);
    }
  }

  dispose() {
    this.setBlocks([]);
    this.lit.dispose();
    this.world.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as ShaderMaterial).dispose();
      }
    });
    this.renderer.dispose();
  }
}
const make = (canvas: HTMLCanvasElement, light: boolean) => new SeaScene(canvas, light);
export default make;
