import type { Candle } from "@/lib/contracts";
import { bollinger, ema, rsi } from "@/lib/paper/indicators";
import { priceDigits } from "@/lib/paper/plan";
import { widthOf, type Shape } from "@/lib/paper/shape";

/*
 * Draws the live chart on a canvas. It knows nothing about React or trading: it gets candles, lines and a view.
 * The price is never smoothed between two trades, because that would show prices nobody paid.
 */

export type Tone = "up" | "down" | "gold" | "plain" | "wipe";
export interface ChartLine {
  id: string;
  price: number;
  tone: Tone;
  dashed?: boolean;
}
export interface ChartMark {
  at: number;
  price: number;
  /** Bought (points up) or sold. */
  buy: boolean;
}
/** The trade as red and green areas at the right edge of the chart. Areas are money: see lib/paper/shape.ts. */
export interface ChartShape extends Shape {
  /** Open: the part between the entry and the price now is filled. */
  running: boolean;
  /** Finished: all of it is filled, whatever the last candle says. */
  over?: boolean;
  /** 1% of the balance takes the same area on every coin and at every zoom. */
  unit: number;
  /** Leave out when the size cannot change any more. */
  pull?: () => (factor: number, way?: 1 | -1) => void;
  /** Said for the handle that changes the size. */
  size?: string;
}
export interface Studies {
  ema: boolean;
  bands: boolean;
  rsi: boolean;
  volume: boolean;
}
export interface View {
  /** Candles that fit on the screen. */
  span: number;
  /** Empty space right of the newest candle, in candles. Negative when looking at the past. */
  gap: number;
}
export interface Scene {
  candles: Candle[];
  lines: ChartLine[];
  marks: ChartMark[];
  shape: ChartShape | null;
  /** Pixels the widest name on an edge needs, so no name ever stands on a candle. */
  names: number;
  /** Pixels kept free at the right for the shape. It grows softly to what the frame asks for. */
  room: number;
  /** The person has moved the chart, so the shape no longer pushes the candles. */
  free: boolean;
  studies: Studies;
  view: View;
  cross: { x: number; y: number } | null;
  /** Set while a line is dragged, so the scale does not move under the finger. */
  range: [number, number] | null;
  step: number;
  words: { open: string; high: string; low: string; close: string; volume: string };
  live: boolean;
}
export interface Frame {
  plot: { width: number; height: number };
  axis: number;
  range: [number, number];
  y(price: number): number;
  price(y: number): number;
  index(x: number): number;
  /** Candles between the newest one and the right edge, as drawn. */
  gap: number;
  /** Pixels the shape would like to have at the right. */
  wants: number;
  /** Where the shape stands. The loss lies between entry and floor, the gain between entry and the last target. */
  block: { left: number; width: number; entry: number; floor: number | null; top: number | null } | null;
}

export const DEFAULT_VIEW: View = { span: 90, gap: 6 };
export const clampView = (v: View, count: number): View => {
  const span = Math.min(400, Math.max(12, v.span));
  return { span, gap: Math.min(span * 0.7, Math.max(-Math.max(0, count - 8), v.gap)) };
};

const COLOUR: Record<Tone, string> = { up: "#19f58c", down: "#ff4a68", gold: "#ffc53d", plain: "#f6f1e8", wipe: "#a9a79f" };
const MUTED = "#a9a79f";

const formats = new Map<string, Intl.NumberFormat>();
/** `digits` keeps a column of prices even. Without it, zeros at the end that say nothing are left out. */
export function showPrice(price: number, digits?: number): string {
  const most = digits ?? priceDigits(price);
  const least = digits ?? Math.min(most, price >= 1 ? 2 : 4);
  const key = `${least}-${most}`;
  let f = formats.get(key);
  if (!f) formats.set(key, (f = new Intl.NumberFormat("en-US", { minimumFractionDigits: least, maximumFractionDigits: most })));
  return f.format(price);
}

/** Round numbers for the scale: 1, 2 or 5 times a power of ten. */
function niceStep(range: number, count: number) {
  const raw = range / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(raw));
  const part = raw / power;
  return (part <= 1 ? 1 : part <= 2 ? 2 : part <= 5 ? 5 : 10) * power;
}

