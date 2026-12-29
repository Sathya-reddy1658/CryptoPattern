"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useMotionAllowed } from "@/lib/ui/motion";
import type { PatternCopy } from "@/lib/ui/pattern-copy";

/** The price starts in the middle and may go to 4 or 96. */
const START = 50;
const clamp = (v: number) => Math.min(96, Math.max(4, v));
interface Candle {
  now: number;
  high: number;
  low: number;
}
const fresh: Candle = { now: START, high: START, low: START };
/** What stands on the page before anyone touches it: all three sentences are true of it. */
const whole: Candle = { now: 74, high: 92, low: 22 };
const move = (c: Candle, to: number): Candle => ({ now: clamp(to), high: Math.max(c.high, clamp(to)), low: Math.min(c.low, clamp(to)) });
/** The way the price goes when the candle shows itself once. */
const ROAD = [START, 22, 92, 74];

/** One candle. The price is in the reader's hand, and the candle forms from what it does. */
export function FirstCandle({ words: w }: { words: PatternCopy["candle"] }) {
  const [c, setC] = useState(whole);
  const [touched, setTouched] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const moving = useMotionAllowed();

  useEffect(() => {
    const el = stage.current;
    if (!el || !moving || touched) return;
    let frame = 0;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        let begun = 0;
        const step = (time: number) => {
          begun ||= time;
          const t = Math.max(0, (time - begun - 700) / 1500);
          const leg = Math.min(ROAD.length - 2, Math.floor(t));
          const part = Math.min(1, t - leg);
          const to = ROAD[leg] + (ROAD[leg + 1] - ROAD[leg]) * part * part * (3 - 2 * part);
          setC((old) => move(t ? old : fresh, to));
          if (t < ROAD.length - 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [moving, touched]);

  const follow = (e: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    setC((old) => move(old, (1 - (e.clientY - box.top) / box.height) * 100));
  };
  const take = (e: PointerEvent<HTMLElement>) => {
    held.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!touched) setC({ ...fresh });
    setTouched(true);
    follow(e);
  };
  const key = (e: KeyboardEvent) => {
    const by = { ArrowUp: 4, ArrowRight: 4, ArrowDown: -4, ArrowLeft: -4, PageUp: 16, PageDown: -16 }[e.key];
    if (!by) return;
    e.preventDefault();
    setTouched(true);
    setC((old) => move(touched ? old : fresh, (touched ? old.now : START) + by));
  };

  const up = c.now >= START;
  const [top, bottom] = [Math.max(c.now, START), Math.min(c.now, START)];
  const line = c.high - top > 3 || bottom - c.low > 3;
  const says = [
    ["up", w.up, up && c.now > START + 1],
    ["down", w.down, !up && c.now < START - 1],
    ["wick", w.wick, line],
  ] as const;
  return (
    <div className="one">
      <div ref={stage} className="one-stage" data-up={up}>
        <span aria-hidden className="one-start">
          <b>{w.start}</b>
        </span>
        <span aria-hidden className="one-wick" style={{ bottom: `${c.low}%`, height: `${c.high - c.low}%` }} />
        <span aria-hidden className="one-body" style={{ bottom: `${bottom}%`, height: `max(3px, ${top - bottom}%)` }} />
        <span aria-hidden className="one-end" style={{ bottom: `${c.high}%`, opacity: c.high - top > 3 ? 1 : 0 }}>
          {w.high}
        </span>
        <span aria-hidden className="one-end one-low" style={{ bottom: `${c.low}%`, opacity: bottom - c.low > 3 ? 1 : 0 }}>
          {w.low}
        </span>
        <span
          role="slider"
          tabIndex={0}
          aria-label={w.label}
          aria-orientation="vertical"
          aria-valuemin={4}
          aria-valuemax={96}
          aria-valuenow={Math.round(c.now)}
          aria-valuetext={up ? w.up.join(" ") : w.down.join(" ")}
          className="one-hand"
          style={{ bottom: `${c.now}%` }}
          onPointerDown={take}
          onPointerMove={(e) => held.current && follow(e)}
          onPointerUp={() => (held.current = false)}
          onPointerCancel={() => (held.current = false)}
          onKeyDown={key}
        >
          <i aria-hidden>↕</i>
          <b>
            {!touched && <em>{w.drag}</em>}
            {w.now}
          </b>
        </span>
      </div>
      <ul className="one-says">
        {says.map(([name, [word, rest], on]) => (
          <li key={name} data-say={name} data-on={on || undefined}>
            <strong>{word}</strong> {rest}
          </li>
        ))}
        <li>
          <button type="button" className="min-h-11 font-semibold text-room-2 underline underline-offset-4" style={{ visibility: touched ? "visible" : "hidden" }} onClick={() => setC({ ...fresh })}>
            {w.again}
          </button>
        </li>
      </ul>
    </div>
  );
}
