import { BoxGeometry, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, ShaderMaterial, Vector3 } from "three";

export const BACKDROP = new Color("#05060a");
export const UP = new Color("#19f58c");
export const DOWN = new Color("#ff2f55");
export const EMBER = new Color("#ff6b1a");
export const GOLD = new Color("#ffc53d");

/**
 * Dark glass boxes with burning edges and embers rising inside.
 * `flow` makes them travel towards the camera forever, without moving any object on the CPU.
 */
function glowMaterial(fog: [near: number, far: number], loop = 0) {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShift: { value: 0 },
      uAim: { value: new Vector3() },
      uWave: { value: 99 },
      uAspect: { value: 1 },
      uLoop: { value: loop },
      uFog: { value: fog },
      uGain: { value: 1 },
      uBackdrop: { value: BACKDROP },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aHeat;
      uniform float uShift, uLoop, uWave, uAspect;
      uniform vec3 uAim;
      varying vec3 vPos, vSize, vColor, vNormalL;
      varying float vHeat, vDepth, vSeed;
      void main() {
        vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vPos = position * vSize;
        vNormalL = abs(normal);
        vColor = aColor;
        vSeed = fract(instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.73);
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        float wave = 0.0;
        if (uLoop > 0.0) {
          float z = instanceMatrix[3].z;
          float moved = mod(z + uShift, uLoop) - uLoop + 8.0;
          world.z += moved - z;
          wave = pow(0.5 + 0.5 * sin(moved * 0.16 + uShift * 0.35), 6.0);
          // Whole candles answer the finger, so measure from the middle of the candle.
          vec4 middle = projectionMatrix * viewMatrix * vec4(instanceMatrix[3].x, instanceMatrix[3].y, moved, 1.0);
          vec2 away = (middle.xy / max(middle.w, 0.5) - uAim.xy) * vec2(uAspect, 1.0);
          float pull = exp(-dot(away, away) * 9.0) * uAim.z * step(0.0, middle.w);
          float ring = exp(-pow((-moved - uWave * 70.0) * 0.13, 2.0)) * exp(-uWave * 0.7);
          world.y += pull * 2.6 + ring * 5.0;
          wave += pull * 1.7 + ring * 2.6;
        }
        vHeat = aHeat + wave;
        vec4 view = viewMatrix * world;
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uGain;
      uniform vec2 uFog;
      uniform vec3 uBackdrop;
      varying vec3 vPos, vSize, vColor, vNormalL;
      varying float vHeat, vDepth, vSeed;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        // Distance to the nearest edge of this face, in world units.
        vec3 gap = vSize * 0.5 - abs(vPos) + vNormalL * 1000.0;
        // Smoothed edges can sample just outside the box, and exp() of that would blow out to white.
        float edge = max(0.0, min(gap.x, min(gap.y, gap.z)));
        float pixel = fwidth(edge) + 0.0001;
        float line = 1.0 - smoothstep(0.0, max(0.05, pixel * 1.6), edge);
        float halo = exp(-edge * 5.0);
        vec2 q = vec2(vPos.x + vPos.z, vPos.y - uTime * 0.5) * 1.7 + vSeed * 50.0;
        float ember = noise(q) * noise(q * 2.3 + 7.0);
        float height = vPos.y / vSize.y + 0.5;
        float body = 0.012 + 0.05 * height * height + ember * ember * (0.16 + vHeat * 1.1);
        float top = vNormalL.y * 0.12;
        vec3 color = vColor * (body + top + halo * 0.3 + vHeat * 0.14);
        color += mix(vColor, vec3(1.0), 0.35) * line * (1.05 + vHeat * 1.4);
        float fog = smoothstep(uFog.x, uFog.y, vDepth);
        gl_FragColor = vec4(mix(color * uGain, uBackdrop, fog), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

const matrix = new Matrix4();
const scratch = new Color();

/** A batch of boxes drawn in one call. */
export class GlowBoxes {
  readonly mesh: InstancedMesh;
  readonly material: ShaderMaterial;
  private readonly colors: InstancedBufferAttribute;
  private readonly heat: InstancedBufferAttribute;

  constructor(count: number, fog: [number, number], loop = 0) {
    const box = new BoxGeometry(1, 1, 1);
    this.colors = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    this.heat = new InstancedBufferAttribute(new Float32Array(count), 1);
    this.colors.setUsage(DynamicDrawUsage);
    this.heat.setUsage(DynamicDrawUsage);
    box.setAttribute("aColor", this.colors);
    box.setAttribute("aHeat", this.heat);
    this.material = glowMaterial(fog, loop);
    this.mesh = new InstancedMesh(box, this.material, count);
    this.mesh.frustumCulled = false;
  }

  /** Centre and size. A size of zero hides the box. */
  set(i: number, x: number, y: number, z: number, w: number, h: number, d: number, color: Color, heat = 0) {
    this.mesh.setMatrixAt(i, matrix.makeScale(Math.max(w, 1e-4), Math.max(h, 1e-4), Math.max(d, 1e-4)).setPosition(x, y, z));
    scratch.copy(color);
    this.colors.setXYZ(i, scratch.r, scratch.g, scratch.b);
    this.heat.setX(i, heat);
  }

  commit() {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.colors.needsUpdate = true;
    this.heat.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.mesh.dispose();
  }
}
