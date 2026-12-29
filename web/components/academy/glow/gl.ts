/**
 * A very small 3D engine: glass boxes with burning edges, a sky, and nothing else. A few KB instead of a 3D library.
 * Boxes are uploaded once. Growing, dropping, fog and embers happen on the graphics chip, so scrolling costs almost nothing.
 */
export type Vec3 = [number, number, number];
export type Mat4 = Float32Array;

export const rgb = (hex: string): Vec3 => {
  const n = parseInt(hex.slice(1), 16);
  // To linear light, where glows add up properly.
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2) as Vec3;
};
export const INK = { up: rgb("#19f58c"), down: rgb("#ff2f55"), gold: rgb("#ffc53d"), room: rgb("#ff7a2a"), plain: rgb("#f6f1e8"), dim: rgb("#59607a") };

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

function multiply(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
export interface Camera {
  eye: Vec3;
  at: Vec3;
  fov: number;
  /** Moves the picture sideways and up on the screen, as a share of half its size, to leave room for words. */
  shift?: [number, number];
}
export function viewOf({ eye, at, fov, shift = [0, 0] }: Camera, aspect: number): { view: Mat4; both: Mat4 } {
  let z: Vec3 = [eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]];
  const unit = (v: Vec3): Vec3 => {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  z = unit(z);
  const x = unit(cross([0, 1, 0], z));
  const y = cross(z, x);
  const view = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  const f = 1 / Math.tan((fov * Math.PI) / 360);
  const [near, far] = [0.1, 400];
  const lens = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
  return { view, both: multiply(lens, view) };
}
/** Where a point lands on the screen: 0 to 1 from the left and the top. `front` is false behind the camera. */
export function project(m: Mat4, [x, y, z]: Vec3) {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * 0.5 + 0.5, y: 0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5, front: w > 0.1, w };
}

const HEAD = "#version 300 es\nprecision highp float;\n";
const SHARED = /* glsl */ `
  layout(location=1) in vec3 iPos; layout(location=2) in vec3 iSize; layout(location=3) in vec3 iColor;
  layout(location=4) in vec3 iMore; // heat, when it appears, turn
  uniform mat4 uBoth, uView; uniform float uHead, uDrop, uGhost, uTime, uHot, uNear; uniform vec2 uSpin; uniform vec3 uPivot;
  float grown() { float t = clamp(uHead - iMore.y, 0.0, 1.0); return 1.0 - pow(1.0 - t, 3.0); }
  vec3 spin(vec3 p) {
    p -= uPivot;
    float c = cos(uSpin.y), s = sin(uSpin.y); p = vec3(c*p.x + s*p.z, p.y, c*p.z - s*p.x);
    c = cos(uSpin.x); s = sin(uSpin.x); p = vec3(p.x, c*p.y - s*p.z, s*p.y + c*p.z);
    return p + uPivot;
  }`;