/** As many decimals as this coin's prices really have, from its latest candles. */
function usedDigits(candles: Candle[]) {
  let most = 2;
  for (const c of candles.slice(-30)) for (const p of [c.high, c.low]) most = Math.max(most, String(p).split(".")[1]?.length ?? 0);
  return Math.min(8, most);
}

const two = (n: number) => String(n).padStart(2, "0");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** In the visitor's own time. */
function timeText(at: number, step: number, long: boolean) {
  const d = new Date(at);
  const day = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const clock = `${two(d.getHours())}:${two(d.getMinutes())}${step < 60_000 ? `:${two(d.getSeconds())}` : ""}`;
  if (long) return step >= 86_400_000 ? `${day} ${d.getFullYear()}` : `${day} ${clock}`;
  if (step >= 86_400_000) return d.getDate() <= 7 && d.getMonth() === 0 ? String(d.getFullYear()) : day;
  return step >= 60_000 && d.getHours() === 0 && d.getMinutes() < step / 60_000 ? day : clock;
}

/** Red for what can be lost, green for what can be made. While a trade runs, the part reached so far is filled. */
function drawShape(ctx: CanvasRenderingContext2D, shape: ChartShape, block: NonNullable<Frame["block"]>, y: (p: number) => number, plot: Frame["plot"], now: number) {
  const parts: { from: number; to: number; width: number; up: boolean }[] = [];
  if (shape.floor !== null) parts.push({ from: shape.entry, to: shape.floor, width: block.width, up: false });
  shape.steps.forEach((s, i) => parts.push({ from: i ? shape.steps[i - 1].to : shape.entry, to: s.to, width: (block.width * s.qty) / shape.qty, up: true }));
  const fill = (from: number, to: number, width: number, colour: string) => {
    const [a, b] = [y(from), y(to)];
    ctx.fillStyle = colour;
    ctx.fillRect(plot.width - width, Math.min(a, b), width, Math.abs(a - b));
  };
  for (const p of parts) {
    // Candles behind it, when someone looks at the past, stay behind it.
    fill(p.from, p.to, p.width, "rgb(7 8 12 / 0.82)");
    fill(p.from, p.to, p.width, p.up ? "rgb(25 245 140 / 0.17)" : `rgb(255 74 104 / ${shape.bare ? 0.12 : 0.22})`);
    if (shape.running) {
      const way = Math.sign(p.to - p.from);
      const reached = shape.over ? p.to : way > 0 ? Math.min(p.to, Math.max(p.from, now)) : Math.max(p.to, Math.min(p.from, now));
      if (reached !== p.from) fill(p.from, reached, p.width, p.up ? "rgb(25 245 140 / 0.62)" : "rgb(255 74 104 / 0.68)");
    }
    // The left side is the size, so it gets an edge of its own.
    const [a, b] = [y(p.from), y(p.to)];
    ctx.fillStyle = p.up ? COLOUR.up : COLOUR.down;
    ctx.fillRect(plot.width - p.width, Math.min(a, b), 2, Math.abs(a - b));
  }
}

