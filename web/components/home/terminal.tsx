"use client";

import { useEffect, useRef, useState } from "react";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { useMotionAllowed } from "@/lib/ui/motion";
import { seeded } from "@/lib/ui/random";
import { breakout, clamp01, HITS, LEVELS, mix, priceText, setup, winning, type Bar } from "@/lib/ui/trade";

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
const stopFor = [LEVELS.stop, LEVELS.stop, LEVELS.entry, LEVELS.tp1, LEVELS.tp1];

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
  const y = (v: number) => ((TOP - v) / (TOP - BOTTOM)) * h;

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

/** The glass terminal: one example trade from waiting to TP3, on repeat. */
export function Terminal({ copy, example, note }: { copy: HomeCopy["scene2Hero"]["terminal"]; example: string; note: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const price = useRef<HTMLSpanElement>(null);
  const start = useRef<number | null>(null);
  const [step, setStep] = useState(4);
  const moving = useMotionAllowed();

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let frame = 0;
    let shown = -1;
    let hitAt = 0;
    let stop: number = LEVELS.stop;
    let last = 0;
    const paint = (time: number, still: boolean) => {
      start.current ??= time + 1400;
      const t = still ? LENGTH : (((time - start.current) / 1000) % LENGTH + LENGTH) % LENGTH;
      const head = headAt(time < start.current && !still ? 0 : t);
      const now = stageAt(head);
      if (now !== shown) {
        if (now < shown) stop = LEVELS.stop;
        shown = now;
        hitAt = time;
        setStep(now);
      }
      stop = still ? stopFor[4] : mix(stop, stopFor[now], 1 - Math.exp((-(time - last) / 1000) * 5));
      last = time;
      draw(node, head, stop, still ? 9 : (time - hitAt) / 1000, 0.5 + 0.5 * Math.sin(time / 160));
      const i = Math.min(bars.length, Math.ceil(head)) - 1;
      if (price.current) price.current.textContent = priceText(mix(bars[i].open, bars[i].close, clamp01(head - i)));
    };
    if (!moving) {
      paint(0, true);
      const redraw = new ResizeObserver(() => paint(0, true));
      redraw.observe(node);
      return () => redraw.disconnect();
    }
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

  return (
    <div className="terminal-in" style={{ filter: "drop-shadow(0 30px 70px rgb(255 107 26 / 0.28))" }}>
      <div className="glass overflow-hidden p-4 md:p-5" style={{ clipPath: "polygon(22px 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%, 0 22px)" }}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pl-3">
          <span className="mono font-bold">{copy.title}</span>
          <span className="tag tag-up">{copy.direction}</span>
          <span className="tag tag-example ml-auto">{example}</span>
        </div>
        <p className="mt-1 flex items-baseline justify-between gap-3 pl-3">
          <span className="text-muted">{copy.pattern}</span>
          <span className="mono text-2xl font-bold">
            <span className="sr-only">{copy.labels.price} </span>
            <span ref={price}>{priceText(LEVELS.tp3)}</span>
          </span>
        </p>
        <canvas ref={canvas} role="img" aria-label={copy.altText} className="mono mt-2 block h-52 w-full md:h-[19rem]" />
        <ol className="mono mt-3 grid gap-1 text-sm">
          {copy.log.map((l, i) => (
            <li key={l.at} className={`flex gap-2 transition-all duration-300 max-md:data-[off=true]:hidden ${i === step ? "text-gold" : i < step ? "text-fg" : "text-muted/60"}`} data-off={Math.abs(i - step) > 1 && !(step === 0 && i < 3) && !(step === 4 && i > 1)}>
              <span aria-hidden>{i < step ? "✓" : i === step ? "▸" : "·"}</span>
              {l.text}
            </li>
          ))}
        </ol>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-sm text-muted">{note}</p>
          <button type="button" className="link min-h-11 shrink-0 pr-3 text-sm" onClick={() => (start.current = performance.now())}>
            {copy.replay}
          </button>
        </div>
      </div>
    </div>
  );
}
