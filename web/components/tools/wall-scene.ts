import { BoxGeometry, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Scene as World, ShaderMaterial, Vector3, WebGLRenderer } from "three";
import type { Scene } from "@/components/scenes/use-scene";
import { seeded } from "@/lib/ui/random";

/** One percent of price is this many steps ahead of you. The same for every distance, so 2x really is five times as far as 10x. */
const PERCENT = 1.1;
/** Further than this the wall is only a glow. */
const FAR = 62;
const FLOOR = -1.35;
const TALL = 7.5;

export type Place = (spot: number, x: number, y: number, seen: number) => void;

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

/**
 * You stand on your entry price and look at where the exchange closes you out, drawn like a liquidation
 * heatmap. `go` moves that wall.
 * The distance is true to scale: more leverage is nothing but a shorter road.
 */
export class WallScene implements Scene {
  private readonly renderer: WebGLRenderer;
  private readonly world = new World();
  private readonly camera = new PerspectiveCamera(58, 1, 0.05, 140);
  private readonly time = { value: 0 };
  private readonly wallAt = { value: -FAR };
  private readonly heat = { value: 0 };
  private readonly wall: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly posts: InstancedMesh<BoxGeometry, ShaderMaterial>;
  private gap: number | null = 0.1;
  private marks: number[] = [];
  private speed = 0;
  private z = -FAR;
  private aim = { x: 0, y: 0 };
  private eye = { x: 0, y: 0 };
  private size = { w: 1, h: 1 };
  private place: Place | null = null;

