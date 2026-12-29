"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { Opening, Pin } from "@/components/academy/glow/opening";
import { use3d } from "@/components/academy/glow/use-3d";
import { LiveChart, type ChartData } from "@/components/chart/live-chart";
import { useDevice } from "@/lib/ui/capable";
import type { Ohlc } from "@/lib/ui/chart";
import { useMotionAllowed } from "@/lib/ui/motion";
import type { Sky } from "@/lib/ui/sky";
import { Shape } from "./library";

export interface StageWords {
  build: string;
  flat: string;
  model: string;
  works: string;
  fails: string;
  entry: string;
  stop: string;
  target: string;
  hint: string;
}
export interface StageData {
  candles: Ohlc[];
  signal: number;
  levels: { entry: number; stop: number; target: number };
  parts: { at: number; label: string }[];
  lines: { from: [number, number]; to: [number, number] }[];
  alt: string;
  still: { up: string; down: string; lines: string };
}
const INK = { up: "var(--up)", down: "var(--down-text)", gold: "var(--gold)", room: "var(--room-2)", plain: "#fff", dim: "var(--muted)" };
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The same shape with the other ending: after the signal, price walks to the stop instead of the target. */
function failing({ candles, signal, levels }: StageData): Ohlc[] {
  const { entry, stop, target } = levels;
  const turn = (p: number) => entry + (p - entry) * ((stop - entry) / (target - entry));
  return candles.map((c, i) => {
    if (i <= signal) return c;
    const [a, b] = [turn(c.high), turn(c.low)];
    // The first candle after the signal starts where the last one closed.
    return { open: i === signal + 1 ? candles[signal].close : turn(c.open), close: turn(c.close), high: Math.max(a, b, turn(c.open), turn(c.close)), low: Math.min(a, b, turn(c.open), turn(c.close)) };
  });
}

