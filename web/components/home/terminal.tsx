"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { useMotionAllowed } from "@/lib/ui/motion";
import { seeded } from "@/lib/ui/random";
import { breakout, clamp01, HITS, LEVELS, mix, priceOf, priceText, setup, winning, type Bar } from "@/lib/ui/trade";

const bars: Bar[] = [...setup.slice(4), breakout, ...winning];
const ENTRY_AT = setup.length - 4 + 0.75;
const FIRST = setup.length - 4;
const LENGTH = 13;
const TOP = 19.6;
const BOTTOM = -0.8;
const stages = ["waiting", "active", "tp1", "tp2", "tp3"] as const;

/** How many bars have formed, `t` seconds into the loop. Slows down around each target. */
function headAt(t: number) {
  const marks: [number, number][] = [
    [0, 9],
    [2.6, FIRST],
    [3.4, FIRST + 1],
    [5.2, FIRST + 1 + HITS.tp1],
    [6, FIRST + 1 + HITS.tp1],
    [7.6, FIRST + 1 + HITS.tp2],
    [8.4, FIRST + 1 + HITS.tp2],
    [10, FIRST + 1 + HITS.tp3],
    [LENGTH, FIRST + 1 + HITS.tp3],
  ];
  const i = Math.max(1, marks.findIndex(([at]) => at >= t));
  const [[a, from], [b, to]] = [marks[i - 1], marks[i] ?? marks[marks.length - 1]];
  return mix(from, to, clamp01((t - a) / (b - a || 1)));
}

const stageAt = (head: number) => {
  if (head < ENTRY_AT) return 0;
  const won = head - FIRST - 1;
  return won >= HITS.tp3 ? 4 : won >= HITS.tp2 ? 3 : won >= HITS.tp1 ? 2 : 1;
};
/** Where the stop stands in each stage. The visitor can move the first one. */
const stopFor = (step: number, first: number) => [first, first, LEVELS.entry, LEVELS.tp1, LEVELS.tp1][step];
/** Seconds into the loop with the plan drawn and nothing filled yet: the moment to choose a stop. */
const PLANNING = 2.5;
const RUN = 10;
const RISK = 500;
const FEES = 0.002;
const yOf = (v: number, h: number) => ((TOP - v) / (TOP - BOTTOM)) * h;

const rand = seeded(5);
const sparks = Array.from({ length: 46 }, () => ({ angle: rand() * Math.PI * 2, speed: 30 + rand() * 130, size: 0.8 + rand() * 2 }));

