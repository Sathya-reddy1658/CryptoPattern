import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Fog,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  Scene as World,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Scene } from "@/components/scenes/use-scene";
import { seeded } from "@/lib/ui/random";

const NIGHT = new Color("#050403");
const GOLD = new Color("#ffbe45");
const LIGHT = new Color("#ffac3d");
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** A soft round or upright glow, drawn once. */
function glow(kind: "round" | "shaft") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  if (kind === "round") {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.25, "rgba(255,255,255,.45)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  } else {
    for (let x = 0; x < 128; x++) {
      const across = Math.sin((Math.PI * x) / 127) ** 2;
      const l = g.createLinearGradient(0, 0, 0, 128);
      l.addColorStop(0, `rgba(255,255,255,0)`);
      l.addColorStop(0.35, `rgba(255,255,255,${across * 0.7})`);
      l.addColorStop(0.65, `rgba(255,255,255,${across * 0.7})`);
      l.addColorStop(1, `rgba(255,255,255,0)`);
      g.fillStyle = l;
      g.fillRect(x, 0, 1, 128);
    }
  }
  return new CanvasTexture(c);
}

/** A dark room with strips of warm light, so the metal has something to reflect. */
function reflections(renderer: WebGLRenderer) {
  const room = new World();
  room.background = new Color("#040302");
  const strip = (x: number, y: number, z: number, w: number, h: number, power: number, tone = "#ffcf80") => {
    const m = new Mesh(new BoxGeometry(w, h, 0.2), new MeshBasicMaterial({ color: new Color(tone).multiplyScalar(power) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  strip(-9, 3, 5, 1.4, 14, 7);
  strip(9, 2, 6, 0.8, 14, 5, "#ffb055");
  strip(0, 10, 0, 12, 1.2, 5);
  strip(3, 1, -10, 8, 8, 1.6);
  strip(0, -8, 4, 14, 1, 0.8, "#a86a1c");
  // Behind the camera: tall lamps, so the faces turned to us gleam and change as we move.
  strip(-6, 1.5, 11, 3.4, 10, 3.2, "#ffb84f");
  strip(0, 2.5, 12, 2.4, 8, 3.6, "#ffd191");
  strip(6, 0.5, 11, 3.6, 9, 2.2, "#ffb45c");
  const maker = new PMREMGenerator(renderer);
  const map = maker.fromScene(room, 0.02).texture;
  maker.dispose();
  room.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
  });
  return map;
}

interface Bar {
  x: number;
  /** Where the body rests, and how tall it is. */
  y: number;
  h: number;
  /** Which way it slides away: 1 up, -1 down. */
  way: 1 | -1;
  late: number;
}

const STEP = 1.02;
const BODY = 0.8;
/** How deep the hall behind the gate is. */
const HALL = 46;

/**
 * A gate made of candlesticks, with the light on behind it. `open` slides the candles apart,
 * `walk` takes the camera through the gate and down the hall behind it.
 */
export class GateScene implements Scene {
  private open = 0;
  private walk = 0;
  private aim = { x: 0, y: 0 };
  private readonly renderer: WebGLRenderer;
  private readonly world = new World();
  private readonly camera = new PerspectiveCamera(42, 1, 0.1, 90);
  private readonly bars: Bar[] = [];
  private readonly bodies: InstancedMesh;
  private readonly wicks: InstancedMesh;
  private readonly shafts: Mesh[] = [];
  private readonly sun: Mesh;
  private readonly halo: Mesh;
  private readonly lamp = new PointLight(LIGHT, 60, 40, 1.6);
  private readonly dust: Points;
  private readonly eye = { x: 0, y: 0 };
  private shown = { open: 0, walk: 0 };
  private time = 0;
  private wide = true;
  private readonly trash: { dispose(): void }[] = [];

  constructor(canvas: HTMLCanvasElement, light: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, light ? 1.4 : 1.75));
    this.renderer.setClearColor(NIGHT);
    this.renderer.toneMapping = 4; // ACES: bright gold rolls off instead of clipping.
    this.renderer.toneMappingExposure = 1.05;
    const w = this.world;
    w.fog = new Fog(NIGHT, 14, 60);
    const env = reflections(this.renderer);
    w.environment = env;
    this.trash.push(env);

    // The gate climbs like a chart, from bottom left to top right.
    const rand = seeded(499);
    const count = 27;
    let level = -2.4;
    for (let i = 0; i < count; i++) {
      const up = i % 5 !== 3 && i % 7 !== 5;
      const h = 2.6 + rand() * 2.8;
      level += up ? 0.42 : -0.5;
      this.bars.push({ x: (i - (count - 1) / 2) * STEP, y: level * 0.42, h, way: i % 2 ? 1 : -1, late: Math.abs(i - (count - 1) / 2) / count });
    }
    const box = new BoxGeometry(1, 1, 1);
    const metal = new MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.3 });
    const dark = new MeshStandardMaterial({ color: "#8a6d3f", metalness: 1, roughness: 0.3 });
    // Twice: once standing, once upside down as the reflection in the floor. Then the pillars of the hall.
    const pillars = light ? 8 : 12;
    const total = count * 2 + pillars * 4;
    this.bodies = new InstancedMesh(box, metal, total);
    this.wicks = new InstancedMesh(box, dark, total);
    this.bodies.frustumCulled = this.wicks.frustumCulled = false;
    const tint = new Color();
    for (let i = 0; i < total; i++) this.bodies.setColorAt(i, tint.set(i < count * 2 ? (i % count) % 5 === 3 || (i % count) % 7 === 5 ? "#46402f" : "#ffd98a" : i % 3 ? "#ffcb66" : "#4d4634"));
    w.add(this.bodies, this.wicks);
    const m = new Matrix4();
    const spin = new Quaternion();
    for (let i = 0; i < pillars; i++)
      for (const side of [-1, 1])
        for (const flip of [1, -1]) {
          const n = count * 2 + i * 4 + (side > 0 ? 2 : 0) + (flip > 0 ? 1 : 0);
          const z = -4 - i * (HALL / pillars);
          const h = 3 + ((i * 37 + (side > 0 ? 11 : 0)) % 10) * 0.42;
          const y = FLOOR + 1.1 + h / 2;
          const x = side * (4.6 + (i % 2) * 0.7);
          m.compose(new Vector3(x, flip > 0 ? y : 2 * FLOOR - y, z), spin, new Vector3(0.9, h, 0.9));
          this.bodies.setMatrixAt(n, m);
          m.compose(new Vector3(x, flip > 0 ? y : 2 * FLOOR - y, z), spin, new Vector3(0.1, h + 2.4, 0.1));
          this.wicks.setMatrixAt(n, m);
        }

    // A polished floor: dark glass over the upside-down copy.
    const floor = new Mesh(new PlaneGeometry(90, 90), new MeshBasicMaterial({ color: NIGHT, transparent: true, opacity: 0.66 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, FLOOR, -20);
    floor.renderOrder = 1;
    w.add(floor);

    // The light that is on inside.
    const round = glow("round");
    const sunPaint = new MeshBasicMaterial({ map: round, color: new Color("#ff8a1f"), transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false });
    this.sun = new Mesh(new PlaneGeometry(46, 34), sunPaint);
    this.sun.position.set(0, 0.6, -HALL - 2);
    this.halo = new Mesh(new PlaneGeometry(30, 15), sunPaint.clone());
    this.halo.position.set(0, 0, -2.5);
    w.add(this.sun, this.halo);

    const beam = glow("shaft");
    for (let i = 0; i < (light ? 8 : 14); i++) {
      const s = new Mesh(new PlaneGeometry(1.1, 13), new MeshBasicMaterial({ map: beam, color: LIGHT, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: 2, fog: false }));
      s.position.set((i - (light ? 3.5 : 6.5)) * (light ? 2.3 : 1.5), 0.3, 1.2);
      this.shafts.push(s);
      w.add(s);
    }

    const specks = light ? 160 : 420;
    const at = new Float32Array(specks * 3);
    for (let i = 0; i < specks; i++) at.set([(rand() - 0.5) * 22, FLOOR + rand() * 9, 7 - rand() * (HALL + 6)], i * 3);
    const cloud = new BufferGeometry().setAttribute("position", new BufferAttribute(at, 3));
    this.dust = new Points(cloud, new PointsMaterial({ map: round, color: LIGHT, size: 0.11, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false }));
    w.add(this.dust);

    this.lamp.position.set(0, 1.5, -3);
    const key = new DirectionalLight("#ffdfa6", 1.1);
    key.position.set(-6, 7, 9);
    w.add(this.lamp, key);
    this.trash.push(box, metal, dark, round, beam, cloud);
  }

  /** Where the gate and the walk should be, 0 to 1. */
  go(open: number, walk: number) {
    this.open = open;
    this.walk = walk;
  }

  look(x: number, y: number) {
    this.aim = { x, y };
  }

  resize(width: number, height: number) {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.wide = width / height > 1;
    this.camera.fov = this.wide ? 42 : 58;
    this.camera.updateProjectionMatrix();
  }

  frame(seconds: number) {
    const still = seconds === 0;
    this.time += seconds;
    const k = still ? 1 : 1 - Math.exp(-seconds * 7);
    this.shown.open += (this.open - this.shown.open) * k;
    this.shown.walk += (this.walk - this.shown.walk) * k;
    this.eye.x += (this.aim.x - this.eye.x) * k * 0.6;
    this.eye.y += (this.aim.y - this.eye.y) * k * 0.6;
    const { open, walk } = this.shown;
    const m = new Matrix4();
    const place = new Vector3();
    const size = new Vector3();
    const none = new Quaternion();
    const n = this.bars.length;
    this.bars.forEach((b, i) => {
      // The middle goes first, then the rest, like a curtain.
      const t = smooth(clamp(open * 1.55 - b.late * 1.1));
      const breath = still ? 0 : Math.sin(this.time * 0.9 + i * 0.7) * 0.05;
      const y = b.y + breath + b.way * t * 9;
      for (const flip of [0, 1]) {
        const at = flip ? 2 * FLOOR - y : y;
        m.compose(place.set(b.x, at, 0), none, size.set(BODY, b.h, BODY));
        this.bodies.setMatrixAt(i + flip * n, m);
        m.compose(place.set(b.x, at, 0), none, size.set(0.11, b.h + 5.4, 0.11));
        this.wicks.setMatrixAt(i + flip * n, m);
      }
    });
    this.bodies.instanceMatrix.needsUpdate = this.wicks.instanceMatrix.needsUpdate = true;

    const leak = 0.12 + open * 0.34;
    this.shafts.forEach((s, i) => {
      const paint = s.material as MeshBasicMaterial;
      paint.opacity = (leak * (0.65 + 0.35 * Math.sin(this.time * 0.6 + i * 1.7))) * (1 - clamp(walk * 5));
      s.rotation.z = (i - this.shafts.length / 2) * -0.035 * (1 + open);
      s.scale.set(1 + open * 1.6, 1 + open * 0.3, 1);
    });
    (this.halo.material as MeshBasicMaterial).opacity = (0.5 + open * 0.3) * (1 - clamp(walk * 4));
    (this.sun.material as MeshBasicMaterial).opacity = 0.55 + walk * 0.45;
    this.sun.scale.setScalar(1 + walk * 0.5);
    this.lamp.intensity = 50 + open * 120;
    this.lamp.position.z = -3 - walk * (HALL - 10);
    this.dust.position.y = Math.sin(this.time * 0.2) * 0.3;
    this.dust.rotation.z = Math.sin(this.time * 0.07) * 0.03;

    const from = this.wide ? 13.5 : 15;
    const go = smooth(clamp(walk));
    this.camera.position.set(this.eye.x * 1.3 * (1 - go * 0.6) + Math.sin(this.time * 0.21) * 0.18, 0.5 - this.eye.y * 0.6 + go * 0.2, from - open * 1.6 - go * (from + HALL * 0.72));
    this.camera.lookAt(this.eye.x * 0.4, 0.3, this.camera.position.z - 12);
    this.renderer.render(this.world, this.camera);
  }

  dispose() {
    this.trash.forEach((t) => t.dispose());
    this.world.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) {
        o.geometry.dispose();
        (o.material as MeshBasicMaterial).dispose();
      }
    });
    this.bodies.dispose();
    this.wicks.dispose();
    this.renderer.dispose();
  }
}
const FLOOR = -3.6;
const make = (canvas: HTMLCanvasElement, light: boolean) => new GateScene(canvas, light);
export default make;
