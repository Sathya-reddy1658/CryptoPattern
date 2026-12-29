import { AdditiveBlending, BufferAttribute, BufferGeometry, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer } from "three";

/** Height of the surface at one place: slow swells, a climb to the right, and the hill and rings under the mouse. */
const HEIGHT = /* glsl */ `
  uniform float uTime, uHover, uSize;
  uniform vec2 uMouse;
  float heightAt(vec2 p, float t) {
    float h = sin(p.x * 0.5 + t * 0.5) * 0.5 + sin(p.y * 0.75 - t * 0.35 + p.x * 0.22) * 0.42;
    h += sin((p.x + p.y) * 1.7 + t * 0.9) * 0.09 + sin(p.x * 2.6 - t * 1.2) * sin(p.y * 2.1 + t * 0.7) * 0.1;
    h += p.x * 0.085;
    float d = distance(p, uMouse);
    return h + exp(-d * d * 0.22) * 1.25 * uHover + sin(d * 3.2 - t * 4.0) * exp(-d * 0.55) * 0.16 * uHover;
  }`;

const surfaceVertex = /* glsl */ `
  varying float vHeight, vDepth;
  ${HEIGHT}
  void main() {
    vec3 p = position;
    float h = heightAt(p.xz, uTime);
    p.y = h;
    vHeight = h;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vDepth = -view.z;
    gl_PointSize = (1.9 + smoothstep(-0.3, 1.6, h) * 3.4) * uSize * 9.0 / vDepth;
    gl_Position = projectionMatrix * view;
  }`;
const surfaceFragment = /* glsl */ `
  varying float vHeight, vDepth;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    vec3 c = mix(vec3(1.0, 0.32, 0.06), vec3(1.0, 0.8, 0.28), smoothstep(-0.5, 1.3, vHeight));
    c = mix(c, vec3(1.0, 0.97, 0.9), smoothstep(1.2, 2.2, vHeight));
    float a = smoothstep(0.5, 0.05, d) * (0.42 + smoothstep(-0.8, 1.4, vHeight) * 0.9);
    gl_FragColor = vec4(c, a * smoothstep(26.0, 7.0, vDepth) * smoothstep(1.5, 4.0, vDepth));
  }`;

/** The price line rides on the surface. A brighter point runs along it. */
const lineVertex = /* glsl */ `
  attribute float aPrice;
  varying float vX;
  ${HEIGHT}
  void main() {
    vec3 p = position;
    p.y = heightAt(p.xz, uTime) + 0.5 + aPrice * 1.6;
    vX = position.x;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    float head = smoothstep(0.35, 0.0, abs(position.x - (mod(uTime * 2.2, 34.0) - 17.0)));
    gl_PointSize = (7.5 + head * 16.0) * uSize * 9.0 / -view.z;
    gl_Position = projectionMatrix * view;
  }`;
const lineFragment = /* glsl */ `
  varying float vX;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(1.0, 0.9, 0.62, pow(smoothstep(0.5, 0.0, d), 1.6) * 0.9 * smoothstep(15.0, 9.0, abs(vX)));
  }`;

const ray = new Vector3();

/** A landscape of light points with a price line on it. Made-up shapes, not data. */
export class Surface {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(42, 1, 0.1, 80);
  private readonly uniforms = { uTime: { value: 0 }, uMouse: { value: new Vector2(99, 99) }, uHover: { value: 0 }, uSize: { value: 1 } };
  private readonly parts: Points<BufferGeometry, ShaderMaterial>[];
  private readonly eye = { x: 0, y: 0 };

  constructor(
    canvas: HTMLCanvasElement,
    private readonly light: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.parts = [this.points(this.grid(), surfaceVertex, surfaceFragment), this.points(this.line(), lineVertex, lineFragment)];
    this.scene.add(...this.parts);
  }

  private grid() {
    // A phone gets a quarter of the points. They are drawn a little larger, so the surface stays closed.
    const [nx, nz] = this.light ? [150, 75] : [300, 150];
    const at = new Float32Array(nx * nz * 3);
    for (let z = 0, k = 0; z < nz; z++)
      for (let x = 0; x < nx; x++, k += 3) {
        at[k] = (x / (nx - 1) - 0.5) * 34;
        at[k + 2] = (z / (nz - 1)) * -22 + 7;
      }
    return new BufferGeometry().setAttribute("position", new BufferAttribute(at, 3));
  }

  private line() {
    const n = this.light ? 700 : 1400;
    const [at, price] = [new Float32Array(n * 3), new Float32Array(n)];
    let [walk, seed] = [0, 11];
    for (let i = 0; i < 1400; i++) {
      seed = (seed * 16807) % 2147483647;
      walk = (walk + (seed / 2147483647 - 0.5) * 0.16) * 0.985;
      const k = Math.floor((i * n) / 1400);
      at[k * 3] = (i / 1399 - 0.5) * 30;
      at[k * 3 + 2] = 1.2;
      price[k] = walk;
    }
    return new BufferGeometry().setAttribute("position", new BufferAttribute(at, 3)).setAttribute("aPrice", new BufferAttribute(price, 1));
  }

  private points(shape: BufferGeometry, vertexShader: string, fragmentShader: string) {
    const made = new Points(shape, new ShaderMaterial({ uniforms: this.uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
    made.frustumCulled = false;
    return made;
  }

  resize(width: number, height: number, density: number) {
    this.renderer.setPixelRatio(density);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.uniforms.uSize.value = (height / 800) * density * (this.light ? 1.25 : 1);
  }

  /** Where the mouse is over the surface, from -1 to 1. */
  aim(x: number, y: number) {
    ray.set(x, y, 0.5).unproject(this.camera).sub(this.camera.position);
    const far = -this.camera.position.y / ray.y;
    if (far > 0) this.uniforms.uMouse.value.set(this.camera.position.x + ray.x * far, this.camera.position.z + ray.z * far);
  }

  /** One picture. `mouse` is where the eye should drift to, `hover` is 1 while a mouse is over the section. */
  draw(seconds: number, step: number, mouse: { x: number; y: number }, hover: number) {
    const [eye, u] = [this.eye, this.uniforms];
    // The same easing at 60 and at 120 pictures a second.
    const ease = (share: number) => 1 - Math.pow(1 - share, step * 60);
    eye.x += (mouse.x - eye.x) * ease(0.05);
    eye.y += (mouse.y - eye.y) * ease(0.05);
    u.uHover.value += (hover - u.uHover.value) * ease(0.06);
    u.uTime.value = seconds;
    this.camera.position.set(eye.x * 1.1, 3.1 - eye.y * 0.5, 10.5);
    this.camera.lookAt(eye.x * 0.3, 1.5, 0);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.parts.forEach((p) => {
      p.geometry.dispose();
      p.material.dispose();
    });
    this.renderer.dispose();
  }
}
