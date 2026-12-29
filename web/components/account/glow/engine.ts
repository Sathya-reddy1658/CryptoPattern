/**
 * A very small 3D engine for one thing: glowing candles on a dark floor.
 * The account pages use it in place of three.js, which would weigh more than the rest of the page together.
 */
export type Rgb = readonly [number, number, number];
export const FIRE: Rgb = [1, 0.46, 0.13];
export const GOLD: Rgb = [1, 0.77, 0.24];
export const UP: Rgb = [0.1, 0.96, 0.55];
export const DOWN: Rgb = [1, 0.2, 0.34];
export const GLASS: Rgb = [0.66, 0.7, 0.92];

/** x, y, z of the middle; width, height, depth; colour; heat (glow, 0 to 2); fill (lit from the bottom, 0 to 1). */
const STRIDE = 11;

const HEAD = `#version 300 es
precision highp float;
uniform mat4 uView;
uniform vec4 uMix;   // time, mirror (1 or -1), aspect, gain
uniform vec3 uGlow;  // colour of the light at the end of the floor
`;
const BOX_VERTEX = `${HEAD}
layout(location=0) in vec3 aAt; layout(location=1) in vec3 aSize; layout(location=2) in vec3 aColor; layout(location=3) in vec2 aHeat;
out vec3 vPos, vSize, vColor, vNormal; out vec2 vHeat; out float vDepth, vY;
const vec3 N[6] = vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
const vec2 C[6] = vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
void main() {
  vec3 n = N[gl_VertexID / 6]; vec2 c = C[gl_VertexID % 6];
  vec3 u = n.yzx, v = n.zxy;
  vec3 p = (n + u * c.x + v * c.y) * 0.5;
  vPos = p * aSize; vSize = aSize; vColor = aColor; vHeat = aHeat; vNormal = abs(n);
  vec3 w = aAt + vPos; vY = w.y; w.y *= uMix.y;
  gl_Position = uView * vec4(w, 1.0); vDepth = gl_Position.w;
}`;
const BOX_FRAGMENT = `${HEAD}
in vec3 vPos, vSize, vColor, vNormal; in vec2 vHeat; in float vDepth, vY; out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main() {
  vec3 gap = vSize * 0.5 - abs(vPos) + vNormal * 1000.0;
  float edge = max(0.0, min(gap.x, min(gap.y, gap.z)));
  float px = fwidth(edge) + 1e-4;
  float line = 1.0 - smoothstep(0.0, max(0.022, px * 1.5), edge);
  float h = vPos.y / vSize.y + 0.5;
  // The part below the fill burns, the part above is dark glass.
  float lit = 1.0 - smoothstep(vHeat.y - 0.012, vHeat.y + 0.012, h);
  float brim = lit * exp(-abs(vHeat.y - h) * vSize.y * 9.0) * step(0.001, vHeat.y) * step(vHeat.y, 0.999);
  float ember = noise(vec2(vPos.x + vPos.z, vPos.y - uMix.x * 0.45) * 2.6 + vSize.y * 17.0);
  float shade = 0.62 + vNormal.y * 0.5 + vNormal.z * 0.2;
  vec3 base = vColor * lit * shade * (0.2 + 0.34 * h + ember * ember * (0.3 + vHeat.x * 0.7));
  vec3 glass = vColor * (0.05 + 0.05 * h + vHeat.x * (0.14 + 0.5 * exp(-edge * 7.0))) * shade;
  vec3 c = mix(glass, base + vColor * vHeat.x * 0.22, lit);
  c += mix(vColor, vec3(1.0), 0.3 * lit) * line * (0.3 + lit * 0.75 + vHeat.x * 0.8);
  c += (vColor + 0.4) * brim * 0.9;
  float fog = smoothstep(16.0, 62.0, vDepth);
  c = mix(c, vec3(0.02, 0.024, 0.04) + uGlow * 0.1, fog);
  // Empty glass can be seen through.
  float alpha = uMix.w * mix(clamp(0.42 + line, 0.0, 1.0), 1.0, lit);
  if (uMix.y < 0.0) { if (vY < 0.0) discard; alpha *= 0.26 * exp(-vY * 0.42); }
  color = vec4(c, alpha);
}`;
/** A soft light around every hot candle. Cheaper than real bloom, and phones can afford it. */
const HALO_VERTEX = `${HEAD}
layout(location=0) in vec3 aAt; layout(location=1) in vec3 aSize; layout(location=2) in vec3 aColor; layout(location=3) in vec2 aHeat;
out vec2 vAt; out vec3 vColor;
const vec2 C[6] = vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
void main() {
  vAt = C[gl_VertexID];
  float heat = aHeat.x * step(0.12, aSize.x);
  vColor = aColor * heat * uMix.w;
  float tall = aSize.y * 0.5 * max(aHeat.y, 0.15);
  vec4 p = uView * vec4(aAt.x, aAt.y - aSize.y * 0.5 + tall, aAt.z, 1.0);
  vec4 q = uView * vec4(aAt.x, aAt.y - aSize.y * 0.5 + tall + 1.0, aAt.z, 1.0);
  float unit = abs(q.y / q.w - p.y / p.w) * p.w;
  p.xy += vAt * vec2((aSize.x * 0.5 + 1.5) / uMix.z, tall + 1.5) * unit * step(0.05, heat);
  gl_Position = p;
}`;
const HALO_FRAGMENT = `${HEAD}
in vec2 vAt; in vec3 vColor; out vec4 color;
void main() { float d = max(0.0, 1.0 - length(vAt)); color = vec4(vColor * d * d * 0.42, 0.0); }`;
/** The room: a light on the horizon, and a floor of price lines. */
const ROOM_VERTEX = `${HEAD}
uniform mat4 uBack; out vec3 vRay;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0;
  gl_Position = vec4(p, 0.9999, 1.0); vec4 a = uBack * vec4(p, -1.0, 1.0), b = uBack * vec4(p, 1.0, 1.0); vRay = b.xyz / b.w - a.xyz / a.w; }`;
