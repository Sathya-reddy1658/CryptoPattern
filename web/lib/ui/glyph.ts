import type { Ohlc } from "./chart";
import type { Scene } from "./scene-types";
import { seeded } from "./random";
import { walkThrough } from "./walk";

/** A small drawing as a few short paths, on a 160 by 90 sheet. */
export interface Glyph {
  up: string;
  down: string;
  gold: string;
  plain: string;
  /** Drawn as a line, not filled. */
  line: string;
}
const n = (v: number) => Math.round(v * 10) / 10;
const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
const empty = (): Glyph => ({ up: "", down: "", gold: "", plain: "", line: "" });
const paint = { up: "up", down: "down", gold: "gold", room: "gold", plain: "plain" } as const;

function candles(list: Ohlc[], extra: { price: number; from?: number; label?: string }[] = [], lines: { from: [number, number]; to: [number, number] }[] = []): Glyph {
  const g = empty();
  // A long chart is joined two by two, so a small drawing stays clear.
  const by = Math.ceil(list.length / 20);
  const some = Array.from({ length: Math.ceil(list.length / by) }, (_, i) => {
    const part = list.slice(i * by, i * by + by);
    return { open: part[0].open, close: part[part.length - 1].close, high: Math.max(...part.map((c) => c.high)), low: Math.min(...part.map((c) => c.low)) };
  });
  const marks = extra.filter((l) => l.label?.trim() !== "");
  const prices = [...some.flatMap((c) => [c.high, c.low]), ...extra.map((l) => l.price)];
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  // Whole numbers keep the page light: the list of words draws 65 of these.
  const y = (p: number) => Math.round(5 + ((high - p) / (high - low || 1)) * 80);
  const slot = 160 / some.length;
  const wide = Math.round(slot * 0.68);
  some.forEach((c, i) => {
    const x = Math.round(i * slot + (slot - wide) / 2);
    const [top, bottom] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
    g[c.close >= c.open ? "up" : "down"] += box(x + (wide - 1) / 2, y(c.high), 1, y(c.low) - y(c.high)) + box(x, top, wide, Math.max(1, bottom - top));
  });
  for (const l of marks) g.line += `M${n(((l.from ?? 0) / by) * slot)} ${n(y(l.price))}H160`;
  for (const l of lines.slice(0, 6)) g.line += `M${n((l.from[0] / by + 0.5) * slot)} ${n(y(l.from[1]))}L${n((l.to[0] / by + 0.5) * slot)} ${n(y(l.to[1]))}`;
  return g;
}

/** Turns any lesson picture into its small drawing. */
export function glyphOf(scene: Scene | null | undefined, seed: number): Glyph {
  const g = empty();
  switch (scene?.kind) {
    case "chart":
    case "hide":
      return candles(scene.chart.candles, scene.chart.levels, scene.chart.lines);
    case "pair":
      return candles(scene.charts[0].chart.candles, scene.charts[0].chart.levels, scene.charts[0].chart.lines);
    case "bars": {
      const top = Math.max(...scene.rows.map((r) => Math.abs(r.value))) || 1;
      const slot = 150 / scene.rows.length;
      scene.rows.forEach((r, i) => {
        const h = Math.max(2, (Math.abs(r.value) / top) * 78);
        const w = Math.min(9, slot * 0.6);
        g[paint[r.tone]] += box(5 + (i + 0.5) * slot - w / 2, 86 - h, w, h);
      });
      return g;
    }
    case "size":
      return { ...g, gold: box(8, 24, 128, 6), down: box(8, 60, 42, 6) };
    case "build":
      return { ...g, up: box(79, 6, 2, 78) + box(66, 12, 28, 14), line: "M102 12H150M102 26H150M88 84H150" };
    case "dots":
    case "days":
    case "toss": {
      const rand = seeded(seed);
      const [worked, failed] = scene.kind === "dots" ? [scene.worked, scene.failed] : scene.kind === "days" ? [0, 0.125] : [0.5, 0.5];
      for (let i = 0; i < 98; i++) {
        const [c, r] = [i % 14, Math.floor(i / 14)];
        const share = scene.kind === "dots" ? (c + 0.5) / 14 : rand();
        const key = share < worked ? "up" : share >= 1 - failed ? "down" : "plain";
        g[key] += box(6 + c * 10.7, 7 + r * 11.2, 7.6, 7.6);
      }
      return g;
    }
    case "lines":
      scene.lines.slice(0, 5).forEach((_, i, all) => {
        const h = 80 / all.length;
        g.gold += box(8, 6 + i * h, Math.min(13, h * 0.7), Math.min(13, h * 0.7));
        g.plain += box(30, 6 + i * h + Math.min(13, h * 0.7) * 0.28, [112, 84, 98, 70, 104][i], Math.min(6, h * 0.32));
      });
      return g;
    default: {
      const rand = seeded(seed * 97 + 11);
      const points = [50];
      for (let i = 0; i < 5; i++) points.push(points[i] + (i % 2 ? -1 : 1) * (8 + rand() * 26) + 4);
      const g2 = candles(walkThrough(points, 4, seed + 40));
      return { ...empty(), gold: g2.up, plain: g2.down };
    }
  }
}
