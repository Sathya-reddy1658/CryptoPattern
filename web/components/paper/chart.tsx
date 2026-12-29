"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import type { Candle } from "@/lib/contracts";
import { useLiveState, useSeries, type LiveInterval } from "@/lib/live-prices";
import { INTERVAL_MS } from "@/lib/live-prices/types";
import { clampView, DEFAULT_VIEW, drawChart, type ChartLine, type ChartMark, type ChartShape, type Frame, type Scene, type Studies } from "./draw";
import type { PaperWords } from "./words";

export interface Handle extends ChartLine {
  /** On the line itself: "Stop". */
  label: string;
  /** What it means in money, beside the name. */
  detail?: string;
  /** The money stands here even when it also stands in the shape. */
  always?: boolean;
  /** What this line does, in a few plain words. */
  hint?: string;
  /** Leave out for lines that cannot be moved. */
  onMove?: (price: number) => void;
  /** After the finger is lifted. */
  onDrop?: (price: number) => void;
  onRemove?: () => void;
}
export interface ChartControls {
  zoom(factor: number): void;
  latest(): void;
  candles(): Candle[];
  /** Draws these candles. Outside React, so a busy market never re-renders the page. */
  show(candles: Candle[]): void;
}

interface Props {
  symbol: string;
  coin: string;
  interval: LiveInterval;
  studies: Studies;
  handles: Handle[];
  marks: ChartMark[];
  shape: ChartShape | null;
  words: PaperWords;
  ref?: Ref<ChartControls>;
}
interface ViewProps extends Props {
  /** The last price is still moving. */
  live: boolean;
  /** Said when there are no candles to draw. */
  empty: string | null;
  /** The person has scrolled close to the oldest candle. */
  onOlder?: () => void;
  /** Milliseconds of one candle, when it is not one of the sizes people choose from. */
  step?: number;
  /** A scale that never moves, for playing a trade again. */
  scale?: [number, number];
  /** Candles across the chart, when that is not for the person to choose. */
  span?: number;
}

/** Room for the line with open, high, low and close. */
const TOP = 26;

/** The chart with live candles. */
export function PaperChart({ ref, ...props }: Props) {
  const { symbol, interval, words } = props;
  const view = useRef<ChartControls>(null);
  const { status } = useLiveState();
  const { loading, failed, empty, series } = useSeries(symbol, interval, (s) => view.current?.show(s.candles));
  useImperativeHandle(ref, () => view.current!, []);
  const why = failed ? words.chartFailed : status === "off" ? words.chartOff : loading ? words.chartLoading : words.chartFailed;
  return <ChartView ref={view} {...props} live={status === "live"} empty={empty ? why : null} onOlder={() => void series.current?.loadOlder()} />;
}