/** A pattern on its stage. It builds itself up to the signal; scrolling plays the ending. Drag it to turn it, and choose the ending. */
export function PatternStage({ data, words, sky, children }: { data: StageData; words: StageWords; sky: Sky; children: ReactNode }) {
  const able = use3d();
  const device = useDevice();
  const moving = useMotionAllowed();
  const [flatChosen, setFlat] = useState(false);
  const [fails, setFails] = useState(false);
  const [ready, setReady] = useState(false);
  const [pins, setPins] = useState<Pin[]>([]);
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spots = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const hand = useRef({ x: 0, y: 0, held: false, px: 0, py: 0 });
  /** What moves the build: the clock from `from`, the scroll, or a number set by hand. */
  const play = useRef({ since: 0, from: 0, to: 0, by: null as number | null, scroll: 0 });
  const light = able?.light ?? null;
  const flat = flatChosen || (device !== null && !able);
  const candles = useMemo(() => (fails ? failing(data) : data.candles), [data, fails]);
  const chart: ChartData = useMemo(
    () => ({
      candles,
      lines: data.lines,
      levels: [
        { price: data.levels.target, label: words.target, tone: "up", from: data.signal },
        { price: data.levels.entry, label: words.entry, tone: "gold", from: data.signal },
        { price: data.levels.stop, label: words.stop, tone: "down", from: data.signal },
      ],
      marks: data.parts.map((p) => ({ at: p.at, text: p.label, below: candles[p.at].close < candles[p.at].open })),
      alt: data.alt,
    }),
    [candles, data, words],
  );
  // The share of the build at which the signal candle has landed.
  const signalAt = clamp((data.signal - 1) / (candles.length + 0.5));

  useEffect(() => {
    const [host, stage, el] = [root.current, box.current, canvas.current];
    if (light === null || flat || !host || !stage || !el) return;
    let stop = () => {};
    let gone = false;
    void Promise.all([import("@/components/academy/glow/run"), import("@/components/academy/glow/opening")]).then(([{ run }, { Opening }]) => {
      if (gone) return;
      const world: Opening = new Opening({ kind: "chart", chart }, sky, light, stage.clientWidth <= 600);
      setPins(world.pins.map(({ text, strong, tone }) => ({ text, strong, tone })));
      const p = play.current;
      if (!p.since) Object.assign(p, { since: performance.now(), from: 0, to: signalAt });
      let shown = false;
      stop = run(
        el,
        stage,
        (glow, f) => {
          const r = host.getBoundingClientRect();
          const scroll = clamp(-r.top / Math.max(1, r.height - stage.clientHeight));
          if (Math.abs(scroll - p.scroll) > 0.04) {
            p.scroll = scroll;
            p.by = null;
          }
          const clock = clamp((performance.now() - p.since) / 2600);
          const own = p.from + (p.to - p.from) * (1 - (1 - clock) ** 2);
          const scrolled = scroll > 0.02 ? signalAt + (1 - signalAt) * clamp(scroll * 1.25) : 0;
          const t = p.by ?? (moving ? Math.max(own, scrolled) : 1);
          const wide = f.width >= 1024;
          const small = f.width <= 600;
          world.paint(glow, f, t, [...(spots.current?.children ?? [])] as HTMLElement[], { ...(wide ? { side: 0.33, lift: -0.02, room: 0.86, width: 0.64 } : { side: 0, lift: small ? 0.04 : 0, room: small ? 0.56 : 0.6 }), turn: hand.current, steady: true });
          if (range.current && document.activeElement !== range.current) range.current.value = String(Math.round(t * 100));
          if (!shown) setReady((shown = true));
        },
        { light, still: !moving },
      );
    });
    return () => {
      gone = true;
      stop();
      setReady(false);
    };
  }, [chart, sky, light, flat, moving, signalAt]);

  const again = () => window.dispatchEvent(new Event("resize"));
  const swap = (bad: boolean) => {
    setFails(bad);
    // The shape stays; only the ending plays again.
    Object.assign(play.current, { since: performance.now(), from: signalAt, to: 1, by: null });
  };
  const move = (e: PointerEvent) => {
    const h = hand.current;
    if (!h.held) return;
    h.x -= (e.clientX - h.px) * 0.007;
    if (e.pointerType === "mouse") h.y = Math.min(0.9, Math.max(-0.3, h.y + (e.clientY - h.py) * 0.005));
    Object.assign(h, { px: e.clientX, py: e.clientY });
    if (!moving) again();
  };
  const drop = () => (hand.current.held = false);

  return (
    <header ref={root} className="film stage" data-flat={flat}>
      <div ref={box} className="film-stage" data-ready={ready}>
        {!flat && <Shape p={data.still} className="film-still" />}
        {able && !flat && (
          <canvas
            ref={canvas}
            key={`${moving}`}
            role="img"
            aria-label={data.alt}
            className="film-canvas stage-canvas"
            onPointerDown={(e) => {
              Object.assign(hand.current, { held: true, px: e.clientX, py: e.clientY });
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={move}
            onPointerUp={drop}
            onPointerCancel={drop}
          />
        )}
        {!flat && (
          <div ref={spots} aria-hidden className="film-pins">
            {pins.map((p, i) => (
              <span key={i} style={{ color: INK[p.tone] }}>
                {p.text}
              </span>
            ))}
          </div>
        )}
        <div className="shell stage-words">
          <div className="film-title">{children}</div>
          {flat && (
            <div className="stage-flat">
              <LiveChart {...chart} size="h-[42svh] lg:h-[62svh]" />
            </div>
          )}
          <div className="stage-tools">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="chip" aria-pressed={!fails} onClick={() => swap(false)}>
                {words.works}
              </button>
              <button type="button" className="chip" aria-pressed={fails} onClick={() => swap(true)}>
                {words.fails}
              </button>
              {able && (
                <button type="button" className="chip" aria-pressed={flatChosen} onClick={() => setFlat(!flatChosen)}>
                  {words.flat}
                </button>
              )}
            </div>
            {!flat && (
              <label className="stage-range">
                <span>{words.build}</span>
                <input
                  ref={range}
                  type="range"
                  min={0}
                  max={100}
                  defaultValue={0}
                  onChange={(e) => {
                    play.current.by = +e.target.value / 100;
                    again();
                  }}
                  className="slider"
                />
              </label>
            )}
            <p>
              {words.model}
              {!flat && `. ${words.hint}`}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