export function drawChart(canvas: HTMLCanvasElement, scene: Scene): Frame | null {
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (w === 0 || h === 0) return null;
  const scale = Math.min(3, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const { candles, lines, marks, shape, studies, view, cross, step } = scene;
  const small = w < 560;
  const family = getComputedStyle(canvas).fontFamily;
  const font = (size: number, weight = 600) => `${weight} ${size}px ${family}`;
  ctx.font = font(13);
  const last = candles[candles.length - 1];
  const digits = last ? usedDigits(candles) : 2;
  const axis = last ? Math.ceil(ctx.measureText(showPrice(last.close * 1.02, digits)).width) + 16 : 64;
  const foot = 26;
  const lower = studies.rsi ? Math.round(Math.min(110, h * 0.2)) : 0;
  const plot = { width: w - axis, height: h - foot - lower };
  const bar = plot.width / view.span;
  const gap = scene.free ? view.gap : Math.max(view.gap, scene.room / bar);
  const right = candles.length - 1 + gap;
  const x = (i: number) => plot.width - (right - i + 0.5) * bar;
  const index = (px: number) => right + 0.5 - (plot.width - px) / bar;
  const from = Math.max(0, Math.floor(index(0)));
  const to = Math.min(candles.length - 1, Math.ceil(index(plot.width)));

  const closes = candles.map((c) => c.close);
  const bands = studies.bands ? bollinger(closes) : null;
  let range = scene.range;
  if (!range) {
    let [low, high] = [Infinity, -Infinity];
    for (let i = from; i <= to; i++) {
      low = Math.min(low, candles[i].low);
      high = Math.max(high, candles[i].high);
    }
    if (!(high >= low)) [low, high] = last ? [last.low, last.high] : [0, 1];
    if (high === low) [low, high] = [low * 0.999, high * 1.001];
    // Lines of a trade pull the scale open, but never so far that the candles become flat.
    const tall = high - low;
    for (const l of lines) {
      if (l.price < low && high - l.price < tall * 5) low = l.price;
      if (l.price > high && l.price - low < tall * 5) high = l.price;
    }
    // At least the height of a name, so it fits below the last line on a low chart too.
    const pad = Math.max((high - low) * 0.09, shape ? ((high - low) * 44) / plot.height : 0);
    range = [low - pad * (studies.volume ? 2.2 : 1), high + pad * 1.5];
  }
  const [low, high] = range;
  const y = (p: number) => ((high - p) / (high - low)) * plot.height;
  const price = (py: number) => high - (py / plot.height) * (high - low);
  let block: Frame["block"] = null;
  let wants = 0;
  if (shape) {
    // 1% of the balance covers this share of the chart. A phone needs a larger one to stay easy to take hold of.
    const area = (plot.width * plot.height * (small ? 0.075 : 0.045)) / Math.max(shape.unit, 1e-9);
    const width = Math.round(Math.min(plot.width * 0.55, Math.max(28, widthOf(shape.qty, (high - low) / plot.height, area))));
    const far = shape.steps.at(-1);
    block = { left: plot.width - width, width, entry: y(shape.entry), floor: shape.floor === null ? null : y(shape.floor), top: far ? y(far.to) : null };
    wants = Math.max(width, scene.names) + 14;
  }
  const frame: Frame = { plot, axis, range, y, price, index, gap, wants, block };

  // The prices that get a coloured tag on the scale. Right after opening, the entry and the price now are nearly the same
  // number. Then it is said once.
  const tagged = lines.filter((l) => l.price > low && l.price < high && !(l.tone === "gold" && last && [last.close, ...lines.filter((o) => o !== l).map((o) => o.price)].some((p) => Math.abs(y(l.price) - y(p)) < 22)));
  const tagAt = (p: number) => Math.min(plot.height - 11, Math.max(11, y(p)));
  const tags = [...tagged.map((l) => l.price), ...(last ? [last.close] : [])].map(tagAt);
  if (cross && cross.x < plot.width && cross.y < plot.height) tags.push(tagAt(price(cross.y)));

  // Scale and grid. A number that a tag would half cover is left out.
  ctx.textBaseline = "middle";
  ctx.lineWidth = 1;
  const gridStep = niceStep(high - low, plot.height / 84);
  ctx.textAlign = "left";
  for (let p = Math.ceil(low / gridStep) * gridStep; p < high; p += gridStep) {
    const py = Math.round(y(p)) + 0.5;
    ctx.strokeStyle = "rgb(255 255 255 / 0.04)";
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(plot.width, py);
    ctx.stroke();
    if (py > 10 && py < plot.height - 8 && !tags.some((t) => Math.abs(t - py) < 19)) {
      ctx.fillStyle = MUTED;
      ctx.fillText(showPrice(p, digits), plot.width + 8, py);
    }
  }
  if (!last) return frame;
  const every = Math.max(1, Math.ceil((small ? 96 : 150) / bar));
  ctx.textAlign = "center";
  for (let i = Math.ceil(from / every) * every; i <= to; i += every) {
    const px = x(i);
    if (px < 24 || px > plot.width - 24) continue;
    ctx.strokeStyle = "rgb(255 255 255 / 0.02)";
    ctx.beginPath();
    ctx.moveTo(Math.round(px) + 0.5, 0);
    ctx.lineTo(Math.round(px) + 0.5, h - foot);
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.fillText(timeText(candles[i].openTime, step, false), px, h - foot / 2);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, plot.width, plot.height);
  ctx.clip();
  // Volume, behind everything.
  if (studies.volume) {
    let most = 0;
    for (let i = from; i <= to; i++) most = Math.max(most, candles[i].volume);
    for (let i = from; i <= to && most > 0; i++) {
      const c = candles[i];
      const tall = (c.volume / most) * plot.height * 0.16;
      ctx.fillStyle = c.close >= c.open ? "rgb(25 245 140 / 0.2)" : "rgb(255 74 104 / 0.22)";
      ctx.fillRect(x(i) - bar * 0.36, plot.height - tall, Math.max(1, bar * 0.72), tall);
    }
  }
  const curve = (values: number[], colour: string, width = 1.6, scaleY = y) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    let on = false;
    for (let i = Math.max(0, from - 1); i <= to; i++) {
      if (Number.isNaN(values[i])) continue;
      if (on) ctx.lineTo(x(i), scaleY(values[i]));
      else ctx.moveTo(x(i), scaleY(values[i]));
      on = true;
    }
    ctx.stroke();
  };
  if (bands) {
    ctx.fillStyle = "rgb(246 241 232 / 0.04)";
    ctx.beginPath();
    const start = Math.max(from - 1, 19);
    for (let i = start; i <= to; i++) ctx.lineTo(x(i), y(bands.upper[i]));
    for (let i = to; i >= start; i--) ctx.lineTo(x(i), y(bands.lower[i]));
    ctx.fill();
    curve(bands.upper, "rgb(246 241 232 / 0.45)", 1);
    curve(bands.lower, "rgb(246 241 232 / 0.45)", 1);
  }
  // Candles.
  const body = Math.max(1, Math.min(22, bar * 0.72));
  for (let i = from; i <= to; i++) {
    const c = candles[i];
    const up = c.close >= c.open;
    ctx.fillStyle = up ? COLOUR.up : COLOUR.down;
    const px = x(i);
    ctx.fillRect(Math.round(px) - 0.5, y(c.high), 1, Math.max(1, y(c.low) - y(c.high)));
    const top = y(Math.max(c.open, c.close));
    ctx.fillRect(px - body / 2, top, body, Math.max(1, y(Math.min(c.open, c.close)) - top));
  }
  if (studies.ema) {
    curve(ema(closes, 20), "#ffc53d");
    curve(ema(closes, 50), "#7fa8ff");
  }
  // Fills of the person's own trades.
  for (const m of marks) {
    if (m.at < candles[0].openTime) continue;
    const i = candles.findLastIndex((c) => c.openTime <= m.at);
    if (i < from || i > to) continue;
    const [px, py] = [x(i), y(m.price)];
    const d = m.buy ? 1 : -1;
    ctx.fillStyle = COLOUR.plain;
    ctx.strokeStyle = "#05060a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py + 2 * d);
    ctx.lineTo(px - 7, py + 14 * d);
    ctx.lineTo(px + 7, py + 14 * d);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  if (shape && block) drawShape(ctx, shape, block, y, plot, last.close);
  // Trade lines: thin across the past, strong at the shape.
  for (const l of lines) {
    const py = Math.round(y(l.price)) + 0.5;
    ctx.strokeStyle = COLOUR[l.tone];
    const from = block ? block.left : 0;
    ctx.globalAlpha = block ? 0.5 : 1;
    ctx.lineWidth = 1;
    ctx.setLineDash(l.dashed || block ? [2, 5] : []);
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(block ? from : plot.width, py);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (!block) continue;
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(from, py - 0.5);
    ctx.lineTo(plot.width, py - 0.5);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  if (studies.rsi) {
    const top = plot.height + 6;
    const tall = lower - 10;
    const ry = (v: number) => top + ((100 - v) / 100) * tall;
    const values = rsi(closes);
    ctx.fillStyle = "rgb(255 214 160 / 0.04)";
    ctx.fillRect(0, ry(70), plot.width, ry(30) - ry(70));
    ctx.textAlign = "left";
    for (const v of [70, 30]) {
      ctx.fillStyle = MUTED;
      ctx.fillText(String(v), plot.width + 8, ry(v));
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, plot.width, tall);
    ctx.clip();
    curve(values, "#c3b3ff", 1.6, ry);
    ctx.restore();
    ctx.fillStyle = "#c3b3ff";
    const now = values[values.length - 1];
    ctx.fillText(`RSI 14${Number.isNaN(now) ? "" : `  ${now.toFixed(0)}`}`, 10, top + 10);
  }

  const label = (p: number, background: string, colour: string, text = showPrice(p, digits)) => {
    const py = tagAt(p);
    ctx.fillStyle = background;
    ctx.fillRect(plot.width, py - 11, axis, 22);
    ctx.fillStyle = colour;
    ctx.textAlign = "left";
    ctx.font = font(13, 700);
    ctx.fillText(text, plot.width + 8, py + 0.5);
  };
  for (const l of tagged) label(l.price, COLOUR[l.tone], "#0a0508");
  // The last price. Grey as soon as it is not live.
  const rising = last.close >= last.open;
  const tone = !scene.live ? "#77756f" : rising ? COLOUR.up : COLOUR.down;
  if (last.close > low && last.close < high) {
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(Math.max(0, x(candles.length - 1)), Math.round(y(last.close)) + 0.5);
    ctx.lineTo(plot.width, Math.round(y(last.close)) + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  label(last.close, tone, "#0a0508");

  // Crosshair and the numbers of the candle under it.
  const picked = cross ? Math.min(candles.length - 1, Math.max(0, Math.round(index(cross.x)))) : candles.length - 1;
  if (cross && cross.x < plot.width) {
    const px = Math.round(x(picked)) + 0.5;
    ctx.strokeStyle = "rgb(246 241 232 / 0.5)";
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h - foot);
    if (cross.y < plot.height) {
      ctx.moveTo(0, cross.y);
      ctx.lineTo(plot.width, cross.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    if (cross.y < plot.height) label(price(cross.y), "#f6f1e8", "#0a0508");
    ctx.font = font(13, 700);
    const text = timeText(candles[picked].openTime, step, true);
    const wide = ctx.measureText(text).width + 16;
    const left = Math.min(plot.width - wide, Math.max(0, px - wide / 2));
    ctx.fillStyle = "#f6f1e8";
    ctx.fillRect(left, h - foot + 2, wide, foot - 4);
    ctx.fillStyle = "#0a0508";
    ctx.textAlign = "left";
    ctx.fillText(text, left + 8, h - foot / 2);
  }
  const c = candles[picked];
  ctx.font = font(13);
  ctx.textAlign = "left";
  let cx = 10;
  let cy = 15;
  const parts: [string, string][] = [
    [scene.words.open, showPrice(c.open, digits)],
    [scene.words.high, showPrice(c.high, digits)],
    [scene.words.low, showPrice(c.low, digits)],
    [scene.words.close, showPrice(c.close, digits)],
    [scene.words.volume, Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(c.volume)],
  ];
  // The numbers of a candle appear only while someone points at it.
  if (cross)
    for (const [name, value] of parts) {
      const text = `${name} ${value}`;
      const wide = ctx.measureText(text).width;
      if (cx + wide > plot.width - 8) [cx, cy] = [10, cy + 18];
      ctx.fillStyle = "rgb(5 6 10 / 0.7)";
      ctx.fillRect(cx - 4, cy - 9, wide + 8, 18);
      ctx.fillStyle = MUTED;
      ctx.fillText(name, cx, cy);
      ctx.fillStyle = c.close >= c.open ? COLOUR.up : "#ff8095";
      ctx.fillText(value, cx + ctx.measureText(`${name} `).width, cy);
      cx += wide + 12;
    }
  return frame;
}