const BOX_V =
  HEAD +
  "layout(location=0) in vec3 aCorner;" +
  SHARED +
  /* glsl */ `
  out vec3 vPos, vSize, vColor, vFace; out float vHeat, vDepth, vSeed, vGhost;
  void main() {
    float g = grown(); vGhost = (1.0 - g) * uGhost;
    float full = max(g, uGhost > 0.0 ? 1.0 : 0.0);
    vec3 size = iSize * full;
    int f = gl_VertexID / 6; vFace = f < 2 ? vec3(1,0,0) : f < 4 ? vec3(0,1,0) : vec3(0,0,1);
    vSize = size; vPos = aCorner * size; vColor = iColor;
    vSeed = fract(iPos.x * 0.37 + iPos.z * 0.73 + iPos.y * 0.11);
    float fresh = step(0.001, g) * step(g, 0.999);
    vHeat = iMore.x + fresh * 1.2 + uHot * step(abs(iMore.y - uHead + 0.5), 0.5);
    float c = cos(iMore.z), s = sin(iMore.z);
    vec3 p = vec3(c*vPos.x + s*vPos.z, vPos.y, c*vPos.z - s*vPos.x) + iPos + vec3(0.0, (1.0 - g) * uDrop * (1.0 - uGhost), 0.0);
    vec4 world = vec4(spin(p), 1.0);
    vDepth = -(uView * world).z;
    gl_Position = uBoth * world;
    if (full <= 0.0 || (uNear > 0.0 && -(uView * vec4(spin(iPos), 1.0)).z < uNear)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const BOX_F =
  HEAD +
  /* glsl */ `
  in vec3 vPos, vSize, vColor, vFace; in float vHeat, vDepth, vSeed, vGhost; out vec4 o;
  uniform float uTime, uGain; uniform vec2 uFog;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
  void main() {
    vec3 gap = vSize * 0.5 - abs(vPos) + vFace * 1000.0;
    float edge = max(0.0, min(gap.x, min(gap.y, gap.z)));
    float pixel = fwidth(edge) + 0.0001;
    float line = 1.0 - smoothstep(0.0, max(0.045, pixel * 1.6), edge);
    vec2 q = vec2(vPos.x + vPos.z, vPos.y - uTime * 0.5) * 1.7 + vSeed * 50.0;
    float ember = noise(q) * noise(q * 2.3 + 7.0);
    float height = vPos.y / max(vSize.y, 0.001) + 0.5;
    float heat = max(0.0, vHeat);
    float body = 0.035 + 0.11 * height * height + ember * ember * (0.2 + heat * 1.2) + vFace.y * 0.13 + vFace.x * 0.02;
    vec3 c = vColor * (body + exp(-edge * 5.0) * 0.3 + heat * 0.2);
    c += mix(vColor, vec3(1.0), 0.3) * line * (0.95 + heat * 1.3) * (1.0 + min(0.0, vHeat));
    c *= uGain;
    float seen = (1.0 - smoothstep(uFog.x, uFog.y, vDepth)) * mix(1.0, 0.16, step(0.5, vGhost) * vGhost);
    c = pow(c / (1.0 + max(0.0, max(c.r, max(c.g, c.b)) - 0.9) * 0.55), vec3(1.0 / 2.2));
    o = vec4(min(c, 1.0) * seen, seen);
  }`;
const AURA_V =
  HEAD +
  SHARED +
  /* glsl */ `
  uniform float uAura; out vec2 vAt, vHalf; out vec3 vColor; out float vPower;
  void main() {
    float g = grown(); vec2 corner = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0;
    vec3 middle = spin(iPos); vec4 v = uView * vec4(middle, 1.0);
    vHalf = vec2(max(iSize.x, iSize.z * 0.6), iSize.y) * 0.5 * g; float pad = 1.5;
    vAt = corner * (vHalf + pad); v.xy += vAt;
    vColor = iColor; vPower = min(1.0, iSize.y * max(iSize.x, iSize.z) * 1.6) * g * (0.1 + max(0.0, iMore.x) * 0.34) * uAura;
    // Lens from both = lens * view, applied to a point already in view space.
    gl_Position = uLens * v;
    if (vPower <= 0.012 || (uNear > 0.0 && -v.z < uNear)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vPower *= 1.0 - smoothstep(uFogA.x, uFogA.y, -v.z);
  }`.replace("uniform float uAura;", "uniform float uAura; uniform mat4 uLens; uniform vec2 uFogA;");
const AURA_F =
  HEAD +
  /* glsl */ `
  in vec2 vAt, vHalf; in vec3 vColor; in float vPower; out vec4 o;
  void main() { vec2 d = max(abs(vAt) - vHalf, 0.0); float a = pow(max(0.0, 1.0 - length(d) / 1.5), 2.6) * vPower; o = vec4(pow(vColor, vec3(0.5)) * a, 0.0); }`;
const SKY_V = HEAD + "out vec2 vAt; void main() { vAt = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0; gl_Position = vec4(vAt, 0.999, 1.0); }";
const SKY_F =
  HEAD +
  /* glsl */ `
  in vec2 vAt; out vec4 o; uniform vec3 uTop, uMid, uLow; uniform vec4 uSun; uniform float uStars, uTime, uAspect, uHorizon; uniform vec2 uLook;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    float y = vAt.y - uHorizon;
    vec3 c = mix(uLow, uMid, smoothstep(-0.05, 0.75, abs(y) * (y < 0.0 ? 1.7 : 1.0)));
    c = mix(c, uTop, smoothstep(0.45, 1.5, abs(y)));
    vec2 p = vec2(vAt.x * uAspect, vAt.y);
    float d = length(p - vec2(uSun.x * uAspect, uSun.y));
    c += uSun.w * (vec3(1.0, 0.6, 0.18) * exp(-d * 2.4) * 0.32 + vec3(1.0, 0.86, 0.55) * smoothstep(uSun.z, uSun.z - 0.02, d) * 0.9);
    vec2 g = p * 26.0 + uLook; vec2 cell = floor(g); float h = hash(cell);
    float star = step(0.93, h) * smoothstep(0.16, 0.0, length(fract(g) - 0.5 - (vec2(hash(cell + 3.0), hash(cell + 9.0)) - 0.5) * 0.6));
    c += star * uStars * (0.55 + 0.45 * sin(uTime * (1.0 + h * 2.0) + h * 90.0)) * smoothstep(-0.1, 0.5, y);
    c += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
    o = vec4(pow(c, vec3(0.62)), 1.0);
  }`;

const STRIDE = 12;
/** Boxes, kept as plain numbers until they are sent to the graphics chip. */
export class Boxes {
  data: Float32Array;
  count = 0;
  dirty = true;
  constructor(room = 256) {
    this.data = new Float32Array(room * STRIDE);
  }
  set(i: number, pos: Vec3, size: Vec3, color: Vec3, heat = 0, at = -1, turn = 0) {
    if ((i + 1) * STRIDE > this.data.length) {
      const more = new Float32Array(Math.max(this.data.length * 2, (i + 1) * STRIDE));
      more.set(this.data);
      this.data = more;
    }
    this.data.set([...pos, ...size, ...color, heat, at, turn], i * STRIDE);
    this.count = Math.max(this.count, i + 1);
    this.dirty = true;
  }
  add(pos: Vec3, size: Vec3, color: Vec3, heat = 0, at = -1, turn = 0) {
    this.set(this.count, pos, size, color, heat, at, turn);
    return this.count - 1;
  }
  heat(i: number, v: number) {
    if (this.data[i * STRIDE + 9] === v) return;
    this.data[i * STRIDE + 9] = v;
    this.dirty = true;
  }
  tint(i: number, c: Vec3) {
    this.data.set(c, i * STRIDE + 6);
    this.dirty = true;
  }
}

export interface Shot {
  camera: Camera;
  time: number;
  /** How far the build has come. A box appears when this passes its `at`. */
  head?: number;
  drop?: number;
  /** 1 leaves boxes that have not appeared yet faintly visible. */
  ghost?: number;
  fog?: [number, number];
  /** Boxes closer to the camera than this are left out. */
  near?: number;
  gain?: number;
  aura?: number;
  spin?: [number, number];
  pivot?: Vec3;
  sky?: { top: Vec3; mid: Vec3; low: Vec3; stars: number; horizon: number; look?: [number, number]; sun?: [number, number, number, number] };
}
interface Program {
  id: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
}
export class Glow {
  private readonly gl: WebGL2RenderingContext;
  private readonly box: Program;
  private readonly aura: Program;
  private readonly sky: Program;
  private readonly vao: WebGLVertexArrayObject;
  private readonly buffer: WebGLBuffer;
  private sent: Boxes | null = null;
  lost = false;
  both: Mat4 = new Float32Array(16);

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) throw new Error("No WebGL");
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", () => (this.lost = true));
    const make = (v: string, f: string): Program => {
      const id = gl.createProgram();
      for (const [type, code] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, code);
        gl.compileShader(s);
        gl.attachShader(id, s);
      }
      gl.linkProgram(id);
      if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(id) ?? "shader");
      const known = new Map<string, WebGLUniformLocation | null>();
      return {
        id,
        at: (name) => {
          if (!known.has(name)) known.set(name, gl.getUniformLocation(id, name));
          return known.get(name)!;
        },
      };
    };
    this.box = make(BOX_V, BOX_F);
    this.aura = make(AURA_V, AURA_F);
    this.sky = make(SKY_V, SKY_F);
    // Two triangles for each of the six sides: x, y, z.
    const corners: number[] = [];
    for (let axis = 0; axis < 3; axis++)
      for (const side of [-0.5, 0.5])
        for (const [u, v] of side > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) {
          const p = [0, 0, 0];
          p[axis] = side;
          p[(axis + 1) % 3] = u / 2;
          p[(axis + 2) % 3] = v / 2;
          corners.push(...p);
        }
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, 3, gl.FLOAT, false, STRIDE * 4, i * 12);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Matches the drawing size to the box on the page. */
  fit(width: number, height: number, most = 1.75) {
    const scale = Math.min(devicePixelRatio || 1, most);
    const [w, h] = [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
    if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
  }

  draw(boxes: Boxes, shot: Shot) {
    const { gl } = this;
    if (this.lost) return;
    const { width, height } = this.canvas;
    const aspect = width / height;
    const { view, both } = viewOf(shot.camera, aspect);
    this.both = both;
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(this.vao);
    if (shot.sky) {
      const s = shot.sky;
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(this.sky.id);
      gl.uniform3fv(this.sky.at("uTop"), s.top);
      gl.uniform3fv(this.sky.at("uMid"), s.mid);
      gl.uniform3fv(this.sky.at("uLow"), s.low);
      gl.uniform4fv(this.sky.at("uSun"), s.sun ?? [0, 0, 0, 0]);
      gl.uniform2fv(this.sky.at("uLook"), s.look ?? [0, 0]);
      gl.uniform1f(this.sky.at("uStars"), s.stars);
      gl.uniform1f(this.sky.at("uTime"), shot.time);
      gl.uniform1f(this.sky.at("uAspect"), aspect);
      gl.uniform1f(this.sky.at("uHorizon"), s.horizon);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (boxes.dirty || this.sent !== boxes) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, boxes.data.subarray(0, boxes.count * STRIDE), gl.DYNAMIC_DRAW);
      boxes.dirty = false;
      this.sent = boxes;
    }
    const fog = shot.fog ?? [400, 500];
    const common = (p: Program) => {
      gl.useProgram(p.id);
      gl.uniformMatrix4fv(p.at("uBoth"), false, both);
      gl.uniformMatrix4fv(p.at("uView"), false, view);
      gl.uniform1f(p.at("uHead"), shot.head ?? 1e6);
      gl.uniform1f(p.at("uDrop"), shot.drop ?? 2.4);
      gl.uniform1f(p.at("uGhost"), shot.ghost ?? 0);
      gl.uniform1f(p.at("uNear"), shot.near ?? 0);
      gl.uniform2fv(p.at("uSpin"), shot.spin ?? [0, 0]);
      gl.uniform3fv(p.at("uPivot"), shot.pivot ?? [0, 0, 0]);
    };
    gl.enable(gl.DEPTH_TEST);
    common(this.box);
    gl.uniform1f(this.box.at("uTime"), shot.time);
    gl.uniform1f(this.box.at("uGain"), shot.gain ?? 1);
    gl.uniform2fv(this.box.at("uFog"), fog);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, boxes.count);
    if (shot.aura) {
      gl.depthMask(false);
      gl.blendFunc(gl.ONE, gl.ONE);
      common(this.aura);
      const [sx, sy] = shot.camera.shift ?? [0, 0];
      const f = 1 / Math.tan((shot.camera.fov * Math.PI) / 360);
      gl.uniformMatrix4fv(this.aura.at("uLens"), false, new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -sx, -sy, -1.0005, -1, 0, 0, -0.20005, 0]));
      gl.uniform1f(this.aura.at("uAura"), shot.aura);
      gl.uniform2fv(this.aura.at("uFogA"), fog);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, boxes.count);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  dispose() {
    this.lost = true;
    for (const p of [this.box, this.aura, this.sky]) this.gl.deleteProgram(p.id);
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteVertexArray(this.vao);
  }
}