/** The chart itself. It draws what `show` gives it. */
export function ChartView({ symbol, coin, interval, studies, handles, marks, shape, words, live, empty, onOlder, step, scale, span, ref }: ViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const chips = useRef(new Map<string, HTMLElement>());
  const lossBox = useRef<HTMLParagraphElement>(null);
  const gainBox = useRef<HTMLParagraphElement>(null);
  const pullBox = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene>({
    candles: [],
    lines: [],
    marks: [],
    shape: null,
    room: 0,
    free: false,
    studies,
    view: DEFAULT_VIEW,
    cross: null,
    range: null,
    step: step ?? INTERVAL_MS[interval],
    words: words.candle,
    live: false,
  });
  const frame = useRef<Frame | null>(null);
  const wait = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const grab = useRef<{ id: string; price: number; offset: number } | null>(null);
  const pan = useRef<{ x: number; gap: number; moved: boolean } | null>(null);
  /** The left side of the shape in someone's hand. */
  const pulling = useRef<{ x: number; width: number; set: (factor: number, way?: 1 | -1) => void } | null>(null);
  const again = useRef(() => {});
  const pinch = useRef<{ distance: number; span: number } | null>(null);
  const list = useRef(handles);
  const older = useRef(() => {});

  const paint = useCallback(() => {
    wait.current = 0;
    if (!canvas.current) return;
    const f = drawChart(canvas.current, scene.current);
    frame.current = f;
    if (!f) return;
    // The candles make room for the shape softly. While the size is pulled they follow the finger at once.
    const s = scene.current;
    const missing = f.wants - s.room;
    if (Math.abs(missing) > 0.5) {
      s.room += pulling.current || matchMedia("(prefers-reduced-motion: reduce)").matches ? missing : Math.sign(missing) * Math.max(0.5, Math.abs(missing) * 0.24);
      again.current();
    }
    const b = f.block;
    // A name on a line near the upper edge is pushed down, so the free part of the area begins below its middle.
    const half = ([...chips.current.values()][0]?.offsetHeight ?? 28) / 2;
    const inside = (from: number | null, to: number | null) => (from === null || to === null ? null : [Math.max(TOP + half, Math.min(from, to)), Math.min(f.plot.height, Math.max(from, to))] as const);
    // The money stands inside its own area. Where that is too low for it, the name on the line says it instead.
    const put = (el: HTMLElement | null, span: readonly [number, number] | null) => {
      const tall = span ? span[1] - span[0] : 0;
      const size = tall >= 112 ? "full" : tall >= 66 ? "short" : "none";
      if (el) {
        el.dataset.fit = size;
        if (span) el.style.transform = `translateY(${(span[0] + span[1]) / 2}px) translateY(-50%)`;
        el.style.right = `${f.axis + 12}px`;
      }
      return el !== null && size !== "none";
    };
    const lossSaid = put(lossBox.current, inside(b?.entry ?? null, b?.floor ?? null));
    const gainSaid = put(gainBox.current, inside(b?.entry ?? null, b?.top ?? null));
    if (pullBox.current && b) {
      const ends = [b.entry, b.floor ?? b.entry, b.top ?? b.entry].map((y) => Math.max(0, Math.min(f.plot.height, y)));
      const [top, bottom] = [Math.min(...ends), Math.max(...ends)];
      Object.assign(pullBox.current.style, { transform: `translate(${b.left}px, ${top}px) translateX(-50%)`, height: `${bottom - top}px`, visibility: "visible" });
    }
    // The names on the lines are real buttons. They are moved here, and apart from each other when they would overlap.
    const shown = [...scene.current.lines].sort((a, b) => b.price - a.price);
    let above = -Infinity;
    const places: [HTMLElement, number][] = [];
    for (const l of shown) {
      const el = chips.current.get(l.id);
      if (!el) continue;
      const tall = el.offsetHeight;
      el.style.right = `${f.axis + 8}px`;
      if (el.dataset.always === undefined) el.dataset.said = String((l.tone === "down" && lossSaid) || (l.tone === "up" && gainSaid && el.dataset.only !== undefined));
      el.dataset.beyond = l.price > f.range[1] ? "above" : l.price < f.range[0] ? "below" : "";
      const at = Math.max(above, Math.min(f.plot.height - tall, Math.max(TOP, f.y(l.price) - tall / 2)));
      above = at + tall * 0.82;
      places.push([el, at]);
    }
    let below = f.plot.height;
    for (const [el, at] of places.reverse()) {
      const y = Math.min(at, below - el.offsetHeight);
      below = y + el.offsetHeight * 0.18;
      el.style.transform = `translateY(${Math.max(TOP, y)}px)`;
      el.style.visibility = "visible";
    }
  }, []);
  const redraw = useCallback(() => {
    wait.current ||= requestAnimationFrame(paint);
  }, [paint]);
  useEffect(() => {
    again.current = redraw;
  }, [redraw]);

  const show = useCallback((candles: Candle[]) => {
    const old = scene.current.candles;
    const { view } = scene.current;
    // Looking at the past stays where it is when a new candle starts.
    const added = old.length && candles.length ? candles.findIndex((c) => c.openTime === old[old.length - 1].openTime) : -1;
    const fresh = added === -1 ? 0 : candles.length - 1 - added;
    if (view.gap < 0 && fresh > 0) scene.current.view = clampView({ ...view, gap: view.gap - fresh }, candles.length);
    scene.current.candles = candles;
    redraw();
  }, [redraw]);

  useEffect(() => {
    list.current = handles;
    const held = grab.current;
    Object.assign(scene.current, {
      lines: handles.map((h) => (held?.id === h.id ? { ...h, price: held.price } : h)),
      marks,
      shape,
      studies,
      step: step ?? INTERVAL_MS[interval],
      words: words.candle,
      live,
    });
    if (scale && !grab.current) scene.current.range = scale;
    if (span) scene.current.view = { ...scene.current.view, span };
    redraw();
  }, [handles, marks, shape, studies, interval, step, scale, span, words, live, redraw]);
  useEffect(() => {
    older.current = onOlder ?? (() => {});
  }, [onOlder]);
  useEffect(() => {
    scene.current.view = { ...DEFAULT_VIEW, span: (box.current?.clientWidth ?? 900) < 560 ? 45 : 100 };
    scene.current.free = false;
    redraw();
  }, [symbol, interval, redraw]);

  const look = useCallback(
    (span: number, gap: number) => {
      const { candles } = scene.current;
      scene.current.view = clampView({ span, gap }, candles.length);
      if (candles.length - 1 + scene.current.view.gap - scene.current.view.span < 40) older.current();
      redraw();
    },
    [redraw],
  );
  /** Zooms around a place on the screen, so what is under the finger stays there. */
  const zoomAt = useCallback(
    (factor: number, x?: number) => {
      const { span, gap } = scene.current.view;
      const width = frame.current?.plot.width ?? 1;
      const next = Math.min(400, Math.max(12, span * factor));
      const share = x === undefined ? 0 : (width - x) / width;
      look(next, gap + (next - span) * share);
    },
    [look],
  );
  useImperativeHandle(ref, () => ({ zoom: (f) => zoomAt(f), latest: () => {
    scene.current.free = false;
    look(scene.current.view.span, DEFAULT_VIEW.gap);
  }, candles: () => scene.current.candles, show }), [zoomAt, look, show]);

  useEffect(() => {
    const el = box.current!;
    const size = new ResizeObserver(redraw);
    size.observe(el);
    // React listens passively, which cannot stop the page from scrolling.
    const wheel = (e: globalThis.WheelEvent) => {
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        const { span } = scene.current.view;
        const gap = frame.current?.gap ?? 0;
        scene.current.free = true;
        look(span, gap + (e.deltaX / el.clientWidth) * span);
      } else zoomAt(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004), e.clientX - el.getBoundingClientRect().left);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      size.disconnect();
      el.removeEventListener("wheel", wheel);
      cancelAnimationFrame(wait.current);
      wait.current = 0;
    };
  }, [redraw, look, zoomAt]);

  const at = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const drag = (price: number) => {
    const held = grab.current;
    if (!held || !(price > 0)) return;
    held.price = price;
    scene.current.lines = scene.current.lines.map((l) => (l.id === held.id ? { ...l, price } : l));
    list.current.find((h) => h.id === held.id)?.onMove?.(price);
    redraw();
  };
  const take = (id: string, y: number) => {
    const line = list.current.find((h) => h.id === id);
    const f = frame.current;
    if (!line?.onMove || !f) return false;
    grab.current = { id, price: line.price, offset: f.y(line.price) - y };
    scene.current.range = f.range;
    scene.current.cross = null;
    return true;
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const p = at(e);
    if ((e.target as Element).closest("[data-pull]") && shape?.pull && frame.current?.block) {
      pulling.current = { x: p.x, width: frame.current.block.width, set: shape.pull() };
      scene.current.range = frame.current.range;
      scene.current.cross = null;
      box.current!.setPointerCapture(e.pointerId);
      return;
    }
    const chip = (e.target as Element).closest<HTMLElement>("[data-line]");
    if ((e.target as Element).closest("[data-remove]")) return;
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { distance: Math.abs(a.x - b.x) + Math.abs(a.y - b.y), span: scene.current.view.span };
      pan.current = null;
      return;
    }
    // Near a line is close enough: a finger is not a needle.
    const reach = e.pointerType === "touch" ? 16 : 7;
    const near = chip?.dataset.line ?? list.current.filter((h) => h.onMove && Math.abs(frame.current!.y(h.price) - p.y) < reach)[0]?.id;
    if (near && take(near, p.y)) {
      box.current!.setPointerCapture(e.pointerId);
      return;
    }
    if (chip) return;
    pan.current = { x: p.x, gap: frame.current?.gap ?? scene.current.view.gap, moved: false };
    box.current!.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const p = at(e);
    const f = frame.current;
    if (!f) return;
    if (pulling.current) {
      const { x, width, set } = pulling.current;
      return set(Math.max(0.05, (width + x - p.x) / width));
    }
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p);
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.max(20, Math.abs(a.x - b.x) + Math.abs(a.y - b.y));
      look((pinch.current.span * pinch.current.distance) / distance, scene.current.view.gap);
      return;
    }
    if (grab.current) return drag(f.price(Math.min(f.plot.height, Math.max(0, p.y + grab.current.offset))));
    if (pan.current && Math.abs(p.x - pan.current.x) > 4) pan.current.moved = true;
    if (pan.current?.moved) {
      scene.current.cross = null;
      scene.current.free = true;
      look(scene.current.view.span, pan.current.gap - ((p.x - pan.current.x) / f.plot.width) * scene.current.view.span);
      return;
    }
    if (e.pointerType === "mouse") {
      const over = list.current.some((h) => h.onMove && Math.abs(f.y(h.price) - p.y) < 7);
      box.current!.style.cursor = over ? "ns-resize" : "crosshair";
      scene.current.cross = p;
      redraw();
    }
  };
  const drop = () => {
    const held = grab.current;
    grab.current = null;
    scene.current.range = scale ?? null;
    if (held) list.current.find((h) => h.id === held.id)?.onDrop?.(held.price);
    redraw();
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    pinch.current = null;
    if (pulling.current) {
      pulling.current = null;
      scene.current.range = scale ?? null;
      redraw();
      return;
    }
    if (grab.current) drop();
    // A tap shows the numbers of one candle, another tap hides them.
    else if (pan.current && !pan.current.moved && e.pointerType !== "mouse" && e.type === "pointerup") {
      scene.current.cross = scene.current.cross ? null : at(e);
      redraw();
    }
    pan.current = null;
  };
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const { span } = scene.current.view;
    const gap = frame.current?.gap ?? 0;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      scene.current.free = true;
      look(span, gap + span * (e.key === "ArrowLeft" ? -0.1 : 0.1));
    } else if (e.key === "+" || e.key === "=") zoomAt(0.8);
    else if (e.key === "-") zoomAt(1.25);
    else return;
    e.preventDefault();
  };

  const nudging = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nudge = (h: Handle, e: KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    const step = steps[e.key];
    if (!step || !h.onMove) return;
    e.preventDefault();
    const price = (grab.current?.id === h.id ? grab.current.price : h.price) * (1 + step * 0.0005);
    grab.current = { id: h.id, price, offset: 0 };
    drag(price);
    clearTimeout(nudging.current);
    nudging.current = setTimeout(drop, 600);
  };

  return (
    <div
      ref={box}
      role="group"
      tabIndex={0}
      aria-label={words.chartLabel.replace("{coin}", coin)}
      className="paper-chart"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={() => {
        scene.current.cross = null;
        redraw();
      }}
      onDoubleClick={() => {
        scene.current.free = false;
        look(DEFAULT_VIEW.span, DEFAULT_VIEW.gap);
      }}
      onKeyDown={keys}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {shape?.loss && (
        <p ref={lossBox} className="paper-money" data-tone="down">
          <b className="num">{shape.loss.text}</b>
          <span>{shape.loss.note}</span>
        </p>
      )}
      {shape?.gain && (
        <p ref={gainBox} className="paper-money" data-tone="up">
          <b className="num">{shape.gain.text}</b>
          <span>{shape.gain.note}</span>
        </p>
      )}
      {shape?.pull && (
        <div
          ref={pullBox}
          data-pull
          role="slider"
          tabIndex={0}
          aria-label={words.block.pull}
          aria-orientation="horizontal"
          aria-valuenow={Math.round(shape.qty * shape.entry)}
          aria-valuetext={shape.size}
          title={words.block.pull}
          className="paper-pull"
          onKeyDown={(e) => {
            const way = ({ ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 } as Record<string, 1 | -1>)[e.key];
            if (!way) return;
            e.preventDefault();
            shape.pull!()(way > 0 ? 1.1 : 0.9, way);
          }}
        >
          <i aria-hidden />
        </div>
      )}
      {handles.map((h) => (
        <div
          key={h.id}
          data-line={h.id}
          data-tone={h.tone}
          data-fixed={h.onMove ? undefined : ""}
          data-always={h.always ? "" : undefined}
          data-only={h.tone === "up" && handles.filter((x) => x.tone === "up").length === 1 ? "" : undefined}
          className="paper-chip"
          ref={(el) => {
            if (el) chips.current.set(h.id, el);
            else chips.current.delete(h.id);
          }}
        >
          <span
            className="paper-chip-grab"
            {...(h.onMove && {
              role: "slider",
              tabIndex: 0,
              "aria-label": h.label,
              "aria-orientation": "vertical" as const,
              "aria-valuenow": h.price,
              "aria-valuetext": `${h.price}${h.detail ? `, ${h.detail}` : ""}`,
              onKeyDown: (e: KeyboardEvent) => nudge(h, e),
            })}
          >
            {h.onMove && <i aria-hidden className="paper-grip" />}
            <b>{h.label}</b>
            {h.hint && <span className="paper-chip-hint">{h.hint}</span>}
            {h.detail && <span className="paper-chip-money num">{h.detail}</span>}
          </span>
          {h.onRemove && (
            <button type="button" data-remove aria-label={words.remove.replace("{what}", h.label)} onClick={h.onRemove}>
              ×
            </button>
          )}
        </div>
      ))}
      {empty && (
        <p role="status" className="absolute inset-0 grid place-content-center px-6 text-center font-semibold">
          {empty}
        </p>
      )}
    </div>
  );
}
