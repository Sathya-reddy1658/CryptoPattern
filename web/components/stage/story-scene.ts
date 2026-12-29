import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, Mesh, PlaneGeometry, Points, ShaderMaterial, Vector3, type PerspectiveCamera } from "three";
import { seeded } from "@/lib/ui/random";
import { barX, breakout, clamp01, FLAG_AT, HITS, LEVELS, losing, POLE_AT, priceText, ramp, setup, smooth, storyAt, tipOf, winning, type Bar } from "@/lib/ui/trade";
import { DOWN, EMBER, GlowBoxes, GOLD, UP } from "./glow-candles";
import { LABELS, PARTS, stage, type Label, type Part } from "./stage-state";

const WIDTH = 0.66;
const WHITE = new Color("#fff3dd");
const BEAM_COLOR: Record<Label, Color> = { entry: WHITE, stop: DOWN, tp1: UP, tp2: UP, tp3: UP };
const PART_AT: Record<Part, [x: number, y: number]> = { pole: [barX(FLAG_AT - 4) - 1.2, 6.9], flag: [barX(FLAG_AT + 4), 10.1], breakout: [0, 11] };
const isUp = (b: Bar) => b.close >= b.open;

/** A flat strip of light. It grows from its left end. */
function beam(color: Color, length: number, thickness: number) {
  const plane = new PlaneGeometry(1, 1);
  plane.translate(0.5, 0, 0);
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: color.clone() }, uGrow: { value: 0 }, uPower: { value: 1 }, uTime: { value: 0 }, uFlow: { value: 0.2 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uGrow, uPower, uTime, uFlow; varying vec2 vUv;
      void main() {
        if (vUv.x > uGrow) discard;
        float across = abs(vUv.y - 0.5) * 2.0;
        float core = exp(-across * 26.0) * 1.7 + exp(-across * 5.0) * 0.28;
        float tip = exp(-(uGrow - vUv.x) * 24.0) * step(uGrow, 0.995) * 3.0;
        float flow = 1.0 - uFlow + uFlow * sin(vUv.x * 60.0 - uTime * 9.0);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), exp(-across * 60.0) * 0.5) * core * (flow + tip) * uPower * smoothstep(0.0, 0.03, vUv.x), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(plane, material);
  mesh.scale.set(length, thickness, 1);
  mesh.renderOrder = 3;
  return { mesh, u: material.uniforms };
}

/** Points whose place depends only on one number, so they fly out and back in with the scroll. */
function burst(color: Color, count: number, rand: () => number) {
  const way = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const tilt = rand() * 2 - 1;
    const flat = Math.sqrt(1 - tilt * tilt);
    way.set([Math.cos(angle) * flat, Math.sin(angle) * flat, tilt], i * 3);
    seed[i] = rand();
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(way, 3));
  shape.setAttribute("aSeed", new BufferAttribute(seed, 1));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: color.clone() }, uOut: { value: 0 }, uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uOut, uScale; varying float vFade;
      void main() {
        float far = 1.0 - pow(1.0 - uOut, 3.0);
        vec3 p = position * far * (1.2 + aSeed * 6.5);
        p.y -= uOut * uOut * 2.4;
        vFade = pow(1.0 - uOut, 1.4) * step(0.001, uOut);
        vec4 v = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = min(uScale * (0.05 + aSeed * 0.12) / -v.z, 40.0);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.95, 0.8), vFade * 0.5) * pow(max(0.0, 1.0 - d), 1.6) * vFade * 2.4, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const points = new Points(shape, material);
  points.frustumCulled = false;
  points.renderOrder = 4;
  return { points, u: material.uniforms };
}

/** "One signal, start to finish". Everything here is worked out from the scroll position alone. */
export class StoryScene {
  readonly group = new Group();
  private readonly bodies: GlowBoxes;
  private readonly dust: ShaderMaterial;
  private readonly flagLines = [beam(GOLD, 9.6, 0.9), beam(GOLD, 9.6, 0.9), beam(EMBER, 12, 1.1)];
  private readonly beams = Object.fromEntries(LABELS.map((k) => [k, beam(BEAM_COLOR[k], 22, 0.8)])) as Record<Label, ReturnType<typeof beam>>;
  private readonly bursts: Record<Exclude<Label, "entry">, ReturnType<typeof burst>>;
  private readonly tip = beam(WHITE, 1, 1);
  private readonly floor: ShaderMaterial;
  /** Without the glow passes, dust has to be bigger to read as light. */
  lightDust = false;
  private readonly spot = new Vector3();

  constructor(light: boolean) {
    const rand = seeded(9);
    this.bodies = new GlowBoxes((setup.length + 1 + winning.length + losing.length) * 2, [70, 170]);

    // Dust that gathers into the first candles.
    const count = light ? 5200 : 11000;
    const loose = new Float32Array(count * 3);
    const home = new Float32Array(count * 3);
    const tint = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const at = Math.floor(rand() * setup.length);
      const b = setup[at];
      const onWick = rand() < 0.16;
      const [lo, hi] = onWick ? [b.low, b.high] : [Math.min(b.open, b.close), Math.max(b.open, b.close)];
      const w = onWick ? 0.05 : WIDTH;
      home.set([barX(at) + (rand() - 0.5) * w, lo + rand() * (hi - lo), (rand() - 0.5) * w], i * 3);
      const turn = rand() * Math.PI * 2;
      const far = 3 + Math.pow(rand(), 0.6) * 24;
      loose.set([-8 + Math.cos(turn) * far, 6 + (rand() - 0.5) * 24 * (1 - far / 45), Math.sin(turn) * far * 0.8], i * 3);
      const c = rand() < 0.25 ? EMBER : isUp(b) ? UP : DOWN;
      tint.set([c.r, c.g, c.b], i * 3);
      seed[i] = rand();
    }
    const cloud = new BufferGeometry();
    cloud.setAttribute("position", new BufferAttribute(loose, 3));
    cloud.setAttribute("aHome", new BufferAttribute(home, 3));
    cloud.setAttribute("aTint", new BufferAttribute(tint, 3));
    cloud.setAttribute("aSeed", new BufferAttribute(seed, 1));
    this.dust = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uGather: { value: 0 }, uFade: { value: 1 }, uScale: { value: 1 }, uAppear: { value: 0 }, uAim: { value: new Vector3() }, uAspect: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aHome, aTint; attribute float aSeed;
        uniform float uTime, uGather, uScale, uAspect; uniform vec3 uAim; varying vec3 vTint; varying float vHot;
        void main() {
          float t = clamp(uGather * 1.6 - aSeed * 0.6, 0.0, 1.0);
          t = t * t * (3.0 - 2.0 * t);
          float a = uTime * (0.1 + 0.16 * aSeed);
          vec3 p = position - vec3(-8.0, 6.0, 0.0);
          p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
          p.y += sin(uTime * 1.3 + aSeed * 60.0) * 1.1 + sin(p.x * 0.6 + uTime) * 0.9;
          p += vec3(-8.0, 6.0, 0.0);
          // Curl in on the way home instead of flying straight.
          vec3 path = mix(p, aHome, t);
          float swirl = sin(t * 3.14159) * (1.5 + aSeed * 3.0);
          path += vec3(cos(aSeed * 40.0 + t * 7.0), sin(aSeed * 40.0 + t * 7.0), sin(aSeed * 25.0)) * swirl;
          vTint = mix(aTint, vec3(1.0, 0.8, 0.45), sin(t * 3.14159) * 0.7);
          vHot = 0.5 + 0.5 * sin(uTime * (2.0 + aSeed * 5.0) + aSeed * 70.0);
          vec4 v = modelViewMatrix * vec4(path, 1.0);
          gl_PointSize = clamp(uScale * mix(0.05 + 0.11 * aSeed * aSeed, 0.07, t) / -v.z, 1.0, 44.0);
          gl_Position = projectionMatrix * v;
          // Loose dust parts around the cursor or finger.
          vec2 away = (gl_Position.xy / gl_Position.w - uAim.xy) * vec2(uAspect, 1.0);
          float push = exp(-dot(away, away) * 12.0) * uAim.z * (1.0 - t);
          gl_Position.xy += normalize(away + 0.0001) * push * 0.34 * gl_Position.w / vec2(uAspect, 1.0);
          vHot += push * 2.0;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uFade, uAppear; varying vec3 vTint; varying float vHot;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vTint * pow(max(0.0, 1.0 - d), 1.5) * (0.6 + vHot) * uFade * uAppear, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const dust = new Points(cloud, this.dust);
    dust.frustumCulled = false;

    this.floor = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uSolid: { value: 0 } },
      vertexShader: `varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        uniform float uSolid; varying vec3 vWorld;
        void main() {
          vec2 g = abs(fract(vWorld.xy / 2.0 - 0.5) - 0.5) / fwidth(vWorld.xy / 2.0);
          float lines = 1.0 - min(min(g.x, g.y), 1.0);
          float fade = exp(-length(vWorld.xy - vec2(0.0, 8.0)) * 0.055);
          gl_FragColor = vec4(vec3(1.0, 0.5, 0.18) * lines * 0.17 * fade * uSolid, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const wall = new Mesh(new PlaneGeometry(160, 70), this.floor);
    wall.position.set(0, 8, -5);

    const spray = light ? 90 : 260;
    this.bursts = { tp1: burst(UP, spray, rand), tp2: burst(UP, spray, rand), tp3: burst(GOLD, spray * 2, rand), stop: burst(DOWN, spray, rand) };
    this.group.add(wall, dust, this.bodies.mesh, this.tip.mesh);
    for (const f of this.flagLines) this.group.add(f.mesh);
    for (const k of LABELS) this.group.add(this.beams[k].mesh);
    for (const b of Object.values(this.bursts)) this.group.add(b.points);

    this.tip.u.uFlow.value = 0;
    this.layLine(0, FLAG_AT, 9.35, setup.length - 1, 8.55);
    this.layLine(1, FLAG_AT, 8.05, setup.length - 1, 7.25);
    this.layLine(2, POLE_AT, 0.4, FLAG_AT - 1, 9.4);
    this.flagLines[2].mesh.position.x -= 0.9;
  }

  private layLine(i: number, fromBar: number, fromY: number, toBar: number, toY: number) {
    const { mesh } = this.flagLines[i];
    const [x, dx, dy] = [barX(fromBar) - 0.5, toBar - fromBar + 1, toY - fromY];
    mesh.position.set(x, fromY, 0.5);
    mesh.scale.x = Math.hypot(dx, dy);
    mesh.rotation.z = Math.atan2(dy, dx);
  }

  private candle(slot: number, b: Bar, x: number, grow: number, heat: number, dim = 1) {
    const color = isUp(b) ? UP : DOWN;
    const shade = dim === 1 ? color : color.clone().multiplyScalar(dim);
    const close = b.open + (b.close - b.open) * grow;
    const [lo, hi] = [Math.min(b.open, close), Math.max(b.open, close)];
    const size = grow > 0 ? WIDTH : 0;
    this.bodies.set(slot, x, (lo + hi) / 2, 0, size, Math.max(hi - lo, grow > 0 ? 0.06 : 0), size, shade, heat);
    const top = hi + (b.high - Math.max(b.open, b.close)) * grow;
    const bottom = lo - (Math.min(b.open, b.close) - b.low) * grow;
    this.bodies.set(slot + 1, x, (top + bottom) / 2, 0, grow > 0 ? 0.07 : 0, top - bottom, grow > 0 ? 0.07 : 0, shade, 0.4 + heat);
  }

  update(p: number, time: number, pixels: number, camera: PerspectiveCamera, width: number, height: number) {
    const s = storyAt(p);
    const gone = 1 - smooth(s.collapse);

    this.dust.uniforms.uTime.value = time;
    this.dust.uniforms.uGather.value = s.gather;
    this.dust.uniforms.uScale.value = pixels * (this.lightDust ? 1.9 : 1);
    this.dust.uniforms.uAim.value.set(stage.aim.x, -stage.aim.y, stage.touch);
    this.dust.uniforms.uAspect.value = width / height;
    this.dust.uniforms.uAppear.value = stage.enter;
    this.dust.uniforms.uFade.value = (1 - s.solid * 0.85) * (1 - ramp(p, 0.3, 0.36));
    this.floor.uniforms.uSolid.value = s.solid * gone;

    let slot = 0;
    setup.forEach((b, i) => {
      const grow = smooth(clamp01(s.solid * 1.9 - (i / setup.length) * 0.9));
      const inFlag = i >= FLAG_AT;
      const trace = s.lines > 0 && s.lines < 1 ? Math.max(0, 1 - Math.abs(s.lines * setup.length - i) / 2.5) : 0;
      this.candle(slot, b, barX(i), grow, trace + (inFlag ? s.lines * 0.15 * (1 - s.breakout) : 0));
      slot += 2;
    });
    this.candle(slot, breakout, 0, s.breakout, s.breakout * (1 - ramp(s.win + s.lose, 0, 3)) * 1.2);
    slot += 2;
    const run = (bars: Bar[], head: number) => {
      bars.forEach((b, i) => {
        this.candle(slot, b, i + 1, clamp01(head - i), Math.max(0, 1 - Math.abs(head - i - 0.6) / 1.6));
        slot += 2;
      });
    };
    run(winning, s.win);
    run(losing, s.lose);
    this.bodies.commit();
    this.bodies.mesh.visible = gone > 0.02;
    this.bodies.material.uniforms.uTime.value = time;
    this.bodies.material.uniforms.uGain.value = gone;

    this.flagLines.forEach((f, i) => {
      f.u.uGrow.value = smooth(clamp01(s.lines * 1.7 - (2 - i) * 0.35));
      f.u.uPower.value = (1 - ramp(p, 0.4, 0.46) * 0.75) * gone;
      f.u.uTime.value = time;
    });

    const place: Record<Label, number> = { ...LEVELS, stop: s.stop };
    LABELS.forEach((k, i) => {
      const b = this.beams[k];
      b.mesh.position.set(-0.4, place[k], 0.45);
      b.u.uGrow.value = smooth(clamp01(s.beams * 1.8 - i * 0.2));
      b.u.uTime.value = time;
      const reached = k !== "entry" && k !== "stop" && s.win >= HITS[k];
      const alarm = k === "stop" ? s.struck * (1 + Math.sin(time * 14) * 0.5) * 1.6 : 0;
      b.u.uPower.value = (reached ? 1.7 : 0.85) * (1 + alarm) * gone;
    });

    const tip = tipOf(s);
    const lit = s.breakout > 0 ? 1 : 0;
    this.tip.mesh.position.set(tip.x - 1.6, tip.y, 0.5);
    this.tip.mesh.scale.set(3.2, 0.5, 1);
    this.tip.u.uGrow.value = lit;
    this.tip.u.uPower.value = lit * 0.9 * gone;
    this.tip.u.uTime.value = time;

    for (const k of ["tp1", "tp2", "tp3"] as const) {
      const b = this.bursts[k];
      b.points.position.set(HITS[k], LEVELS[k], 0.6);
      b.u.uOut.value = clamp01((s.win - HITS[k] + 0.45) / (k === "tp3" ? 0.44 : 3.2)) * (k === "tp3" ? 0.55 : 1);
      b.u.uScale.value = pixels * (k === "tp3" ? 1.5 : 1.1);
    }
    this.bursts.stop.points.position.set(losing.length, LEVELS.stop, 0.6);
    this.bursts.stop.u.uOut.value = s.struck * 0.999;
    this.bursts.stop.u.uScale.value = pixels * 1.2;

    this.placeLabels(s, place, camera, width, height, gone);
  }

  /** Moves the price tags in the page onto the beams. */
  private placeLabels(s: ReturnType<typeof storyAt>, place: Record<Label, number>, camera: PerspectiveCamera, width: number, height: number, gone: number) {
    const right = width > height ? 0.93 : 0.97;
    const tags: { el: HTMLElement; y: number }[] = [];
    LABELS.forEach((k, i) => {
      const el = stage.labels[k];
      if (!el) return;
      // The stop tag covers the line it has moved to, so that line's own tag steps aside.
      const covered = k !== "stop" && Math.abs(place[k] - s.stop) < 1.1;
      const shown = smooth(clamp01(s.beams * 2.2 - 0.7 - i * 0.12)) * gone * (covered ? Math.max(0, Math.abs(place[k] - s.stop) - 0.4) / 0.7 : 1);
      el.style.opacity = shown.toFixed(3);
      if (shown === 0) return;
      if (k === "stop") {
        const { start, moved, hit } = stage.stopText;
        const text = s.struck > 0 ? hit : s.stop <= LEVELS.stop + 0.01 ? start : Math.abs(s.stop - LEVELS.entry) < 0.05 ? moved : `Stop ${priceText(s.stop)}`;
        if (el.textContent !== text) el.textContent = text;
      }
      // Where this beam crosses the right side of the screen: two points on it, then a straight line between them.
      const a = this.spot.set(0, place[k], 0.45).project(camera);
      const [ax, ay] = [a.x, a.y];
      const b = this.spot.set(9, place[k], 0.45).project(camera);
      const slope = Math.abs(b.x - ax) < 1e-4 ? 0 : (b.y - ay) / (b.x - ax);
      const y = ay + (right * 2 - 1 - ax) * slope;
      if (shown > 0.05) tags.push({ el, y: ((1 - y) / 2) * height });
      el.dataset.hit = String(k !== "entry" && (k === "stop" ? s.struck > 0 : s.win >= HITS[k]));
    });
    // Two lines seen from the side can cross at the edge of the screen. Their tags never sit on each other.
    tags.sort((a, b) => a.y - b.y);
    tags.forEach((t, i) => {
      if (i) t.y = Math.max(t.y, tags[i - 1].y + 34);
      t.el.style.transform = `translate3d(0, ${t.y.toFixed(1)}px, 0) translateY(-50%)`;
    });
    for (const k of PARTS) {
      const el = stage.parts[k];
      if (!el) continue;
      const shown = k === "breakout" ? s.breakout * (1 - ramp(s.beams, 0.3, 0.9)) : smooth(clamp01(s.lines * 2 - (k === "flag" ? 0.9 : 0.1))) * (1 - ramp(s.breakout, 0, 0.12)) * (1 - ramp(stage.story, 0.283, 0.297));
      el.style.opacity = shown.toFixed(3);
      if (shown === 0) continue;
      const v = this.spot.set(...PART_AT[k], 0.4).project(camera);
      el.style.transform = `translate3d(${(((v.x + 1) / 2) * width).toFixed(1)}px, ${(((1 - v.y) / 2) * height).toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  dispose() {
    this.bodies.dispose();
    this.group.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) {
        o.geometry.dispose();
        (o.material as ShaderMaterial).dispose();
      }
    });
  }
}