const ROOM_FRAGMENT = `${HEAD}
uniform vec3 uEye; uniform vec3 uSun; in vec3 vRay; out vec4 color;
float grid(vec2 p) { vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p); return 1.0 - min(min(g.x, g.y), 1.0); }
void main() {
  vec3 r = normalize(vRay);
  vec2 s = vec2(r.x / max(0.2, -r.z) - uSun.x, (r.y - uSun.y) * 1.7);
  float d = length(s);
  vec3 c = vec3(0.0196, 0.0235, 0.039);
  c += uGlow * (exp(-d * 2.6) * 0.42 + exp(-d * 9.0) * 0.6) * uSun.z;
  c += uGlow * exp(-abs(r.y) * 26.0) * 0.16;
  if (r.y < -0.002) {
    vec3 at = uEye + r * (-uEye.y / r.y);
    float far = length(at - uEye);
    c = c * 0.45 + uGlow * grid(at.xz / 1.5) * 0.24 * exp(-far * 0.055) + uGlow * exp(-abs(s.x) * 5.0) * exp(r.y * 5.0) * 0.12 * uSun.z;
  }
  color = vec4(c, 1.0);
}`;
const SPARK_VERTEX = `${HEAD}
uniform float uDots; out float vGlow;
float r(float n) { return fract(sin(n * 91.17) * 47453.23); }
void main() {
  float i = float(gl_VertexID);
  vec3 p = vec3((r(i) - 0.5) * 24.0, mod(r(i + 7.0) * 11.0 + uMix.x * (0.18 + r(i + 3.0) * 0.4), 11.0), -r(i + 11.0) * 22.0 + 5.0);
  p.x += sin(uMix.x * 0.5 + i) * 0.4;
  gl_Position = uView * vec4(p, 1.0);
  vGlow = (0.35 + 0.65 * sin(uMix.x * 2.0 + i * 5.0)) * smoothstep(0.8, 4.0, gl_Position.w) * smoothstep(11.0, 7.0, p.y);
  gl_PointSize = min(uDots * (0.5 + r(i + 5.0)) / gl_Position.w, 14.0);
}`;
const SPARK_FRAGMENT = `${HEAD}
in float vGlow; out vec4 color;
void main() { float d = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0); color = vec4(mix(uGlow, vec3(1.0, 0.85, 0.5), 0.5) * d * d * max(vGlow, 0.0) * uMix.w, 0.0); }`;

