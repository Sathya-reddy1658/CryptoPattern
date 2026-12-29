/**
 * Coloured rangoli powder on a canvas.
 *
 * Everything is drawn once and left alone: there is no running animation loop
 * after the powder has landed, so it costs nothing while someone is reading.
 */
export type Ctx = CanvasRenderingContext2D;
export type Rand = () => number;

/** Rough bell curve from -1 to 1. */
export const bell = (r: Rand) => (r() + r() + r() - 1.5) / 1.5;

/** Lighter and darker grains of one powder. */
export function shades(color: string): string[] {
  return [
    color,
    color,
    `color-mix(in srgb, ${color} 80%, white)`,
    `color-mix(in srgb, ${color} 84%, black)`,
  ];
}

function grains(ctx: Ctx, tones: string[], count: number, r: Rand, place: () => [number, number], max = 1.9) {
  // One fillStyle change per tone keeps this fast on slow phones.
  const each = Math.ceil(count / tones.length);
  for (const tone of tones) {
    ctx.fillStyle = tone;
    for (let i = 0; i < each; i++) {
      const [x, y] = place();
      const s = 0.6 + r() * max;
      ctx.fillRect(x, y, s, s);
    }
  }
}

/** A filled block of powder with a soft, uneven edge and a little spill. */
export function powderRect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, r: Rand) {
  const tones = shades(color);
  const inset = Math.min(1.5, w * 0.1);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = color;
  ctx.fillRect(x + inset, y + inset, Math.max(0, w - inset * 2), Math.max(0.5, h - inset * 2));
  ctx.globalAlpha = 1;
  const area = w * h;
  grains(ctx, tones, Math.min(2600, area * 0.42), r, () => [x + r() * w, y + r() * h]);
  const spill = Math.min(5, w * 0.35);
  grains(ctx, tones, Math.min(320, (w + h) * 1.4), r, () => {
    const side = r() < h / (w + h);
    return side
      ? [(r() < 0.5 ? x : x + w) + bell(r) * spill, y + r() * h]
      : [x + r() * w, (r() < 0.5 ? y : y + h) + bell(r) * spill];
  }, 1.1);
}

/** A line of powder, as if pinched between two fingers. */
export function powderLine(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, width: number, color: string, r: Rand) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  grains(ctx, shades(color), Math.min(1800, len * width * 0.95 + 6), r, () => {
    const t = r();
    return [x1 + (x2 - x1) * t + bell(r) * width * 0.75, y1 + (y2 - y1) * t + bell(r) * width * 0.75];
  }, 1.3);
}

export function powderOutline(ctx: Ctx, x: number, y: number, w: number, h: number, width: number, color: string, r: Rand) {
  powderLine(ctx, x, y, x + w, y, width, color, r);
  powderLine(ctx, x + w, y, x + w, y + h, width, color, r);
  powderLine(ctx, x + w, y + h, x, y + h, width, color, r);
  powderLine(ctx, x, y + h, x, y, width, color, r);
}

/** A thrown handful: dense in the middle, thin at the edge. */
export function powderPuff(ctx: Ctx, x: number, y: number, radius: number, color: string, r: Rand, density = 1) {
  grains(ctx, shades(color), radius * radius * 0.16 * density + 8, r, () => {
    const a = r() * Math.PI * 2;
    const d = Math.abs(bell(r)) * radius;
    return [x + Math.cos(a) * d, y + Math.sin(a) * d];
  }, 1.6);
}

/** Matches the canvas to the screen without going past 2x, which phones cannot see. */
export function fitCanvas(canvas: HTMLCanvasElement): { ctx: Ctx; w: number; h: number } | null {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx || !w || !h) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
