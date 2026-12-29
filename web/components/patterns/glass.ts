import { Color, CustomBlending, OneFactor, ShaderMaterial, type IUniform } from "three";

export const TONES = { up: new Color("#19f58c"), down: new Color("#ff2f55"), gold: new Color("#ffc53d"), room: new Color("#8f78ff"), grey: new Color("#8b8a98") };

/** Lit glass blocks: a bright rim, a soft window of light sliding over the faces, and a white-hot moment while they form. */
export const GLASS_FRAGMENT = /* glsl */ `
  varying vec3 vUnit, vSpan, vFace, vNormalW, vTint;
  varying float vHeat, vSeen, vShine;
  void main() {
    if (vSeen < 0.01) discard;
    vec3 gap = (0.5 - abs(vUnit)) * vSpan + abs(vFace) * 1e4;
    float edge = min(gap.x, min(gap.y, gap.z));
    float px = fwidth(edge) + 1e-4;
    float rim = 1.0 - smoothstep(px * 0.6, px * 2.0, edge);
    // On tiny boxes the rim would be all there is, so the colour would wash out.
    rim *= mix(0.25, 1.0, smoothstep(3.0, 13.0, min(vSpan.x, max(vSpan.y, 6.0))));
    vec3 n = normalize(vNormalW);
    float light = 0.3 + 0.7 * max(dot(n, normalize(vec3(-0.35, 0.8, 0.6))), 0.0);
    float window = smoothstep(0.42, 0.5, fract(vShine)) * smoothstep(0.62, 0.54, fract(vShine));
    float height = vUnit.y + 0.5;
    vec3 body = vTint * (0.2 + 0.72 * light * (0.55 + 0.45 * height));
    body += mix(vTint, vec3(1.0), 0.45) * (rim * (0.45 + 0.4 * light) + window * 0.16);
    // Light from inside: brightest along the middle of the candle.
    body += mix(vTint, vec3(1.0), 0.25) * 0.42 * pow(max(0.0, 1.0 - abs(vUnit.x) * 1.7), 2.0) * vFace.z;
    body = mix(body, vec3(1.0, 0.97, 0.9), clamp(vHeat, 0.0, 1.0) * 0.7);
    gl_FragColor = vec4(body * vSeen, vSeen);
    #include <colorspace_fragment>
  }`;

/** A soft glow around each block: one flat sheet behind it, brightest at its edge. `vSpan` is the block, `vPad` how far the glow reaches. */
export const GLOW_FRAGMENT = /* glsl */ `
  varying vec2 vPlace;
  varying vec3 vSpan, vTint;
  varying float vSeen, vPad;
  void main() {
    vec2 out2 = max(abs(vPlace) - vSpan.xy * 0.5, 0.0);
    float near = 1.0 - clamp(length(out2) / vPad, 0.0, 1.0);
    gl_FragColor = vec4(vTint, 1.0);
    #include <colorspace_fragment>
    // Added after the colours are final, so the light keeps the colour of its candle.
    gl_FragColor = vec4(gl_FragColor.rgb * near * near * 0.3 * vSeen, 0.0);
  }`;
/** Uses the same blocks and the same vertex shader, which lays each one flat and wider when GLOW is defined. */
export const glowMaterial = (vertexShader: string, uniforms: Record<string, IUniform>) =>
  new ShaderMaterial({ uniforms, vertexShader, fragmentShader: GLOW_FRAGMENT, defines: { GLOW: "" }, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor });
