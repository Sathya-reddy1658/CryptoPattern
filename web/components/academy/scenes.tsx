"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import { LiveChart, type Tone } from "@/components/chart/live-chart";
import { useProgress } from "@/components/chart/use-progress";
import { percent, rupees } from "@/lib/ui/i18n";
import { seeded } from "@/lib/ui/random";
import type { Scene, SceneOf } from "@/lib/ui/scene-types";

const bg: Record<Tone, string> = { up: "bg-up", down: "bg-down", gold: "bg-gold", room: "bg-room", plain: "bg-fg" };
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The picture beside a lesson. Each kind is something to watch or to touch. */
export function SceneView({ scene, replay, size }: { scene: Scene; replay: string; size?: string }) {
  return (
    <div className="scene">
      {scene.title && <p className="mb-4 text-lg font-semibold">{scene.title}</p>}
      {scene.kind === "chart" && <LiveChart {...scene.chart} replay={replay} size={size} />}
      {scene.kind === "pair" && <Pair scene={scene} replay={replay} size={size} />}
      {scene.kind === "bars" && <Bars scene={scene} />}
      {scene.kind === "dots" && <CaseField {...scene} />}
      {scene.kind === "lines" && <Lines scene={scene} />}
      {scene.kind === "days" && <LeverageDays scene={scene} />}
      {scene.kind === "size" && <SizeSlider scene={scene} />}
      {scene.kind === "build" && <CandleBuilder scene={scene} />}
      {scene.kind === "toss" && <Tosses scene={scene} />}
      {scene.kind === "hide" && <HideFuture scene={scene} />}
      {scene.note && <p className="mt-3 text-base text-muted">{scene.note}</p>}
    </div>
  );
}

/** Two charts to compare. On a phone, tabs swap them so neither is tiny. */
function Pair({ scene, replay, size }: { scene: SceneOf<"pair">; replay: string; size?: string }) {
  const [on, setOn] = useState(0);
  return (
    <div>
      <div role="group" className="mb-3 grid auto-cols-fr grid-flow-col gap-px bg-rule">
        {scene.charts.map((c, i) => (
          <button key={c.name} type="button" aria-pressed={on === i} onClick={() => setOn(i)} className="min-h-12 bg-[var(--night-2)] px-3 font-semibold text-muted aria-pressed:bg-room aria-pressed:text-black">
            {c.name}
          </button>
        ))}
      </div>
      <LiveChart key={on} {...scene.charts[on].chart} replay={replay} size={size} />
    </div>
  );
}

