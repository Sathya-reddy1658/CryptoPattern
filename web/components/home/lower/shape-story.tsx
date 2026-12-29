"use client";

import gsap from "gsap";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Shape, type PatternCard } from "@/components/patterns/library";
import type { Locale } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { follow, placeOf } from "@/lib/ui/place";
import { seeded } from "@/lib/ui/random";
import { breakout, clamp01, FLAG_AT, LEVELS, losing, mix, POLE_AT, ramp, setup, smooth, winning, type Bar } from "@/lib/ui/trade";
import { BigTitle } from "./big-title";
import { goTo, useMoving, useScrub } from "./scrub";

// A busy market before the shape. Invented, like the rest of this chart.
const rand = seeded(4021);
const noise: Bar[] = [];
for (let i = 0, v = 9; i < 44; i++) {
  const next = i === 43 ? 0.6 : v + (rand() - 0.5) * 3.4 + (i > 26 ? -0.42 : Math.sin(i / 3) * 0.7);
  noise.push({ open: v, close: next, high: Math.max(v, next) + rand() * 0.9, low: Math.min(v, next) - rand() * 0.9 });
  v = next;
}
const BEFORE = noise.length;
const known = [...noise, ...setup, breakout];
const END = known.length;
/** What the camera sees in each step: first bar, last bar, lowest and highest price. */
const VIEWS = [
  [BEFORE, END + 1.5, -1.5, 13.2],
  [0, END + 17, -3.5, 20],
  [BEFORE + POLE_AT - 1, END + 21, 0.5, 20.5],
];
const MONEY = 10_000;
const results = { win: MONEY * ((LEVELS.tp3 - LEVELS.entry) / 120 - 0.002), lose: MONEY * ((LEVELS.stop - LEVELS.entry) / 120 - 0.002) };
type Outcome = keyof typeof results;

