import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Mesh, PlaneGeometry, Points, ShaderMaterial } from "three";
import { seeded } from "@/lib/ui/random";
import { DOWN, EMBER, GlowBoxes, GOLD, UP } from "./glow-candles";
import { stage } from "./stage-state";

const LOOP = 150;

/** Behind the last line of the page: a canyon of candles that never ends, with a sun at the far end and sparks in the air. */
export class Canyon {
  readonly group = new Group();
  private readonly walls: GlowBoxes;
  private readonly floor: ShaderMaterial;
  private readonly sun: ShaderMaterial;
  private readonly sparks: ShaderMaterial;
  private readonly disc: Mesh;
  private travelled = 0;
  private taps = 0;
  private wave = 99;

  constructor(light: boolean) {
    const rand = seeded(77);
    const rows = light ? 38 : 62;
    const columns = light ? 3 : 5;
    this.walls = new GlowBoxes(rows * columns * 4, [35, 128], LOOP);
    let i = 0;
    for (let row = 0; row < rows; row++) {
      for (const side of [-1, 1]) {
        for (let col = 0; col < columns; col++) {
          const z = -(row + rand() * 0.6) * (LOOP / rows);
          const x = side * (7.5 + col * 4.2 + rand() * 1.8 + Math.sin(row * 0.34) * 1.6);
          const height = 2.5 + rand() * 4 + col * 3.4 + Math.pow(rand(), 3) * 9;
          const lift = rand() * 2.4 - 0.5;
          const pick = rand();
          // Up and down colours are rare here, so the fire stays the hero.
          const color = pick < 0.78 ? EMBER.clone().lerp(GOLD, rand() * 0.8) : pick < 0.9 ? UP : DOWN;
          const dim = color.clone().multiplyScalar(pick < 0.78 ? 0.95 : 0.6);
          const y = lift + height / 2 - 2;
          const wide = 1.5 + rand() * 0.7;
          this.walls.set(i++, x, y, z, wide, height, wide, dim, rand() * 0.25);
          this.walls.set(i++, x, y, z, 0.16, height + 2 + rand() * 4, 0.16, dim, 0.3);
        }
      }
    }
    this.walls.commit();

    this.floor = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uShift: { value: 0 }, uTime: { value: 0 }, uGain: { value: 1 } },
      vertexShader: `varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        uniform float uShift, uTime, uGain; varying vec3 vWorld;
        float grid(vec2 p) { vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); return 1.0 - min(min(g.x, g.y), 1.0); }
        void main() {
          vec2 p = vec2(vWorld.x, vWorld.z - uShift);
          float near = exp(vWorld.z * 0.018);
          float lines = grid(p / 3.0) * 0.26;
          // A price line of light running down the middle.
          float bend = sin(p.y * 0.21) * 1.6 + sin(p.y * 0.53) * 0.7 + sin(p.y * 1.3) * 0.22;
          float river = abs(vWorld.x - bend);
          float core = exp(-river * 9.0) * 1.8 + exp(-river * 1.1) * 0.26;
          float pulse = 0.65 + 0.35 * sin(p.y * 0.5 + uTime * 5.0);
          vec3 color = vec3(1.0, 0.42, 0.1) * lines + vec3(1.0, 0.66, 0.2) * core * pulse;
          gl_FragColor = vec4(color * near * uGain, 1.0);
          #include <colorspace_fragment>
        }`,
      blending: AdditiveBlending,
    });
    const floor = new Mesh(new PlaneGeometry(90, LOOP + 20), this.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -2.6, -LOOP / 2 + 8);

    this.sun = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uGain: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uGain; varying vec2 vUv;
        void main() {
          float r = length(vUv * vec2(1.0, 1.5));
          float a = atan(vUv.y, vUv.x);
          float rays = 0.75 + 0.25 * sin(a * 14.0 + uTime * 0.25) * sin(a * 5.0 - uTime * 0.4);
          float glow = exp(-r * 7.5) * 1.6 + exp(-r * 3.4) * 0.26 * rays;
          vec3 color = mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.82, 0.42), exp(-r * 6.0));
          gl_FragColor = vec4(color * glow * uGain * smoothstep(1.0, 0.6, r), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const sun = new Mesh(new PlaneGeometry(170, 120), this.sun);
    sun.position.set(0, 9, -LOOP + 12);
    this.disc = sun;

    const count = light ? 500 : 1600;
    const place = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let k = 0; k < count; k++) {
      place.set([(rand() - 0.5) * 46, rand() * 26 - 3, -rand() * 100 + 6], k * 3);
      seed[k] = rand();
    }
    const cloud = new BufferGeometry();
    cloud.setAttribute("position", new BufferAttribute(place, 3));
    cloud.setAttribute("aSeed", new BufferAttribute(seed, 1));
    this.sparks = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uShift: { value: 0 }, uScale: { value: 1 }, uGain: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime, uShift, uScale; varying float vGlow;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * (0.5 + aSeed * 1.4) + 3.0, 26.0) - 3.0;
          p.x += sin(uTime * 0.7 + aSeed * 40.0) * 0.8;
          p.z = mod(p.z + uShift * 1.0, 106.0) - 100.0;
          vec4 v = modelViewMatrix * vec4(p, 1.0);
          vGlow = (0.4 + 0.6 * sin(uTime * 3.0 + aSeed * 90.0)) * smoothstep(100.0, 30.0, -v.z) * smoothstep(0.5, 5.0, -v.z);
          gl_PointSize = min(uScale * (0.06 + aSeed * 0.1) / -v.z, 22.0);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uGain; varying float vGlow;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(mix(vec3(1.0, 0.4, 0.08), vec3(1.0, 0.85, 0.5), vGlow) * pow(max(0.0, 1.0 - d), 2.0) * vGlow * 1.8 * uGain, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const sparks = new Points(cloud, this.sparks);
    sparks.frustumCulled = false;
    this.group.add(sun, floor, this.walls.mesh, sparks);
  }

  /** `leaving` is 0 at the top of the page and 1 when the hero is gone: the flight speeds up and dims. */
  update(dt: number, time: number, leaving: number, pixels: number, aspect: number) {
    if (this.taps !== stage.taps) {
      this.taps = stage.taps;
      this.wave = 0;
    }
    this.wave += dt;
    const u = this.walls.material.uniforms;
    u.uAim.value.set(stage.aim.x, -stage.aim.y, stage.touch);
    u.uWave.value = this.wave;
    u.uAspect.value = aspect;
    this.travelled += dt * (3.2 + leaving * 26);
    const gain = 1 - Math.max(0, leaving - 0.55) / 0.45;
    for (const m of [this.walls.material, this.floor, this.sparks]) {
      m.uniforms.uShift.value = this.travelled;
    }
    for (const m of [this.walls.material, this.floor, this.sparks, this.sun]) {
      m.uniforms.uTime.value = time;
      m.uniforms.uGain.value = gain;
    }
    this.sparks.uniforms.uScale.value = pixels;
    // At the end of the page the sun climbs out of the canyon.
    this.sun.uniforms.uGain.value = gain * (1 + stage.dawn * 1.1);
    this.disc.position.y = 9 + stage.dawn * 9;
    this.disc.scale.setScalar(1 + stage.dawn * 0.5);
  }

  dispose() {
    this.walls.dispose();
    this.group.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) {
        o.geometry.dispose();
        (o.material as ShaderMaterial).dispose();
      }
    });
  }
}