  constructor(canvas: HTMLCanvasElement, light: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: !light, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, light ? 1.3 : 1.6));
    this.renderer.setClearColor("#050407");
    const { time, wallAt, heat } = this;

    const floor = new Mesh(
      new PlaneGeometry(70, 130),
      new ShaderMaterial({
        uniforms: { wallAt, heat },
        vertexShader: `varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec3 at;
          uniform float wallAt, heat;
          float rule(float v, float w) { float d = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 0.0001); return 1.0 - smoothstep(w, w + 1.0, d); }
          void main() {
            float away = -at.z;
            float mist = exp(-away * 0.045);
            float cross = rule(away / ${(PERCENT * 5).toFixed(3)}, 0.8) * step(0.3, away);
            float lanes = rule(at.x / 2.4, 0.3) * 0.3;
            vec3 c = vec3(0.022, 0.02, 0.032) + vec3(0.55, 0.42, 0.24) * (cross * 0.5 + lanes * 0.35) * mist;
            // Gold where you stand.
            float me = smoothstep(1.4, 0.0, abs(at.z + 1.6)) * smoothstep(2.6, 1.2, abs(at.x));
            c += vec3(1.0, 0.70, 0.2) * me * 0.16;
            // The wall is mirrored in the polished floor in front of it.
            float to = at.z - wallAt;
            float near = to > 0.0 ? exp(-to * 0.1) : 0.0;
            c += vec3(1.0, 0.15, 0.17) * near * (0.3 + heat * 0.4);
            float line = exp(-abs(to) * 14.0);
            c += vec3(1.0, 0.45, 0.35) * line;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, FLOOR, -58);

    this.wall = new Mesh(
      new PlaneGeometry(90, TALL),
      new ShaderMaterial({
        uniforms: { time, heat },
        vertexShader: `varying vec2 at; varying float far; void main() { at = position.xy; vec4 v = modelViewMatrix * vec4(position, 1.0); far = -v.z; gl_Position = projectionMatrix * v; }`,
        fragmentShader: /* glsl */ `
          ${NOISE}
          varying vec2 at;
          varying float far;
          uniform float time, heat;
          // Rows of price, each with its own run of forced exits: dark where few sit, bright where many do.
          vec2 rows(float x, float y, float fine) {
            float v = y * 9.0 * fine;
            float row = floor(v);
            float some = hash(vec2(row, 3.0 + fine));
            float run = noise(vec2(x * (0.10 + some * 0.22) * fine + row * 7.7 + time * (some - 0.5) * 0.12, row * 0.37));
            float w = fwidth(v);
            float gap = mix(smoothstep(0.0, 0.16 + w, fract(v)) * smoothstep(1.0, 0.84 - w, fract(v)), 0.7, smoothstep(0.3, 0.9, w));
            return vec2(smoothstep(0.42, 0.95, run * 0.62 + some * 0.5), gap);
          }
          void main() {
            float y = at.y + ${(TALL / 2).toFixed(2)};
            // The closer it comes, the finer the rows, so it stays a chart right up to your face.
            float zoom = log2(clamp(11.0 / far, 1.0, 64.0));
            float step2 = floor(zoom);
            vec2 a = rows(at.x, y, exp2(step2)), b = rows(at.x, y, exp2(step2 + 1.0));
            vec2 now = mix(a, b, smoothstep(0.5, 1.0, zoom - step2));
            float much = now.x, gap = now.y;
            vec3 c = mix(vec3(0.045, 0.006, 0.014), vec3(0.50, 0.035, 0.075), much);
            c = mix(c, vec3(1.0, 0.36, 0.30), smoothstep(0.72, 1.0, much) * 0.75);
            c *= gap * (0.55 + 0.65 * exp(-y * 0.28) + 0.35 * heat);
            c = mix(vec3(0.035, 0.004, 0.012), c, exp(-far * 0.02));
            // One exact line along the foot and the top.
            c += vec3(1.0, 0.42, 0.36) * (exp(-y * 26.0) + exp(-(${TALL.toFixed(2)} - y) * 26.0) * 0.6);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    );
    this.wall.position.y = FLOOR + TALL / 2;

    // Candles on both sides of the road, so you feel how far it is.
    const rows = light ? 26 : 44;
    const box = new BoxGeometry(1, 1, 1);
    const paint = new ShaderMaterial({
      uniforms: { wallAt, heat },
      vertexShader: /* glsl */ `varying vec3 at; varying vec3 face; varying float up; varying vec2 spot; void main() { spot = uv; at = (instanceMatrix * vec4(position, 1.0)).xyz; face = normal; up = position.y + 0.5; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec3 at, face;
        varying float up;
        varying vec2 spot;
        uniform float wallAt, heat;
        void main() {
          if (at.z < wallAt) discard;
          float to = at.z - wallAt;
          float lit = exp(-to * 0.08);
          float mist = exp(at.z * 0.035);
          vec2 rim = min(spot, 1.0 - spot) / max(fwidth(spot), vec2(0.0001));
          float edge = (1.0 - smoothstep(0.6, 1.8, min(rim.x, rim.y))) * smoothstep(-45.0, -8.0, at.z);
          vec3 c = vec3(0.055, 0.048, 0.055) * (0.5 + 0.5 * abs(face.x)) * mist + vec3(0.62, 0.42, 0.36) * edge * 0.6;
          c += vec3(0.75, 0.5, 0.2) * abs(face.x) * 0.1 * up * exp(at.z * 0.07);
          c += vec3(1.0, 0.13, 0.17) * lit * (0.05 + 0.22 * abs(face.x)) * (0.6 + heat * 0.7);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.posts = new InstancedMesh(box, paint, rows * 4);
    this.posts.frustumCulled = false;
    const rand = seeded(100);
    const m = new Matrix4();
    for (let i = 0; i < rows; i++)
      for (const [k, side] of [-1, 1].entries()) {
        const z = -1.5 - i * (62 / rows);
        const h = 1.4 + rand() * 3.4;
        const x = side * (3.9 + rand() * 0.9);
        const y = FLOOR + 0.8 + rand() * 0.8 + h / 2;
        this.posts.setMatrixAt(i * 4 + k * 2, m.makeScale(0.36, h, 0.36).setPosition(x, y, z));
        this.posts.setMatrixAt(i * 4 + k * 2 + 1, m.makeScale(0.03, h + 1.6, 0.03).setPosition(x, y, z));
      }

    this.world.add(floor, this.wall, this.posts);
  }

  /** How far away the forced exit is: 0.1 is 10 percent. Null when there is none. */
  go(gap: number | null) {
    this.gap = gap;
  }
  /** Signs along the road, as shares of the price. */
  setMarks(marks: number[], place: Place) {
    this.marks = marks;
    this.place = place;
  }
  look(x: number, y: number) {
    this.aim = { x, y };
  }

  resize(width: number, height: number) {
    this.size = { w: width, h: height };
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.fov = width > height ? 58 : 74;
    this.camera.updateProjectionMatrix();
  }

  frame(seconds: number) {
    const still = seconds === 0;
    this.time.value += seconds;
    const goal = this.gap === null ? -FAR : -Math.min(FAR, Math.max(0.22, this.gap * 100 * PERCENT));
    if (still) this.z = goal;
    else {
      // Fast at first, then it settles without swinging back.
      this.speed += ((goal - this.z) * 60 - this.speed * 15.5) * seconds;
      this.z += this.speed * seconds;
      if (this.z > -0.2) [this.z, this.speed] = [-0.2, 0];
    }
    const close = Math.exp(this.z * 0.13);
    this.wallAt.value = this.wall.position.z = this.z;
    this.heat.value = close;
    const k = still ? 1 : 1 - Math.exp(-seconds * 5);
    this.eye.x += (this.aim.x - this.eye.x) * k;
    this.eye.y += (this.aim.y - this.eye.y) * k;
    this.camera.position.set(this.eye.x * 0.35, 0.75, 0);
    this.camera.lookAt(this.eye.x * 1.1, 0.35 - this.eye.y * 0.3, -9);
    this.camera.updateMatrixWorld();
    if (this.place) {
      const v = new Vector3();
      this.marks.forEach((mark, i) => {
        const z = -mark * 100 * PERCENT;
        v.set(0, FLOOR + 0.05, z).project(this.camera);
        // A sign the wall has passed is gone.
        this.place!(i, ((v.x + 1) / 2) * this.size.w, ((1 - v.y) / 2) * this.size.h, z > this.z + 0.15 && z > -40 ? 1 : 0);
      });
    }
    this.renderer.render(this.world, this.camera);
  }

  dispose() {
    this.world.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as ShaderMaterial).dispose();
      }
    });
    this.posts.dispose();
    this.renderer.dispose();
  }
}
const make = (canvas: HTMLCanvasElement, light: boolean) => new WallScene(canvas, light);
export default make;