/** One chart that never leaves the screen. It is a lesson, then a signal, then a practice trade. */
export function ShapeStory({ words: w, flag, example, locale }: { words: HomeWords["shape"]; flag: PatternCard; example: string; locale: Locale }) {
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [trade, setTrade] = useState<{ way: Outcome; over: boolean } | null>(null);
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<(HTMLSpanElement | null)[]>([]);
  const moving = useMoving();
  const cam = useRef({ goal: 0, at: 0, drawn: 1, ran: 0, way: "win" as Outcome, running: false });

  useScrub(root, moving, ({ pin }) => {
    const c = cam.current;
    c.goal = smooth(ramp(pin, 0.26, 0.42)) + smooth(ramp(pin, 0.62, 0.78));
    c.drawn = mix(0.45, 1, ramp(pin, 0, 0.18));
    setStep(Math.round(c.goal));
  });
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const [up, down, gold, soft] = ["#19f58c", "#ff4a68", "#ffc53d", "#ff8095"];
    let old = "";
    const draw = () => {
      const c = cam.current;
      const box = placeOf(el);
      if (box.top > window.innerHeight || box.bottom < 0) return;
      c.at = moving ? c.at + (c.goal - c.at) * 0.16 : c.goal;
      if (Math.abs(c.at - c.goal) < 0.002) c.at = c.goal;
      const path = c.way === "win" ? winning : losing;
      if (c.running) {
        c.ran = moving ? Math.min(path.length, c.ran + 0.075) : path.length;
        if (c.ran === path.length) {
          c.running = false;
          setTrade({ way: c.way, over: true });
        }
      }
      const key = [c.at.toFixed(3), c.drawn.toFixed(3), c.ran.toFixed(2), box.width, box.height].join();
      if (key === old) return;
      old = key;
      const ratio = Math.min(2, window.devicePixelRatio);
      const [W, H] = [box.width, box.height];
      if (el.width !== Math.round(W * ratio)) el.width = Math.round(W * ratio);
      if (el.height !== Math.round(H * ratio)) el.height = Math.round(H * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const k = Math.min(1, Math.floor(c.at));
      const [from, end, low, ceiling] = VIEWS[k].map((v, i) => mix(v, VIEWS[k + 1][i], c.at - k));
      // On a phone the names of the prices need more room beside the shape.
      const to = end + (W < 700 ? 19 * (1 - Math.abs(c.at - 1)) : 0);
      // And in the first step the line that explains a bar stands above the shape.
      const high = ceiling + (W < 700 ? 7.5 * Math.max(0, 1 - c.at) : 0);
      const x = (i: number) => ((i + 0.5 - from) / (to - from)) * W;
      const y = (v: number) => (1 - (v - low) / (high - low)) * H;
      const wide = (W / (to - from)) * 0.66;
      const spot = 1 - Math.abs(c.at - 1);
      const shape = BEFORE + POLE_AT;
      // The light that finds the shape in the crowd.
      if (spot > 0.02) {
        const glow = ctx.createLinearGradient(x(shape) - 30, 0, x(END) + 30, 0);
        glow.addColorStop(0, "rgb(255 197 61 / 0)");
        glow.addColorStop(0.5, `rgb(255 197 61 / ${0.34 * spot})`);
        glow.addColorStop(1, "rgb(255 197 61 / 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x(shape) - 30, 0, x(END) - x(shape) + 60, H);
      }
      // The three prices of the plan, from the second step on.
      const plan = clamp01(c.at * 1.6 - 0.7);
      if (plan > 0) {
        ctx.lineWidth = 3;
        for (const [v, tone] of [[LEVELS.tp3, up], [LEVELS.entry, gold], [LEVELS.stop, soft]] as const) {
          ctx.globalAlpha = plan;
          ctx.strokeStyle = tone;
          ctx.beginPath();
          ctx.moveTo(x(END - 1), y(v));
          ctx.lineTo(mix(x(END - 1), W, plan), y(v));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      const shown = mix(BEFORE, END, c.at > 0.4 ? 1 : c.drawn);
      const bar = (b: Bar, i: number, grow: number) => {
        const close = mix(b.open, b.close, grow);
        const mine = i >= shape;
        ctx.globalAlpha = mine ? 1 : mix(0.9, 0.38, spot);
        ctx.fillStyle = close >= b.open ? up : down;
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = mine ? 14 : 0;
        ctx.fillRect(x(i) - Math.max(1, wide * 0.05), y(mix(b.open, b.high, grow)), Math.max(2, wide * 0.1), y(mix(b.open, b.low, grow)) - y(mix(b.open, b.high, grow)));
        ctx.fillRect(x(i) - wide / 2, Math.min(y(b.open), y(close)), wide, Math.max(2, Math.abs(y(b.open) - y(close))));
      };
      known.forEach((b, i) => i < shown && bar(b, i, clamp01(shown - i)));
      if (c.at > 1.5) path.forEach((b, i) => i < c.ran && bar(b, END + i, clamp01(c.ran - i)));
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      // The two lines a trader draws around the rest.
      const lesson = clamp01(1 - c.at * 2.2) * ramp(c.drawn, 0.85, 1);
      const [f0, f1] = [BEFORE + FLAG_AT, END - 2];
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4;
      ctx.globalAlpha = Math.max(lesson, spot * 0.9);
      for (const lift of [0.62, -0.72]) {
        ctx.beginPath();
        ctx.moveTo(x(f0), y(8.7 + lift));
        ctx.lineTo(x(f1), y(7.95 + lift));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const spots = [
        [x(BEFORE + POLE_AT + 3), y(3), lesson],
        [x((f0 + f1) / 2), y(6.4), lesson],
        [x(END - 1), y(11.4), lesson],
        [W, y(LEVELS.tp3), plan],
        [W, y(LEVELS.entry), plan],
        [W, y(LEVELS.stop), plan],
      ];
      spots.forEach(([a, b, seen], i) => {
        const tag = tags.current[i];
        if (!tag) return;
        tag.style.opacity = seen.toFixed(2);
        tag.style.transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px) translate(${i === 5 ? "-100%, 12%" : i > 2 ? "-100%, -112%" : i === 0 ? "0.9rem, 0" : i === 1 ? "-50%, 0" : "-100%, -50%"})`;
      });
    };
    draw();
    const on = requestAnimationFrame(() => setReady(true));
    const leave = follow(el);
    gsap.ticker.add(draw);
    return () => {
      leave();
      cancelAnimationFrame(on);
      gsap.ticker.remove(draw);
    };
  }, [moving]);

  const go = (i: number) => {
    if (moving) return goTo(root.current, [0.2, 0.52, 0.9][i]);
    cam.current.goal = i;
    setStep(i);
  };
  const buy = () => {
    // The first try fails. Most people press once, and nobody should leave thinking the shape always pays.
    const way: Outcome = trade?.way === "lose" ? "win" : "lose";
    Object.assign(cam.current, { way, ran: 0, running: true });
    setTrade({ way, over: false });
  };
  const links = ["/academy", "/signals", "/paper-trading?symbol=BTCUSDT"];
  const sum = trade?.over ? Math.round(results[trade.way]) : 0;
  return (
    <section ref={root} aria-labelledby="shape-title" data-moving={moving} className="shape-story relative z-10">
      <div className="shape-screen" data-step={step}>
        <div className="shell shape-head">
          <BigTitle id="shape-title" text={w.title} className="shape-title" />
          <p className="shape-sub">{w.sub}</p>
        </div>
        <div className="shape-chart" role="img" aria-label={w.alt}>
          {!ready && <Shape p={flag} className="absolute inset-0 h-full w-full" />}
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
          {[...w.parts, w.plan.profit, w.plan.in, w.plan.out].map((t, i) => (
            <span key={i} ref={(el) => void (tags.current[i] = el)} aria-hidden className={`shape-tag ${i > 2 ? "shape-price" : ""}`} style={{ "--tone": ["#fff", "#fff", "#fff", "var(--up)", "var(--gold)", "var(--down-text)"][i], opacity: 0 } as CSSProperties}>
              {t}
            </span>
          ))}
          <span className="tag tag-example absolute left-5 top-2 lg:left-12">{example}</span>
          {step === 0 && <p className="shape-key">{w.candles}</p>}
        </div>
        <div className="shell shape-panel">
          <div role="group" aria-label={w.title} className="shape-steps">
            {w.steps.map((s, i) => (
              <button key={s.name} type="button" aria-pressed={i === step} onClick={() => go(i)}>
                <b>{i + 1}</b> {s.name}
              </button>
            ))}
          </div>
          {/* All three are in the page, so they can be read without scripts running. Only one shows. */}
          <div aria-live="polite">
            {w.steps.map((s, i) => (
              <div key={s.name} hidden={i !== step} className="shape-now">
                <div>
                  <h3 className="big-3">{s.big}</h3>
                  <p className="mt-2 max-w-[46ch] text-lg leading-snug md:text-xl">{i === 2 && trade?.over ? fill(w[trade.way], { loss: `₹${Math.abs(Math.round(results.lose))}` }) : fill(s.text, { n: Math.round((flag.worked ?? 0) * flag.cases), all: flag.cases })}</p>
                </div>
                {i === 2 && (
                  <div className="shape-trade num">
                    {trade?.over && (
                      <strong className={`display text-5xl md:text-7xl ${sum > 0 ? "text-up" : "text-[var(--down-text)]"}`}>
                        {sum > 0 ? "+" : "−"}₹{Math.abs(sum).toLocaleString("en-IN")}
                      </strong>
                    )}
                    <button type="button" onClick={buy} disabled={trade?.over === false} className="btn btn-solid shape-buy">
                      {trade ? (trade.over ? w.again : w.moving) : w.buy}
                    </button>
                    <span className="text-base text-muted">{w.virtual}</span>
                  </div>
                )}
                <Link href={href(locale, links[i])} className={i === 2 ? "link inline-flex min-h-11 items-center" : "btn btn-solid"}>
                  {s.link}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
