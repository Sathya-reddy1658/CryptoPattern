"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import type { Candle } from "@/lib/contracts";
import { useLiveState, useSeries, type LiveInterval } from "@/lib/live-prices";
import { INTERVAL_MS } from "@/lib/live-prices/types";
import { clampView, DEFAULT_VIEW, drawChart, type ChartLine, type ChartMark, type ChartShape, type Frame, type Scene, type Studies } from "./draw";
import type { PaperWords } from "./words";

export interface Handle extends ChartLine {
  /** For a screen reader: "Stop loss". */
  label: string;
  /** Beside the line: "Wrong: lose". Without it only the line and its price are seen. */
  text?: string;
  /** The amount after the text. */
  detail?: string;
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

/** Names on lines stay this far from the upper edge. */
const TOP = 6;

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
  const pullBox = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene>({
    candles: [],
    lines: [],
    marks: [],
    shape: null,
    room: 0,
    names: 0,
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
    if (pullBox.current && b) {
      const ends = [b.entry, b.floor ?? b.entry, b.top ?? b.entry].map((y) => Math.max(0, Math.min(f.plot.height, y)));
      const [top, bottom] = [Math.min(...ends), Math.max(...ends)];
      Object.assign(pullBox.current.style, { transform: `translate(${b.left}px, ${top}px) translateX(-50%)`, height: `${bottom - top}px`, visibility: "visible" });
    }
    // The names are real sliders. Each stands inside its own area, along the edge it moves. Where it does not fit, all of it
    // stands outside, so a name never crosses the side of the shape.
    const shown = [...scene.current.lines].sort((a, b) => b.price - a.price);
    const places: { el: HTMLElement; line: number; at: number; tall: number }[] = [];
    let above = TOP;
    for (const l of shown) {
      const el = chips.current.get(l.id);
      if (!el) continue;
      const tall = el.offsetHeight;
      const line = f.y(l.price);
      const ends = b ? [b.floor, b.top].filter((v) => v !== null) : [];
      // Towards the middle of the shape. For the entry that is where most of it lies.
      const room = !b ? 0 : Math.abs(b.entry - line) > 1 ? b.entry - line : ends.reduce((sum, v) => sum + v - line, 0);
      const fits = b !== null && Math.abs(room) > tall + 4 && b.width >= el.offsetWidth + 18;
      const under = fits ? room > 0 : room <= 0;
      const at = Math.max(above, line + (under ? 3 : -tall - 3));
      if (el.dataset.named !== undefined) above = at + tall;
      places.push({ el, line, at, tall });
    }
    let below = f.plot.height;
    for (const { el, line, at, tall } of places.reverse()) {
      const y = Math.max(TOP, Math.min(at, below - tall));
      if (el.dataset.named !== undefined) below = y;
      el.style.right = `${f.axis + 10}px`;
      el.style.transform = `translateY(${y}px)`;
      // The handle sits on the line itself, in the middle of the shape.
      el.style.setProperty("--grip-y", `${line - y}px`);
      el.style.setProperty("--grip-x", `${(b?.width ?? 0) / 2 - 10}px`);
      el.dataset.out = String(line < 0 || line > f.plot.height);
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
    // In steps, so a changing digit never moves the candles.
    scene.current.names = Math.ceil(Math.max(0, ...[...chips.current.values()].map((el) => el.offsetWidth)) / 16) * 16;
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
          data-named={h.text ? "" : undefined}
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
              "aria-valuetext": `${h.price}${h.detail ? `, ${h.text} ${h.detail}` : ""}`,
              onKeyDown: (e: KeyboardEvent) => nudge(h, e),
            })}
          >
            {h.onMove && <i aria-hidden className="paper-grip" />}
            {h.text}
            {h.detail && <b className="num">{h.detail}</b>}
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
