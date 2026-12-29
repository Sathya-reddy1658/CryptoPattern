"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { LiveChart, type ChartData } from "@/components/chart/live-chart";
import type { Ohlc } from "@/lib/ui/chart";
import { useDevice } from "@/lib/ui/capable";
import { useMotionAllowed } from "@/lib/ui/motion";
import type { PatternScene } from "./scene";

export interface ViewerWords {
  build: string;
  flat: string;
  spin: string;
  model: string;
  works: string;
  fails: string;
  entry: string;
  stop: string;
  target: string;
  hint: string;
}
export interface ViewerData {
  candles: Ohlc[];
  focus: [number, number];
  signal: number;
  levels: { entry: number; stop: number; target: number };
  parts: { at: number; label: string }[];
  lines: { from: [number, number]; to: [number, number] }[];
  alt: string;
}

/** The same shape with the other ending: after the signal, price walks to the stop instead of the target. */
function failing({ candles, signal, levels }: ViewerData): Ohlc[] {
  const { entry, stop, target } = levels;
  const turn = (p: number) => entry + (p - entry) * ((stop - entry) / (target - entry));
  return candles.map((c, i) => {
    if (i <= signal) return c;
    const [a, b] = [turn(c.high), turn(c.low)];
    // The first candle after the signal starts where the last one closed.
    return { open: i === signal + 1 ? candles[signal].close : turn(c.open), close: turn(c.close), high: Math.max(a, b, turn(c.open), turn(c.close)), low: Math.min(a, b, turn(c.open), turn(c.close)) };
  });
}

/** Spin it, build it candle by candle, or watch it fail. Falls back to the flat chart without 3D. */
export function PatternViewer({ data, words }: { data: ViewerData; words: ViewerWords }) {
  const device = useDevice();
  const moving = useMotionAllowed();
  const [flat, setFlat] = useState(false);
  const [fails, setFails] = useState(false);
  const [built, setBuilt] = useState(data.candles.length);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const world = useRef<PatternScene | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const solid = Boolean(device?.webgl) && !flat;
  const candles = useMemo(() => (fails ? failing(data) : data.candles), [data, fails]);

  useEffect(() => {
    const [el, host] = [canvas.current, box.current];
    if (!solid || !el || !host) return;
    let gone = false;
    let watch: IntersectionObserver | null = null;
    let size: ResizeObserver | null = null;
    void import("./scene").then(({ PatternScene }) => {
      if (gone) return;
      const made = new PatternScene(el, !moving);
      world.current = made;
      size = new ResizeObserver(() => made.resize(host.clientWidth, host.clientHeight));
      size.observe(host);
      watch = new IntersectionObserver(([e]) => {
        made.running = e.isIntersecting;
        made.wake();
      });
      watch.observe(host);
      host.dispatchEvent(new Event("ready"));
    });
    return () => {
      gone = true;
      watch?.disconnect();
      size?.disconnect();
      world.current?.dispose();
      world.current = null;
    };
  }, [solid, moving]);

  useEffect(() => {
    const host = box.current;
    if (!host || !solid) return;
    const { target, entry, stop } = data.levels;
    const show = () => {
      const els = [...(pins.current?.children ?? [])] as HTMLElement[];
      const end = candles.length - 1;
      const spots = [
        { at: end, price: target },
        { at: end, price: entry },
        { at: end, price: stop },
        ...data.parts.map((p) => {
          const c = candles[p.at];
          return { at: p.at, price: c.close >= c.open ? c.high : c.low };
        }),
      ];
      world.current?.show(candles, data.focus, [target, entry, stop], data.signal, spots.map((s, i) => ({ ...s, el: els[i] })));
      world.current?.build(1);
    };
    if (world.current) show();
    host.addEventListener("ready", show);
    return () => host.removeEventListener("ready", show);
  }, [candles, data, solid, moving]);

  const setBuild = (n: number) => {
    setBuilt(n);
    world.current?.build(n / candles.length, true);
  };
  const swap = (bad: boolean) => {
    setFails(bad);
    setBuilt(candles.length);
  };
  const move = (e: PointerEvent) => {
    if (!drag.current) return;
    world.current?.push(e.clientX - drag.current.x, e.pointerType === "mouse" ? e.clientY - drag.current.y : 0);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const chart: ChartData = {
    candles: solid ? candles : candles.slice(0, Math.max(2, built)),
    lines: built > data.signal ? data.lines : [],
    levels: [
      { price: data.levels.target, label: words.target, tone: "up", from: data.signal },
      { price: data.levels.entry, label: words.entry, tone: "gold", from: data.signal },
      { price: data.levels.stop, label: words.stop, tone: "down", from: data.signal },
    ],
    marks: data.parts.filter((p) => p.at < built).map((p) => ({ at: p.at, text: p.label, below: candles[p.at].close < candles[p.at].open })),
    alt: data.alt,
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="chip" aria-pressed={!fails} onClick={() => swap(false)}>
          {words.works}
        </button>
        <button type="button" className="chip" aria-pressed={fails} onClick={() => swap(true)}>
          {words.fails}
        </button>
        {device?.webgl && (
          <button type="button" className="chip ml-auto" aria-pressed={flat} onClick={() => setFlat(!flat)}>
            {words.flat}
          </button>
        )}
      </div>
      <div
        ref={box}
        className={`relative mt-4 h-[24rem] md:h-[34rem] ${solid ? "cursor-grab touch-pan-y select-none active:cursor-grabbing" : ""}`}
        onPointerDown={(e) => {
          if (!solid) return;
          drag.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        {solid ? (
          <>
            <canvas ref={canvas} role="img" aria-label={data.alt} className="absolute inset-0 size-full" />
            <div ref={pins} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden text-sm font-semibold md:text-base">
              {[words.target, words.entry, words.stop, ...data.parts.map((p) => p.label)].map((label, i) => (
                <span key={i} className="pin" style={{ color: ["var(--up)", "var(--gold)", "var(--down-text)"][i] }}>
                  {label}
                </span>
              ))}
            </div>
          </>
        ) : (
          <LiveChart {...chart} size="h-[22rem] md:h-[32rem]" />
        )}
      </div>
      <label className="mt-4 flex items-center gap-4 font-semibold">
        <span className="shrink-0">{words.build}</span>
        <input type="range" min={1} max={candles.length} value={built} onChange={(e) => setBuild(+e.target.value)} className="slider w-full" />
      </label>
      <p className="mt-1 text-base text-muted">
        {words.model}
        {solid && `. ${words.hint}`}
      </p>
    </div>
  );
}