function draw(canvas: HTMLCanvasElement, head: number, stop: number, sinceHit: number, glow: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ratio = Math.min(2, window.devicePixelRatio);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (canvas.width !== Math.round(w * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const plot = w - 74;
  const slot = plot / (bars.length + 1);
  const x = (i: number) => (i + 0.8) * slot;
  const y = (v: number) => yOf(v, h);

  ctx.strokeStyle = "rgb(255 200 130 / 0.07)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (h * i) / 6);
    ctx.lineTo(w, (h * i) / 6);
    ctx.stroke();
  }

  const now = stageAt(head);
  const lines = clamp01((head - FIRST + 1.2) / 1.2);
  ctx.font = `600 12px ${getComputedStyle(canvas).fontFamily}`;
  ctx.textBaseline = "middle";
  const line = (v: number, color: string, text: string, strong: boolean) => {
    ctx.globalAlpha = lines;
    ctx.strokeStyle = color;
    ctx.setLineDash(strong ? [] : [5, 5]);
    ctx.shadowColor = color;
    ctx.shadowBlur = strong ? 12 : 0;
    ctx.beginPath();
    ctx.moveTo(plot, y(v));
    ctx.lineTo(plot - lines * (plot - x(FIRST - 9)), y(v));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.fillText(text, plot + 8, y(v));
    ctx.globalAlpha = 1;
  };
  line(LEVELS.tp3, "#19f58c", "TP3", now >= 4);
  line(LEVELS.tp2, "#19f58c", "TP2", now >= 3);
  if (Math.abs(stop - LEVELS.tp1) > 0.9) line(LEVELS.tp1, "#19f58c", "TP1", now >= 2);
  if (Math.abs(stop - LEVELS.entry) > 0.9) line(LEVELS.entry, "#ffc53d", "Entry", now >= 1);
  line(stop, "#ff4a68", "Stop", true);

  let tip = 0;
  bars.forEach((b, i) => {
    const grow = clamp01(head - i);
    if (!grow) return;
    const close = mix(b.open, b.close, grow);
    const color = b.close >= b.open ? "#19f58c" : "#ff4a68";
    const hot = Math.max(0, 1 - (head - i - 1) / 2.5) * (grow < 1 || head - i < 2 ? 1 : 0.6);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 5 + 20 * clamp01(hot);
    const high = Math.max(b.open, close) + (b.high - Math.max(b.open, b.close)) * grow;
    const low = Math.min(b.open, close) - (Math.min(b.open, b.close) - b.low) * grow;
    ctx.fillRect(x(i) - 0.75, y(high), 1.5, y(low) - y(high));
    ctx.fillRect(x(i) - slot * 0.32, y(Math.max(b.open, close)), slot * 0.64, Math.max(2, Math.abs(y(b.open) - y(close))));
    tip = close;
  });
  ctx.shadowBlur = 0;

  ctx.fillStyle = `rgb(255 240 210 / ${0.5 + 0.5 * glow})`;
  ctx.beginPath();
  ctx.arc(x(Math.ceil(head) - 1), y(tip), 3 + glow * 2, 0, 7);
  ctx.fill();

  if (now >= 2 && sinceHit < 1.1) {
    const [cx, cy] = [x(FIRST + HITS[stages[now] as "tp1"]), y(LEVELS[stages[now] as "tp1"])];
    const out = 1 - Math.pow(1 - sinceHit / 1.1, 3);
    ctx.globalAlpha = 1 - sinceHit / 1.1;
    for (const s of sparks) {
      ctx.fillStyle = s.size > 1.8 ? "#ffc53d" : "#b9ffdc";
      ctx.fillRect(cx + Math.cos(s.angle) * s.speed * out, cy + Math.sin(s.angle) * s.speed * out + sinceHit * sinceHit * 34, s.size * 1.6, s.size * 1.6);
    }
    ctx.strokeStyle = "#ffc53d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, out * 70, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

interface Words {
  scrub: string;
  stop: string;
  /** {away} and {size} */
  risk: string;
  grab: string;
}

/** The glass terminal: one example trade. It plays by itself until someone takes the price or the stop in hand. */
export function Terminal({ copy, words, example, note }: { copy: HomeCopy["scene2Hero"]["terminal"]; words: Words; example: string; note: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const price = useRef<HTMLSpanElement>(null);
  const scrub = useRef<HTMLInputElement>(null);
  const start = useRef<number | null>(null);
  /** Seconds into the trade, once the visitor has taken over. */
  const held = useRef<number | null>(null);
  const first = useRef<number>(LEVELS.stop);
  const repaint = useRef(() => {});
  const drag = useRef<{ what: "time" | "stop"; x: number; from: number } | null>(null);
  const [step, setStep] = useState(4);
  const [stopAt, setStopAt] = useState<number>(LEVELS.stop);
  const moving = useMotionAllowed();

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let frame = 0;
    let shown = -1;
    let hitAt = 0;
    let stop: number = first.current;
    let last = 0;
    const paint = (time: number, still: boolean) => {
      start.current ??= time + 1400;
      const t = held.current ?? (still ? LENGTH : (((time - start.current) / 1000) % LENGTH + LENGTH) % LENGTH);
      const head = headAt(held.current === null && time < start.current && !still ? 0 : t);
      const now = stageAt(head);
      if (now !== shown) {
        if (now < shown) stop = stopFor(now, first.current);
        shown = now;
        hitAt = time;
        setStep(now);
      }
      const goal = stopFor(now, first.current);
      stop = still || now < 2 ? goal : mix(stop, goal, 1 - Math.exp((-(time - last) / 1000) * 5));
      last = time;
      draw(node, head, stop, still ? 9 : (time - hitAt) / 1000, 0.5 + 0.5 * Math.sin(time / 160));
      const i = Math.min(bars.length, Math.ceil(head)) - 1;
      if (price.current) price.current.textContent = priceText(mix(bars[i].open, bars[i].close, clamp01(head - i)));
      if (scrub.current && held.current === null) scrub.current.value = String(Math.min(RUN, t));
    };
    if (!moving) {
      repaint.current = () => paint(0, true);
      const redraw = new ResizeObserver(() => paint(0, true));
      redraw.observe(node);
      return () => redraw.disconnect();
    }
    repaint.current = () => {};
    const loop = (time: number) => {
      paint(time, false);
      frame = requestAnimationFrame(loop);
    };
    const visible = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(loop);
    });
    visible.observe(node);
    return () => {
      visible.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [moving]);

  const go = (t: number) => {
    held.current = Math.min(RUN, Math.max(0, t));
    if (scrub.current) scrub.current.value = String(held.current);
    repaint.current();
  };
  const moveStop = (v: number) => {
    first.current = Math.min(8.9, Math.max(4.6, v));
    setStopAt(first.current);
    // Before the entry is the only time a stop is chosen, so the trade goes back to that moment.
    go(PLANNING);
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const near = step < 2 && Math.abs(e.clientY - box.top - yOf(first.current, box.height)) < 16;
    const now = held.current ?? Number(scrub.current?.value ?? 0);
    drag.current = { what: near && e.pointerType === "mouse" ? "stop" : "time", x: e.clientX, from: now };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const d = drag.current;
    if (!d) {
      const near = step < 2 && Math.abs(e.clientY - box.top - yOf(first.current, box.height)) < 16;
      e.currentTarget.style.cursor = near ? "ns-resize" : "ew-resize";
      return;
    }
    if (d.what === "stop") moveStop(TOP - ((e.clientY - box.top) / box.height) * (TOP - BOTTOM));
    else if (Math.abs(e.clientX - d.x) > 3) go(d.from + ((e.clientX - d.x) / (box.width - 74)) * RUN * 1.2);
  };
  const drop = () => void (drag.current = null);

  const away = (priceOf(LEVELS.entry) - priceOf(stopAt)) / priceOf(LEVELS.entry);
  const size = Math.round(RISK / (away + FEES) / 100) * 100;
  return (
    <div className="terminal-in" style={{ filter: "drop-shadow(0 30px 70px rgb(255 107 26 / 0.28))" }}>
      <div className="glass overflow-hidden p-4 md:p-5" style={{ clipPath: "polygon(22px 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%, 0 22px)" }}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pl-3">
          <span className="num font-bold">{copy.title}</span>
          <span className="tag tag-up">{copy.direction}</span>
          <span className="text-muted">{copy.pattern}</span>
          <span className="tag tag-example ml-auto">{example}</span>
        </div>
        <p className="num mt-1 flex items-baseline justify-between gap-3 pl-3">
          <span className="text-gold" role="status">
            {copy.log[step].text.replace(priceText(LEVELS.stop), priceText(stopAt))}
          </span>
          <span className="text-2xl font-bold">
            <span className="sr-only">{copy.labels.price} </span>
            <span ref={price}>{priceText(LEVELS.tp3)}</span>
          </span>
        </p>
        <canvas ref={canvas} role="img" aria-label={copy.altText} onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} className="num mt-2 block h-48 w-full touch-pan-y select-none md:h-[17rem]" />
        <label className="mt-2 grid grid-cols-[4.5rem_1fr] items-center gap-3 font-semibold">
          {words.scrub}
          <input ref={scrub} type="range" min={0} max={RUN} step={0.05} defaultValue={RUN} onChange={(e) => go(Number(e.target.value))} className="slider w-full" />
        </label>
        <label className="grid grid-cols-[4.5rem_1fr] items-center gap-3 font-semibold text-[var(--down-text)]">
          {words.stop}
          <input type="range" min={4.6} max={8.9} step={0.1} value={stopAt} aria-valuetext={priceText(stopAt)} onChange={(e) => moveStop(Number(e.target.value))} className="slider w-full" />
        </label>
        <p className="num mt-1">
          {fill(words.risk, { stop: priceText(stopAt), away: `${(away * 100).toFixed(1)}%`, size: `₹${size.toLocaleString("en-IN")}` })}
        </p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {words.grab} {note}.
          </p>
          <button
            type="button"
            className="link min-h-11 shrink-0 pr-3"
            onClick={() => {
              held.current = null;
              start.current = performance.now();
              repaint.current();
            }}
          >
            {copy.replay}
          </button>
        </div>
      </div>
    </div>
  );
}
