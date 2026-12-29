"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { GameGuess } from "@/lib/contracts";
import { bodyBox, isUp, layoutChart, VIEW_W, type ChartLayout, type Ohlc } from "@/lib/ui/chart";
import { motionAllowed } from "@/lib/ui/motion";
import { fitCanvas, powderLine, powderOutline, powderPuff, powderRect, type Ctx, type Rand } from "@/lib/ui/powder";
import { seeded } from "@/lib/ui/random";

interface Colors {
  up: string;
  down: string;
  rice: string;
}

function readColors(el: Element): Colors {
  const css = getComputedStyle(el);
  const get = (name: string) => css.getPropertyValue(name).trim();
  return { up: get("--p-up"), down: get("--p-down"), rice: get("--p-rice") };
}

/** One candle in powder. Falling candles keep the wick line through the body, so colour is not the only clue. */
function powderCandle(ctx: Ctx, c: Ohlc, x: number, l: ChartLayout, colors: Colors, r: Rand) {
  const { top, height } = bodyBox(c, l);
  const left = x - l.body / 2;
  const line = Math.min(2, l.body * 0.16);
  powderLine(ctx, x, l.y(c.high), x, l.y(c.low), line, colors.rice, r);
  powderRect(ctx, left, top, l.body, height, isUp(c) ? colors.up : colors.down, r);
  powderOutline(ctx, left, top, l.body, height, line * 0.8, colors.rice, r);
  if (!isUp(c) && height > 8) powderLine(ctx, x, top, x, top + height, line * 0.7, colors.rice, r);
}

/** Plain candle for the server-rendered picture that shows before any script runs. */
export function FlatCandle({ c, x, l }: { c: Ohlc; x: number; l: ChartLayout }) {
  const { top, height } = bodyBox(c, l);
  const up = isUp(c);
  return (
    <g>
      <line x1={x} x2={x} y1={l.y(c.high)} y2={l.y(c.low)} stroke="var(--p-rice)" strokeWidth="1.6" />
      <rect x={x - l.body / 2} y={top} width={l.body} height={height} fill={up ? "var(--p-up)" : "var(--p-down)"} stroke="var(--p-rice)" strokeWidth="1" />
      {!up && height > 8 && <line x1={x} x2={x} y1={top} y2={top + height} stroke="var(--p-rice)" strokeWidth="1.2" />}
    </g>
  );
}

interface Props {
  candles: Ohlc[];
  /** What the chart shows, in words. */
  label: string;
  /** Leaves room on the right for the hidden candle and lets the visitor draw it. */
  drawable?: boolean;
  onDraw?: (guess: GameGuess | null) => void;
  /** The hidden candle, once the answer is known. */
  revealed?: Ohlc | null;
  height?: number;
  include?: number[];
  /** SVG drawn above the powder, in chart units. */
  children?: (l: ChartLayout) => ReactNode;
}

const AFTER = 4;

