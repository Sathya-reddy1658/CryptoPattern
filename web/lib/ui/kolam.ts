import { seeded } from "./random";

/**
 * Draws a kolam (muggu): one looping line that winds around a grid of dots.
 *
 * Each dot sits in its own cell. Where two neighbouring cells are "open" to
 * each other, two strands of the line cross. Where they are "closed", the line
 * bends back around the dot.
 */
export interface Kolam {
  /** One SVG path per dot cell, in a viewBox of `size` x `size`. */
  paths: string[];
  dots: { x: number; y: number }[];
  size: number;
}

const DIRS = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

const f = (n: number) => n.toFixed(1);

function cellPath(cx: number, cy: number, cell: number, open: boolean[]) {
  const crossing = cell / 2;
  const bend = cell * 0.34;
  let d = "";
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const a = DIRS[i];
    const b = DIRS[j];
    const ra = open[i] ? crossing : bend;
    const rb = open[j] ? crossing : bend;
    const p = { x: cx + a.x * ra, y: cy + a.y * ra };
    const q = { x: cx + b.x * rb, y: cy + b.y * rb };
    // At a crossing the strand leaves at 45 degrees; at a bend it runs square to the dot.
    const k = cell * 0.2;
    const s = Math.SQRT1_2;
    const ta = open[i] ? { x: (b.x - a.x) * s, y: (b.y - a.y) * s } : b;
    const tb = open[j] ? { x: (a.x - b.x) * s, y: (a.y - b.y) * s } : a;
    if (i === 0) d += `M${f(p.x)} ${f(p.y)}`;
    d += `C${f(p.x + ta.x * k)} ${f(p.y + ta.y * k)} ${f(q.x + tb.x * k)} ${f(q.y + tb.y * k)} ${f(q.x)} ${f(q.y)}`;
  }
  return d + "Z";
}

/** `n` dots across the widest row, laid out as a diamond (or a full square). */
export function makeKolam(n: number, seed: number, shape: "diamond" | "square" = "diamond"): Kolam {
  const cell = 40;
  const pad = cell * 0.2;
  const size = n * cell + pad * 2;
  const mid = (n - 1) / 2;
  const inside = (c: number, r: number) =>
    c >= 0 && r >= 0 && c < n && r < n &&
    (shape === "square" || Math.abs(c - mid) + Math.abs(r - mid) <= mid + 0.01);

  // Fold every edge onto one wedge so the figure has full eight-way symmetry.
  const rand = seeded(seed);
  const memo = new Map<string, boolean>();
  const edgeOpen = (c: number, r: number, dir: number) => {
    const c2 = c + DIRS[dir].x;
    const r2 = r + DIRS[dir].y;
    if (!inside(c2, r2)) return false;
    const ex = Math.abs((c + c2) / 2 - mid);
    const ey = Math.abs((r + r2) / 2 - mid);
    const key = `${Math.max(ex, ey)}:${Math.min(ex, ey)}`;
    let v = memo.get(key);
    if (v === undefined) {
      v = rand() < 0.74;
      memo.set(key, v);
    }
    return v;
  };

  const paths: string[] = [];
  const dots: Kolam["dots"] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!inside(c, r)) continue;
      const cx = pad + (c + 0.5) * cell;
      const cy = pad + (r + 0.5) * cell;
      dots.push({ x: cx, y: cy });
      paths.push(cellPath(cx, cy, cell, [0, 1, 2, 3].map((d) => edgeOpen(c, r, d))));
    }
  }
  return { paths, dots, size };
}