type Mat = Float32Array;
function multiply(a: Mat, b: Mat): Mat {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
const unit = (v: number[]) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export class Glow {
  private readonly gl: WebGL2RenderingContext;
  private readonly programs: Record<"box" | "halo" | "room" | "spark", { id: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }>;
  private readonly store: Float32Array;
  private readonly buffer: WebGLBuffer;
  private readonly cloth: WebGLVertexArrayObject;
  private readonly bare: WebGLVertexArrayObject;
  private view: Mat = new Float32Array(16);
  private back: Mat = new Float32Array(16);
  private eye = [0, 0, 0];
  private count = 0;
  width = 1;
  height = 1;
  /** Light on the horizon: colour, sideways and upwards place, strength. */
  light: Rgb = FIRE;
  sun = [0, 0.02, 1];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly max: number,
    private readonly sparks: number,
  ) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
    if (!gl) throw new Error("No WebGL");
    this.gl = gl;
    const make = (vertex: string, fragment: string) => {
      const id = gl.createProgram();
      for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const s = gl.createShader(kind)!;
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
        gl.attachShader(id, s);
      }
      gl.linkProgram(id);
      const known = new Map<string, WebGLUniformLocation | null>();
      return { id, at: (name: string) => known.get(name) ?? (known.set(name, gl.getUniformLocation(id, name)), known.get(name)!) };
    };
    this.programs = { box: make(BOX_VERTEX, BOX_FRAGMENT), halo: make(HALO_VERTEX, HALO_FRAGMENT), room: make(ROOM_VERTEX, ROOM_FRAGMENT), spark: make(SPARK_VERTEX, SPARK_FRAGMENT) };
    this.store = new Float32Array(max * STRIDE);
    this.buffer = gl.createBuffer();
    this.bare = gl.createVertexArray();
    this.cloth = gl.createVertexArray();
    gl.bindVertexArray(this.cloth);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.store.byteLength, gl.DYNAMIC_DRAW);
    [[3, 0], [3, 3], [3, 6], [2, 9]].forEach(([size, from], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, from * 4);
      gl.vertexAttribDivisor(i, 1);
    });
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.depthFunc(gl.LEQUAL);
  }

  resize(width: number, height: number, density: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.canvas.width = Math.round(this.width * density);
    this.canvas.height = Math.round(this.height * density);
  }

  /** `shift` moves the middle of the picture, as a share of the canvas: 0.2 puts it a fifth to the right. */
  look(eye: number[], to: number[], fov: number, shift: [number, number] = [0, 0]) {
    const aspect = this.width / this.height;
    const f = 1 / Math.tan((fov * Math.PI) / 360);
    const z = unit([eye[0] - to[0], eye[1] - to[1], eye[2] - to[2]]);
    const x = unit(cross([0, 1, 0], z));
    const y = cross(z, x);
    const near = 0.1;
    const far = 120;
    const lens = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -shift[0] * 2, shift[1] * 2, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
    const turn = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
    this.view = multiply(lens, turn);
    // The way back from the screen to the room: undo the turn, then the lens.
    const unturn = new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, eye[0], eye[1], eye[2], 1]);
    const a = lens[10];
    const b = lens[14];
    const unlens = new Float32Array([aspect / f, 0, 0, 0, 0, 1 / f, 0, 0, 0, 0, 0, 1 / b, (lens[8] * aspect) / f, lens[9] / f, -1, a / b]);
    this.back = multiply(unturn, unlens);
    this.eye = eye;
  }

  begin() {
    this.count = 0;
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, c: Rgb, heat: number, fill: number) {
    if (this.count >= this.max || h < 1e-3) return;
    this.store.set([x, y, z, w, h, d, c[0], c[1], c[2], heat, fill], this.count++ * STRIDE);
  }

  /** A candle standing on `y`: a body, and a wick through it. */
  candle(x: number, y: number, z: number, wide: number, tall: number, wick: number, c: Rgb, heat: number, fill = 1) {
    if (wick > 0) this.box(x, y + tall / 2, z, wide * 0.1, tall + wick * 2, wide * 0.1, c, heat * 0.5, fill > 0.99 ? 1 : 0);
    this.box(x, y + tall / 2, z, wide, tall, wide, c, heat, fill);
  }

  /** Where a point of the room is on the canvas, in pixels. */
  spot(x: number, y: number, z: number): { x: number; y: number; far: number } {
    const m = this.view;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return { x: (((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * 0.5 + 0.5) * this.width, y: (0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5) * this.height, far: w };
  }

  end(time: number, gain = 1) {
    const { gl, programs: p } = this;
    const bind = (one: (typeof p)["box"], mirror: number) => {
      gl.useProgram(one.id);
      gl.uniformMatrix4fv(one.at("uView"), false, this.view);
      gl.uniform4f(one.at("uMix"), time, mirror, this.width / this.height, gain);
      gl.uniform3f(one.at("uGlow"), ...this.light);
    };
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);

    bind(p.room, 1);
    gl.uniformMatrix4fv(p.room.at("uBack"), false, this.back);
    gl.uniform3f(p.room.at("uEye"), this.eye[0], this.eye[1], this.eye[2]);
    gl.uniform3f(p.room.at("uSun"), this.sun[0], this.sun[1], this.sun[2]);
    gl.bindVertexArray(this.bare);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.cloth);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.store, 0, this.count * STRIDE);
    bind(p.box, -1);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.count);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    bind(p.box, 1);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.count);

    gl.depthMask(false);
    gl.blendFunc(gl.ONE, gl.ONE);
    bind(p.halo, 1);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.count);
    if (this.sparks) {
      bind(p.spark, 1);
      gl.uniform1f(p.spark.at("uDots"), this.canvas.height * 0.05);
      gl.bindVertexArray(this.bare);
      gl.drawArrays(gl.POINTS, 0, this.sparks);
    }
    gl.depthMask(true);
  }
}

export interface Frame {
  /** Seconds since the scene began. Stands still when motion is off. */
  time: number;
  /** Seconds since the last frame. */
  dt: number;
  /** Motion is off: be where you are going, at once. */
  still: boolean;
  /** The pointer, -1 to 1. */
  aim: { x: number; y: number };
  /** Moves the label with this name to a point of the room. Hides it when `show` is false. */
  pin(name: string, x: number, y: number, z: number, show?: boolean): void;
}

export interface Scene<I> {
  set(input: I): void;
  frame(glow: Glow, frame: Frame): void;
  /** The thing under the pointer, if the scene has things to point at. */
  pick?(glow: Glow, x: number, y: number): string | null;
}

/** Part of the way there, the same on fast and slow screens. */
export const ease = (from: number, to: number, speed: number, f: Frame) => (f.still ? to : from + (to - from) * (1 - Math.exp(-speed * f.dt)));
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
