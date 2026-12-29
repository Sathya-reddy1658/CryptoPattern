import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  RGBAFormat,
  Scene as World,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Scene } from "@/components/scenes/use-scene";
import { seeded } from "@/lib/ui/random";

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

const WAVE = /* glsl */ `
  float wave(vec2 p, float t) {
    return 0.05 * sin(p.x * 1.1 + t * 0.9) + 0.035 * sin(p.x * 2.4 - t * 1.3 + p.y * 0.9) + 0.03 * sin(p.y * 1.7 + t * 1.1 + p.x * 0.5);
  }`;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * A sea cut open from the side. The surface is zero: what a trade made stands on it, what a trade lost
 * hangs under it, both on one scale. The camera sails along the trades and dives.
 */
export class SeaScene implements Scene {
  private readonly renderer: WebGLRenderer;
  private readonly world = new World();
  private readonly camera = new PerspectiveCamera(38, 1, 0.1, 120);
  private readonly time = { value: 0 };
  private bars: InstancedMesh | null = null;
  private barPaint: ShaderMaterial | null = null;
  private lit = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat);
  private readonly surface: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly face: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly behind: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly specks: Points<BufferGeometry, ShaderMaterial>;
  private blocks: Block[] = [];
  private heights: number[] = [];
  private grown = 0;
  private aim = { along: 0, height: 0, x: 0, y: 0 };
  private shown = { x: 0, y: 1, px: 0, py: 0 };
  private fresh = true;
  private size = { w: 1, h: 1 };
  private wide = true;
  private place: Place | null = null;

  constructor(canvas: HTMLCanvasElement, light: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, light ? 1.4 : 1.75));
    this.renderer.setClearColor("#03060d");
    const time = this.time;

    // Sky over the line, dark water under it.
    this.behind = new Mesh(
      new PlaneGeometry(150, 80),
      new ShaderMaterial({
        depthWrite: false,
        uniforms: { time },
        vertexShader: `varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec3 at;
          uniform float time;
          void main() {
            float up = max(at.y, 0.0);
            vec3 sky = mix(vec3(0.10, 0.30, 0.62), vec3(0.012, 0.022, 0.055), 1.0 - exp(-up * 0.17));
            sky += vec3(0.20, 0.48, 0.80) * exp(-up * 0.9) * 0.55;
            // Seen from under the water there is no sky, only light from above.
            sky = mix(sky, vec3(0.03, 0.20, 0.38), smoothstep(0.0, -0.8, cameraPosition.y));
            float down = max(-at.y, 0.0);
            vec3 sea = mix(vec3(0.03, 0.20, 0.38), vec3(0.004, 0.012, 0.035), 1.0 - exp(-down * 0.13));
            gl_FragColor = vec4(at.y > 0.0 ? sky : sea, 1.0);
          }`,
      }),
    );
    this.behind.position.z = BACK;
    this.behind.renderOrder = -2;

    const lit = { value: this.lit };
    const count = { value: 0 };
    this.surface = new Mesh(
      new PlaneGeometry(110, FRONT - BACK, light ? 150 : 240, light ? 26 : 44),
      new ShaderMaterial({
        side: DoubleSide,
        transparent: true,
        uniforms: { time, lit, count },
        vertexShader: /* glsl */ `
          ${WAVE}
          uniform float time;
          varying vec3 at;
          void main() {
            at = (modelMatrix * vec4(position, 1.0)).xyz;
            at.y += wave(at.xz, time);
            gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          ${WAVE}
          uniform float time, count;
          uniform sampler2D lit;
          varying vec3 at;
          void main() {
            vec2 p = at.xz;
            float e = 0.06;
            float h = wave(p, time) + 0.012 * sin(p.x * 7.0 + time * 2.0 + p.y * 3.0) + 0.010 * sin(p.y * 9.0 - time * 1.7 + p.x * 4.0);
            float hx = wave(p + vec2(e, 0.0), time) + 0.012 * sin((p.x + e) * 7.0 + time * 2.0 + p.y * 3.0) + 0.010 * sin(p.y * 9.0 - time * 1.7 + (p.x + e) * 4.0);
            float hz = wave(p + vec2(0.0, e), time) + 0.012 * sin(p.x * 7.0 + time * 2.0 + (p.y + e) * 3.0) + 0.010 * sin((p.y + e) * 9.0 - time * 1.7 + p.x * 4.0);
            vec3 n = normalize(vec3(h - hx, e, h - hz));
            vec3 eye = normalize(cameraPosition - at);
            float over = step(0.0, cameraPosition.y - at.y);
            float fres = pow(1.0 - abs(dot(n, eye)), 3.0);
            float spark = pow(max(0.0, dot(reflect(-eye, n), normalize(vec3(0.15, 0.35, -1.0)))), 40.0);
            vec3 c = mix(vec3(0.01, 0.05, 0.12), vec3(0.16, 0.46, 0.82), fres);
            c += vec3(0.55, 0.85, 1.0) * spark * 0.8;
            // The light of each block on the water around it.
            float col = p.x / ${GAP.toFixed(2)};
            float i = floor(col + 0.5);
            if (count > 0.0 && i >= 0.0 && i < count) {
              vec4 l = texture2D(lit, vec2((i + 0.5) / count, 0.5));
              float off = (col - i) * ${GAP.toFixed(2)} + n.x * 1.1;
              float near = exp(-off * off * 5.0) * exp(-abs(p.y) * 0.55);
              c += (vec3(0.10, 0.96, 0.55) * l.r + vec3(1.0, 0.29, 0.41) * l.g) * near * 0.85;
            }
            float fade = smoothstep(${BACK.toFixed(1)}, ${(BACK + 16).toFixed(1)}, p.y);
            gl_FragColor = vec4(c, over > 0.5 ? mix(0.25, 0.86, fade) : 0.34 * smoothstep(-15.0, 0.0, p.y));
          }`,
      }),
    );
    this.surface.geometry.rotateX(-Math.PI / 2);
    this.surface.position.z = (FRONT + BACK) / 2;
    this.surface.renderOrder = 2;

    // The pane of glass the water stands behind.
    this.face = new Mesh(
      new PlaneGeometry(110, 1, light ? 200 : 320, 1),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time },
        vertexShader: /* glsl */ `
          ${WAVE}
          uniform float time;
          varying vec3 at;
          varying float under;
          void main() {
            at = (modelMatrix * vec4(position, 1.0)).xyz;
            float top = wave(vec2(at.x, ${FRONT.toFixed(2)}), time);
            at.y = position.y > 0.0 ? top : -22.0;
            under = top - at.y;
            gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float time;
          varying vec3 at;
          varying float under;
          void main() {
            float slant = at.x + under * 0.38;
            float ray = pow(0.5 + 0.5 * sin(slant * 0.9 + time * 0.25), 3.0) * 0.6 + pow(0.5 + 0.5 * sin(slant * 2.3 - time * 0.35 + 1.0), 5.0) * 0.5;
            ray *= exp(-under * 0.28);
            vec3 c = mix(vec3(0.05, 0.27, 0.50), vec3(0.008, 0.03, 0.09), 1.0 - exp(-under * 0.3));
            c += vec3(0.20, 0.55, 0.85) * ray * 0.6;
            float line = 1.0 - smoothstep(0.0, 0.05, under);
            c = mix(c, vec3(0.72, 0.94, 1.0), line);
            gl_FragColor = vec4(c, max(line, 0.24 + 0.3 * smoothstep(3.0, 9.0, under)));
          }`,
      }),
    );
    this.face.position.z = FRONT;
    this.face.renderOrder = 3;

    // Stars over the line, bubbles under it.
    const n = light ? 170 : 420;
    const rand = seeded(77);
    const at = new Float32Array(n * 3);
    const kind = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      kind[i] = i % 3 ? 1 : 0;
      at.set([(rand() - 0.5) * 44, rand() * 12, kind[i] ? 0.9 - rand() * 9 : -12 - rand() * 12], i * 3);
    }
    const cloud = new BufferGeometry();
    cloud.setAttribute("position", new BufferAttribute(at, 3));
    cloud.setAttribute("bubble", new BufferAttribute(kind, 1));
    this.specks = new Points(
      cloud,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { time, dot: { value: 40 } },
        vertexShader: /* glsl */ `
          attribute float bubble;
          uniform float time, dot;
          varying float shine;
          void main() {
            vec3 p = position;
            if (bubble > 0.5) {
              p.y = -mod(p.y - time * (0.12 + fract(p.x * 7.3) * 0.25), 12.0);
              p.x += sin(time * 0.8 + p.z * 4.0) * 0.08;
              shine = 0.55 * smoothstep(0.0, 0.6, -p.y);
            } else {
              p.y = 1.5 + p.y;
              shine = 0.35 + 0.35 * sin(time * 0.9 + p.x * 9.0);
            }
            vec4 v = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = dot * (bubble > 0.5 ? 0.9 + fract(p.z * 9.0) : 1.6) / -v.z;
            gl_Position = projectionMatrix * v;
          }`,
        fragmentShader: `varying float shine; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.65, 0.88, 1.0, shine * smoothstep(0.5, 0.1, d)); }`,
      }),
    );
    this.specks.frustumCulled = false;
    this.specks.renderOrder = 1;
    this.world.add(this.behind, this.surface, this.face, this.specks);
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
    const light = new Uint8Array(Math.max(1, n) * 4);
    this.heights.forEach((h, i) => light.set([h > 0 ? 255 : 0, h < 0 ? 170 : 0, 0, 255], i * 4));
    this.lit.dispose();
    this.lit = new DataTexture(light, Math.max(1, n), 1, RGBAFormat);
    this.lit.needsUpdate = true;
    this.surface.material.uniforms.lit.value = this.lit;
    this.surface.material.uniforms.count.value = n;
    if (!n) return;

    const box = new BoxGeometry(0.92, 1, 0.92).translate(0, 0.5, 0);
    box.setAttribute("tall", new InstancedBufferAttribute(new Float32Array(this.heights), 1));
    box.setAttribute("order", new InstancedBufferAttribute(new Float32Array(blocks.map((_, i) => i)), 1));
    this.barPaint = new ShaderMaterial({
      uniforms: { time: this.time, grown: { value: 0 }, lead: { value: 0 }, chosen: { value: -1 } },
      vertexShader: /* glsl */ `
        attribute float tall, order;
        uniform float time, grown, lead;
        varying vec2 spot;
        varying vec3 face;
        varying float kind, along, id;
        varying vec3 at;
        void main() {
          // The blocks near the camera come first.
          float t = clamp(grown * 1.6 - min(abs(order - lead), 12.0) * 0.07, 0.0, 1.0);
          float e = 1.0 - pow(1.0 - t, 4.0);
          vec3 p = position;
          kind = sign(tall);
          id = order;
          spot = uv;
          face = normal;
          along = position.y;
          if (kind == 0.0) p = vec3(p.x * 0.42, (p.y - 0.5) * 0.4 + 0.04 * sin(time * 1.4 + order), p.z * 0.42) * max(e, 0.001);
          else p.y *= tall * max(e, 0.001);
          at = (instanceMatrix * vec4(p, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float chosen;
        varying vec2 spot;
        varying vec3 face, at;
        varying float kind, along, id;
        void main() {
          vec3 base = kind > 0.0 ? vec3(0.05, 0.80, 0.44) : kind < 0.0 ? vec3(1.5, 0.20, 0.34) : vec3(0.62, 0.63, 0.66);
          vec3 eye = normalize(cameraPosition - at);
          float side = abs(face.z) > 0.5 ? 0.62 : abs(face.y) > 0.5 ? 1.05 : 0.3;
          vec2 rim = min(spot, 1.0 - spot);
          float edge = 1.0 - smoothstep(0.0, 0.05, abs(face.y) > 0.5 ? min(rim.x, rim.y) : rim.x);
          // Brightest at the end that matters: the top of a win, the bottom of a loss.
          float glow = kind == 0.0 ? 0.6 : 0.55 + 0.8 * along * along;
          float sheen = pow(1.0 - abs(eye.x * 0.7 + (spot.x - 0.5) * 0.9), 6.0) * 0.18;
          vec3 c = base * side * glow + base * edge * 0.55 + sheen;
          if (abs(id - chosen) < 0.5) c = mix(c, vec3(1.0), 0.22) * 1.25;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.bars = new InstancedMesh(box, this.barPaint, n);
    this.bars.frustumCulled = false;
    const m = new Matrix4();
    for (let i = 0; i < n; i++) this.bars.setMatrixAt(i, m.makeTranslation(i * GAP, 0, 0));
    this.world.add(this.bars);
  }

  /** `along` 0 to 1 sails from the first trade to the last. `height` is where the eye is: over zero is over water. */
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
      v.set(i * GAP, 0, 0.46).project(this.camera);
      const px = ((v.x + 1) / 2) * this.size.w;
      const far = Math.abs(px - x);
      if (far < (best?.far ?? 1e9)) best = { id: b.id, far };
    });
    const half = new Vector3(0, 0, 0.46).project(this.camera).x - new Vector3(GAP / 2, 0, 0.46).project(this.camera).x;
    return best && (best as { far: number }).far < (Math.abs(half) * this.size.w) / 2 ? (best as { id: string }).id : null;
  }

  resize(width: number, height: number) {
    this.size = { w: width, h: height };
    this.wide = width / height > 1;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.fov = this.wide ? 38 : 52;
    this.camera.updateProjectionMatrix();
    this.specks.material.uniforms.dot.value = height * this.renderer.getPixelRatio() * 0.055;
  }

  frame(seconds: number) {
    const still = seconds === 0;
    this.time.value += seconds;
    const s = this.shown;
    const last = Math.max(0, this.blocks.length - 1) * GAP;
    const z = this.wide ? 11 : 12.5;
    const half = Math.tan((this.camera.fov * Math.PI) / 360) * z * this.camera.aspect;
    // Few trades stand in the middle. Many start beside the words and are sailed past.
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
    this.camera.position.set(s.x + s.px * 1.1, s.y + 0.35 * Math.sign(s.y || 1) * Math.min(1, Math.abs(s.y)) - s.py * 0.3 + (still ? 0 : Math.sin(this.time.value * 0.5) * 0.05), z);
    this.camera.lookAt(s.x - s.px * 0.5, s.y, 0);
    this.behind.position.x = this.surface.position.x = this.face.position.x = this.specks.position.x = s.x;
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
      v.set(i * GAP, h === 0 ? 0.25 : h * (1 - (1 - late) ** 4), 0.46).project(this.camera);
      const [x, y] = [((v.x + 1) / 2) * this.size.w, ((1 - v.y) / 2) * this.size.h];
      this.place(s, i, x, y, h < 0, x > -60 && x < this.size.w + 60 ? smooth(late) : 0);
    }
  }

  dispose() {
    this.setBlocks([]);
    this.lit.dispose();
    this.world.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) {
        o.geometry.dispose();
        (o.material as ShaderMaterial).dispose();
      }
    });
    this.renderer.dispose();
  }
}
const make = (canvas: HTMLCanvasElement, light: boolean) => new SeaScene(canvas, light);
export default make;