function Bars({ scene }: { scene: SceneOf<"bars"> }) {
  const ref = useRef<HTMLUListElement>(null);
  const top = Math.max(...scene.rows.map((r) => r.value));
  useProgress(ref, (t) => {
    ref.current?.querySelectorAll<HTMLElement>("[data-v]").forEach((b, i) => {
      b.style.transform = `scaleX(${0.15 + 0.85 * (1 - (1 - clamp(t * 1.8 - i * 0.12)) ** 3)})`;
    });
  });
  return (
    <ul ref={ref} className="grid gap-4">
      {scene.rows.map((r) => (
        <li key={r.label}>
          <p className="num flex items-baseline justify-between gap-4">
            <span>{r.label}</span>
            <strong className="text-lg">{r.show}</strong>
          </p>
          <span className="scene-bar mt-1.5 block h-5 bg-[var(--night-3)]">
            <span data-v className={`block h-full origin-left ${bg[r.tone]}`} style={{ width: `${(r.value / top) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Every test case as one square. Green worked, red failed, grey neither. The gold line is chance. */
export function CaseField({ cases, worked, failed, chance, words }: Omit<SceneOf<"dots">, "kind">) {
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [green, red] = [Math.round(cases * worked), Math.round(cases * failed)];
  useProgress(ref, (t) => {
    const c = canvas.current;
    const pen = c?.getContext("2d");
    if (!c || !pen) return;
    const w = c.clientWidth;
    const h = c.clientHeight;
    const dpr = Math.min(2, devicePixelRatio);
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, w, h);
    // Columns fill from the left, so the share of the width is the share of the cases.
    const rows = Math.max(1, Math.round(Math.sqrt((cases * h) / w)));
    const cols = Math.ceil(cases / rows);
    const [sw, sh] = [w / cols, h / rows];
    const gap = Math.min(2, sw * 0.18, sh * 0.18);
    const shown = 0.12 + t * 1.2;
    for (let i = 0; i < cases; i++) {
      const col = Math.floor(i / rows);
      pen.globalAlpha = col / cols < shown ? 1 : 0.18;
      pen.fillStyle = i < green ? "#19f58c" : i < cases - red ? "#8b8a86" : "#ff4a68";
      pen.fillRect(col * sw, (i % rows) * sh, sw - gap, sh - gap);
    }
  });
  const other = Math.max(0, 1 - worked - failed);
  return (
    <div ref={ref}>
      <p className="num mb-3 text-muted">
        <strong className="text-2xl text-fg">{cases.toLocaleString("en-IN")}</strong> {words.cases}
      </p>
      <div className="relative">
        <canvas ref={canvas} aria-hidden className="block h-40 w-full md:h-52" />
        <span aria-hidden className="absolute -inset-y-2 w-0.5 bg-gold" style={{ left: `${chance * 100}%` }} />
      </div>
      <p className="num relative mt-2 h-6 text-sm font-semibold text-gold">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${Math.min(80, Math.max(20, chance * 100))}%` }}>
          {words.chance} {percent(chance, 1)}
        </span>
      </p>
      <dl className="num mt-3 grid grid-cols-3 gap-4">
        {[
          [words.worked, worked, "text-up"],
          [words.unclear, other, "text-muted"],
          [words.failed, failed, "text-[var(--down-text)]"],
        ].map(([label, v, tone]) => (
          <div key={label as string} className="last:text-right [&:nth-child(2)]:text-center">
            <dt className="text-base">{label}</dt>
            <dd className={`display text-3xl ${tone}`}>{percent(v as number, 1)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Lines({ scene }: { scene: SceneOf<"lines"> }) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const flip = (i: number) =>
    setDone((old) => {
      const next = new Set(old);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  return (
    <ol className="grid">
      {scene.lines.map((l, i) => (
        <li key={l} className="border-b border-rule">
          <button type="button" aria-pressed={done.has(i)} onClick={() => flip(i)} className="group flex min-h-13 w-full items-center gap-4 py-2 text-left font-semibold">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center border-2 border-room group-aria-pressed:bg-room group-aria-pressed:text-black">
              {done.has(i) ? "✓" : ""}
            </span>
            {l}
          </button>
        </li>
      ))}
    </ol>
  );
}

const slider = "slider mt-2 w-full";

/** Drag the leverage. Every tiny square is one real Bitcoin day; the red ones would have wiped the trade out. */
function LeverageDays({ scene }: { scene: SceneOf<"days"> }) {
  const id = useId();
  const [i, setI] = useState(2);
  const s = scene.stops[i];
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = () => {
    const c = canvas.current;
    const pen = c?.getContext("2d");
    if (!c || !pen) return;
    const [w, h] = [c.clientWidth, c.clientHeight];
    const dpr = Math.min(2, devicePixelRatio);
    c.width = w * dpr;
    c.height = h * dpr;
    pen.scale(dpr, dpr);
    const cols = Math.round(Math.sqrt((scene.total * w) / h));
    const size = w / cols;
    // The same shuffled order each time, so turning the leverage up only adds red days.
    const rand = seeded(5);
    const order = Array.from({ length: scene.total }, (_, k) => [rand(), k]).sort((a, b) => a[0] - b[0]);
    order.forEach(([, k], n) => {
      pen.fillStyle = n < s.days ? "#ff4a68" : "#2b3040";
      pen.fillRect((k % cols) * size, Math.floor(k / cols) * size, size - 1, size - 1);
    });
  };
  useProgress(canvas, draw);
  return (
    <div>
      <canvas ref={canvas} key={i} aria-hidden className="block h-48 w-full md:h-60" />
      <label htmlFor={id} className="mt-4 flex items-baseline justify-between font-semibold">
        {scene.words.leverage}
        <output className="display num text-4xl text-gold">{s.leverage}x</output>
      </label>
      <input id={id} type="range" min={0} max={scene.stops.length - 1} value={i} onChange={(e) => setI(+e.target.value)} aria-valuetext={`${s.leverage}x`} className={slider} />
      <p aria-live="polite" className="num mt-2">
        {scene.words.result.replace("{move}", percent(s.move)).replace("{days}", s.days.toLocaleString("en-IN")).replace("{total}", scene.total.toLocaleString("en-IN"))}
      </p>
    </div>
  );
}

/** Drag the stop. The trade changes, the loss does not. */
function SizeSlider({ scene }: { scene: SceneOf<"size"> }) {
  const id = useId();
  const [stop, setStop] = useState(5);
  const size = scene.risk / (stop / 100 + scene.costs);
  const biggest = scene.risk / (0.01 + scene.costs);
  return (
    <div>
      <div className="grid h-52 grid-cols-2 items-end gap-6 border-b-2 border-rule md:h-64">
        <div className="flex h-full flex-col justify-end">
          <p className="num pb-2 text-center">
            {scene.words.trade}
            <strong className="display block text-2xl">{rupees(size)}</strong>
          </p>
          <div className="bg-room transition-[height] duration-200" style={{ height: `${(size / biggest) * 62 + 2}%` }} />
        </div>
        <div className="flex h-full flex-col justify-end">
          <p className="num pb-2 text-center">
            {scene.words.loss}
            <strong className="display block text-2xl text-[var(--down-text)]">{rupees(scene.risk)}</strong>
          </p>
          <div className="bg-down" style={{ height: "12%" }} />
        </div>
      </div>
      <label htmlFor={id} className="mt-4 flex items-baseline justify-between font-semibold">
        {scene.words.stop}
        <output className="display num text-3xl text-gold">{stop}%</output>
      </label>
      <input id={id} type="range" min={1} max={15} step={0.5} value={stop} onChange={(e) => setStop(+e.target.value)} className={slider} />
    </div>
  );
}

const PARTS = ["high", "open", "close", "low"] as const;
/** One solid candle with four handles. Drag a price on the candle, or use the sliders below it. */
function CandleBuilder({ scene }: { scene: SceneOf<"build"> }) {
  const [v, setV] = useState(scene.start);
  const board = useRef<SVGSVGElement>(null);
  const held = useRef<(typeof PARTS)[number] | null>(null);
  const { low, high, words } = scene;
  const now = { ...v, high: Math.max(v.high, v.open, v.close), low: Math.min(v.low, v.open, v.close) };
  const y = (p: number) => 24 + ((high - p) / (high - low)) * 332;
  const up = v.close >= v.open;
  const tone = up ? "var(--up)" : "var(--down)";
  const [top, bottom] = [y(Math.max(v.open, v.close)), Math.max(y(Math.min(v.open, v.close)), y(Math.max(v.open, v.close)) + 4)];
  const drag = (e: PointerEvent) => {
    const box = board.current?.getBoundingClientRect();
    if (!held.current || !box) return;
    const p = high - (((e.clientY - box.top) / box.height) * 380 - 24) * ((high - low) / 332);
    setV({ ...now, [held.current]: Math.round(Math.min(high, Math.max(low, p))) });
  };
  // Tags that would sit on each other step apart.
  const tags = { right: [] as number[], left: [] as number[] };
  const free = (at: number, side: "left" | "right") => {
    let to = at;
    for (const other of tags[side]) if (Math.abs(other - to) < 42) to = other + (to >= other ? 42 : -42);
    tags[side].push(to);
    return Math.min(362, Math.max(18, to));
  };
  return (
    <div>
      <svg ref={board} viewBox="0 0 420 380" role="img" aria-label={PARTS.map((k) => `${words[k]} $${Math.round(now[k]).toLocaleString("en-US")}`).join(", ")} className="builder" onPointerMove={drag} onPointerUp={() => (held.current = null)} onPointerCancel={() => (held.current = null)}>
        <g style={{ filter: `drop-shadow(0 0 26px color-mix(in oklab, ${tone} 55%, transparent))` }}>
          <rect x={205} y={y(now.high)} width={10} height={y(now.low) - y(now.high)} fill={tone} />
          <path d={`M265 ${top} 293 ${top - 18}V${bottom - 18}L265 ${bottom}z`} fill={`color-mix(in oklab, ${tone} 50%, #000)`} />
          <path d={`M155 ${top} 183 ${top - 18}H293L265 ${top}z`} fill={`color-mix(in oklab, ${tone} 72%, #fff)`} />
          <rect x={155} y={top} width={110} height={bottom - top} fill={tone} />
        </g>
        {PARTS.map((k) => {
          const side = k === "open" || k === "low" ? "left" : "right";
          const at = y(now[k]);
          const tag = free(at, side);
          const [from, to] = side === "left" ? [k === "low" ? 205 : 155, 104] : [k === "high" ? 215 : 293, 316];
          return (
            <g key={k} className="num builder-part" onPointerDown={(e) => {
              held.current = k;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}>
              <path d={`M${from} ${at}L${to} ${tag}`} stroke="#fff" strokeWidth={1.6} strokeDasharray="4 4" />
              <rect x={side === "left" ? 0 : 316} y={tag - 20} width={104} height={40} fill="#05060a" stroke="var(--room-2)" strokeWidth={1.5} />
              <text x={side === "left" ? 10 : 326} y={tag - 4} fill="var(--room-2)" fontSize={13} fontWeight={650}>
                {words[k]} ↕
              </text>
              <text x={side === "left" ? 10 : 326} y={tag + 14} fill="#fff" fontSize={18} fontWeight={750}>
                ${Math.round(now[k]).toLocaleString("en-US")}
              </text>
            </g>
          );
        })}
      </svg>
      <p aria-live="polite" className="display mt-4 text-center text-2xl" style={{ color: up ? "var(--up)" : "var(--down-text)" }}>
        {up ? words.green : words.red}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-x-6">
        {PARTS.map((k) => (
          <label key={k} className="block font-semibold">
            {words[k]}
            <input type="range" min={low} max={high} value={now[k]} onChange={(e) => setV({ ...now, [k]: +e.target.value })} className="slider w-full" />
          </label>
        ))}
      </div>
    </div>
  );
}

/** Toss 100 coins and find the longest run. Bad luck in a row is normal. */
function Tosses({ scene }: { scene: SceneOf<"toss"> }) {
  const [seed, setSeed] = useState(4);
  const rand = seeded(seed);
  const flips = Array.from({ length: 100 }, () => rand() < 0.5);
  let best = { from: 0, length: 0 };
  for (let i = 0, start = 0; i <= 100; i++) {
    if (i === 100 || flips[i] !== flips[start]) {
      if (i - start > best.length) best = { from: start, length: i - start };
      start = i;
    }
  }
  return (
    <div>
      <div aria-hidden className="grid grid-cols-10 gap-1 sm:grid-cols-20">
        {flips.map((f, i) => {
          const run = i >= best.from && i < best.from + best.length;
          return <span key={i} className={`aspect-square rounded-full ${f ? "bg-up" : "bg-down"} ${run ? "outline-2 outline-offset-1 outline-gold" : "opacity-45"}`} />;
        })}
      </div>
      <p aria-live="polite" className="num mt-4 text-lg">
        {scene.words.run.replace("{n}", String(best.length))}
      </p>
      <button type="button" onClick={() => setSeed(seed + 1)} className="btn btn-line mt-3">
        {scene.words.again}
      </button>
    </div>
  );
}

/** Practise without knowing what comes next: the curtain moves one candle at a time. */
function HideFuture({ scene }: { scene: SceneOf<"hide"> }) {
  const first = Math.round(scene.chart.candles.length * 0.55);
  const [seen, setSeen] = useState(first);
  const total = scene.chart.candles.length;
  return (
    <div>
      <div className="relative">
        <LiveChart {...scene.chart} />
        <div aria-hidden className="absolute right-0 top-0 h-64 border-l-2 border-gold bg-[repeating-linear-gradient(135deg,#0b0d14_0_10px,#12151f_10px_20px)] transition-[width] duration-200 md:h-88" style={{ width: `${(1 - seen / total) * 100}%` }} />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={seen >= total} onClick={() => setSeen(seen + 1)} className="btn btn-solid disabled:opacity-50">
          {scene.words.next}
        </button>
        <button type="button" onClick={() => setSeen(first)} className="btn btn-line">
          {scene.words.reset}
        </button>
      </div>
    </div>
  );
}