export function PowderChart({ candles, label, drawable = false, onDraw, revealed = null, height = 270, include, children }: Props) {
  const base = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const [painted, setPainted] = useState(false);
  const includeKey = include?.join();
  const l = useMemo(
    () => layoutChart(candles, { height, after: drawable ? AFTER : 0, include: includeKey ? includeKey.split(",").map(Number) : [] }),
    [candles, height, drawable, includeKey],
  );

  // Pour the chart, left to right, then stop.
  useEffect(() => {
    const canvas = base.current;
    if (!canvas) return;
    let frame = 0;
    let lastWidth = 0;
    const paint = (animate: boolean) => {
      cancelAnimationFrame(frame);
      const fit = fitCanvas(canvas);
      if (!fit) return;
      lastWidth = fit.w;
      const { ctx } = fit;
      ctx.scale(fit.w / VIEW_W, fit.w / VIEW_W);
      const colors = readColors(canvas);
      const r = seeded(candles.length * 97 + Math.round(candles[0].open));
      let i = 0;
      const step = () => {
        const batch = animate ? 1 : candles.length;
        for (let n = 0; n < batch && i < candles.length; n++, i++) powderCandle(ctx, candles[i], l.x(i), l, colors, r);
        if (i < candles.length) frame = requestAnimationFrame(step);
        else setPainted(true);
      };
      step();
    };
    const resize = new ResizeObserver(() => {
      if (lastWidth && Math.abs(canvas.clientWidth - lastWidth) > 1) paint(false);
    });
    // Charts further down the page cost nothing until they are close to the screen.
    const visible = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        visible.disconnect();
        paint(motionAllowed());
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    resize.observe(canvas);
    visible.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visible.disconnect();
    };
  }, [candles, l]);

  // Pour the hidden candle once the answer arrives.
  useEffect(() => {
    const canvas = top.current;
    if (!canvas) return;
    const fit = fitCanvas(canvas);
    if (!fit || !revealed) return;
    const { ctx } = fit;
    ctx.scale(fit.w / VIEW_W, fit.w / VIEW_W);
    const colors = readColors(canvas);
    const r = seeded(11);
    const x = l.x(candles.length + 1);
    const wide = { ...l, body: l.body * 1.5 };
    const { top: y0, height: h } = bodyBox(revealed, l);
    const color = isUp(revealed) ? colors.up : colors.down;
    const finish = () => {
      ctx.clearRect(0, 0, VIEW_W, l.height);
      powderPuff(ctx, x, y0 + h / 2, 34, color, r, 0.35);
      powderCandle(ctx, revealed, x, wide, colors, r);
    };
    if (!motionAllowed()) return finish();
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 420);
      if (t >= 1) return finish();
      const reach = Math.max(1.5, h * t);
      const y = isUp(revealed) ? y0 + h - reach : y0;
      ctx.clearRect(0, 0, VIEW_W, l.height);
      powderRect(ctx, x - wide.body / 2, y, wide.body, reach, color, r);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [revealed, l, candles.length]);

  // Finger drawing.
  const pen = useRef<{ ctx: Ctx; colors: Colors; r: Rand; box: DOMRect; y: number; from: number } | null>(null);
  const lastY = l.y(candles[candles.length - 1].close);
  const toChart = (e: PointerEvent, box: DOMRect) => {
    const k = VIEW_W / box.width;
    return { x: (e.clientX - box.left) * k, y: (e.clientY - box.top) * k };
  };
  const sprinkle = (e: PointerEvent) => {
    const p = pen.current;
    if (!p) return;
    const { x, y } = toChart(e, p.box);
    powderPuff(p.ctx, x, y, 11, y < lastY ? p.colors.up : p.colors.down, p.r, 1.4);
    p.y = y;
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const canvas = top.current;
    const fit = canvas && fitCanvas(canvas);
    if (!canvas || !fit) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fit.ctx.scale(fit.w / VIEW_W, fit.w / VIEW_W);
    const box = canvas.getBoundingClientRect();
    const { y } = toChart(e, box);
    pen.current = { ctx: fit.ctx, colors: readColors(canvas), r: Math.random, box, y, from: y };
    sprinkle(e);
  };
  const onUp = () => {
    const p = pen.current;
    if (!p) return;
    pen.current = null;
    const moved = p.from - p.y;
    onDraw?.(Math.abs(moved) < 12 ? null : moved > 0 ? "up" : "down");
  };
  const onCancel = () => {
    pen.current = null;
    if (top.current) fitCanvas(top.current);
  };

  const zoneX = l.x(candles.length - 0.5) + 4;
  const zoneW = VIEW_W - zoneX - 4;
  const dots = Array.from({ length: Math.floor(VIEW_W / 20) }, (_, i) => i * 20 + 10);
  const rows = Array.from({ length: Math.floor(l.height / 20) }, (_, i) => i * 20 + 10);

  return (
    <div className="relative select-none" style={{ aspectRatio: `${VIEW_W} / ${l.height}` }}>
      <svg viewBox={`0 0 ${VIEW_W} ${l.height}`} role="img" aria-label={label} className="absolute inset-0 size-full">
        <path d={rows.map((y) => dots.map((x) => `M${x} ${y}h0`).join("")).join("")} stroke="var(--rule)" strokeWidth="2" strokeLinecap="round" />
        <g opacity={painted ? 0 : 1}>
          {candles.map((c, i) => (
            <FlatCandle key={i} c={c} x={l.x(i)} l={l} />
          ))}
        </g>
      </svg>
      <canvas ref={base} aria-hidden="true" className="absolute inset-0 size-full" />
      {(drawable || children) && (
        <svg viewBox={`0 0 ${VIEW_W} ${l.height}`} aria-hidden="true" className="absolute inset-0 size-full">
          {drawable && !revealed && (
            <g fill="none" stroke="var(--p-accent)" strokeWidth="3" strokeLinecap="round">
              <rect x={zoneX} y={6} width={zoneW} height={l.height - 12} rx="6" strokeDasharray="0.1 8" />
              <path d={`M${zoneX + 10} ${lastY}H${zoneX + zoneW - 10}`} strokeWidth="2" strokeDasharray="0.1 5" />
              {onDraw && (
                <g strokeWidth="3.5">
                  <path d={`M${zoneX + zoneW / 2 - 8} ${Math.max(34, lastY - 22)}l8 -9l8 9`} strokeLinejoin="round" />
                  <path d={`M${zoneX + zoneW / 2 - 8} ${Math.min(l.height - 34, lastY + 22)}l8 9l8 -9`} strokeLinejoin="round" />
                </g>
              )}
            </g>
          )}
          {children?.(l)}
        </svg>
      )}
      {drawable && <canvas ref={top} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />}
      {drawable && onDraw && !revealed && (
        <div
          data-testid="draw-zone"
          className="absolute inset-y-0 right-0 cursor-crosshair touch-none"
          style={{ left: `${(zoneX / VIEW_W) * 100}%` }}
          onPointerDown={onDown}
          onPointerMove={sprinkle}
          onPointerUp={onUp}
          onPointerCancel={onCancel}
        />
      )}
    </div>
  );
}
