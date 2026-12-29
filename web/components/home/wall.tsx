"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Shape, type PatternCard } from "@/components/patterns/library";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import type { Locale } from "@/lib/contracts";
import { motionAllowed } from "@/lib/ui/motion";
import { useNear } from "@/lib/ui/near";
import { seeded } from "@/lib/ui/random";
import { ramp, smooth } from "@/lib/ui/trade";
import { BigTitle } from "./lower/big-title";
import { useMoving, useScrub } from "./lower/scrub";

const ROWS = 3;
const NOT_YET = { up: "", down: "", lines: "" };
type Filter = keyof HomeCopy["scene8Patterns"]["filters"];

/** One pattern in loose pieces. Each candle flies in from its own corner and finds its place. */
function Shatter({ p }: { p: PatternCard }) {
  const rand = seeded(p.slug.length * 31 + p.cases);
  // Each candle in the path is a wick and a body: two subpaths.
  const pieces = (d: string, tone: string) => (d.match(/M[^M]*M[^M]*/g) ?? []).map((path) => ({ path, tone }));
  const all = [...pieces(p.up, "var(--up)"), ...pieces(p.down, "var(--down)")];
  return (
    <svg viewBox="0 0 160 90" aria-hidden className="shatter h-full w-full overflow-visible">
      {all.map((c, i) => (
        <path key={i} d={c.path} fill={c.tone} style={{ "--dx": `${((rand() - 0.5) * 260).toFixed(0)}px`, "--dy": `${((rand() - 0.5) * 200).toFixed(0)}px`, "--spin": `${((rand() - 0.5) * 540).toFixed(0)}deg`, "--wait": `${(rand() * 0.25).toFixed(2)}s` } as CSSProperties} />
      ))}
      <path d={p.lines} pathLength={1} className="shatter-line" />
    </svg>
  );
}

/** All 45 on the inside of a sphere, with the visitor flying into the middle. Drag to spin it, tap one to build it. */
export function Wall({ copy, words: w, patterns, locale }: { copy: HomeCopy["scene8Patterns"]; words: HomeWords["wall"]; patterns: PatternCard[]; locale: Locale }) {
  const columns = Math.ceil(patterns.length / ROWS);
  const slice = 360 / columns;
  const drum = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const dive = useRef(1);
  const moving = useMoving();
  const spin = useRef({ at: 0, pace: 0, goal: null as number | null, held: false, x: 0, begun: 0, touched: false });
  const [picked, setPicked] = useState(patterns.find((p) => p.slug === "bull-flag") ?? patterns[0]);
  // 45 drawings are most of a page. They are drawn in the browser on the way down, not sent as markup.
  const near = useNear(box);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      const step = Math.min(50, now - last) / 16.7;
      last = now;
      const s = spin.current;
      if (s.goal !== null) {
        s.at += (s.goal - s.at) * Math.min(1, 0.12 * step);
        if (Math.abs(s.goal - s.at) < 0.05) s.goal = null;
      } else if (!s.held) {
        s.at += s.pace * step;
        s.pace *= Math.pow(0.94, step);
        // It drifts until someone takes hold of it.
        if (!s.touched && motionAllowed()) s.at -= 0.045 * step;
      }
      if (drum.current) drum.current.style.transform = `translateZ(calc(var(--r) * ${(dive.current * 1.9 - 0.9).toFixed(3)})) rotateX(${((1 - dive.current) * -38).toFixed(2)}deg) rotateY(${(-s.at + (1 - dive.current) * 120).toFixed(2)}deg)`;
      frame = requestAnimationFrame(loop);
    };
    const watch = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(loop);
    });
    watch.observe(host);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  useScrub(box, moving, ({ pass }) => {
    dive.current = smooth(ramp(pass, 0.08, 0.5));
    box.current?.style.setProperty("--dive", dive.current.toFixed(3));
  });
  const nudge = (by: number) => {
    const s = spin.current;
    s.touched = true;
    s.goal = (s.goal ?? s.at) + by;
  };
  /** Brings a card to the front by the shortest way round. */
  const face = (column: number, shift: number) => {
    const s = spin.current;
    const want = -(column * slice + shift);
    s.touched = true;
    s.pace = 0;
    s.goal = s.at + ((((want - s.at) % 360) + 540) % 360) - 180;
  };
  const down = (e: PointerEvent) => Object.assign(spin.current, { held: true, x: e.clientX, begun: e.clientX, pace: 0, goal: null, touched: true });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = spin.current;
    if (!s.held) return;
    if (Math.abs(e.clientX - s.begun) > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    s.pace = (e.clientX - s.x) * 0.14;
    s.at += s.pace;
    s.x = e.clientX;
  };
  const up = () => void (spin.current.held = false);
  const fits = (p: PatternCard) => filter === "all" || p.kind === filter || p.direction === filter;
  const verdict = picked.few || picked.worked === null || picked.chance === null ? w.few : picked.worked > picked.chance ? w.above : w.below;

  return (
    <section data-room="patterns" aria-labelledby="wall-title" className="sphere-room relative z-10 overflow-clip pt-24">
      <div className="shell relative z-10 text-center">
        <BigTitle id="wall-title" text={copy.title} className="mx-auto" />
        <p className="lead mx-auto mt-5 max-w-[46ch]">{copy.sub}</p>
        <div role="group" className="mt-6 flex flex-wrap justify-center gap-2">
          {(Object.keys(copy.filters) as Filter[]).map((f) => (
            <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {copy.filters[f]}
            </button>
          ))}
        </div>
      </div>
      <div ref={box} className="wall cursor-grab touch-pan-y select-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onPointerLeave={up}>
        <div ref={drum} className="wall-drum">
          {patterns.map((p, i) => {
            const [column, row] = [Math.floor(i / ROWS), i % ROWS];
            const shift = row === 1 ? slice / 2 : 0;
            return (
              <button
                key={p.slug}
                type="button"
                aria-pressed={picked.slug === p.slug}
                className={`wall-card ${fits(p) ? "" : "wall-dim"}`}
                style={{ "--turn": `${-(column * slice + shift)}deg`, "--row": row - 1 } as CSSProperties}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && face(column, shift)}
                onClick={(e) => {
                  if (e.detail > 0 && Math.abs(e.clientX - spin.current.begun) > 6) return;
                  setPicked(p);
                  face(column, shift);
                }}
              >
                <Shape p={near ? p : NOT_YET} className="h-[calc(100%-2.25rem)] w-full" />
                <span className="block truncate px-2.5 text-left text-base font-semibold leading-9">{p.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="shell relative z-10">
        <div className="flex items-center justify-center gap-3">
          <button type="button" className="chip" aria-label={w.left} onClick={() => nudge(slice * 2)}>
            ←
          </button>
          <p className="text-muted">{copy.hint}</p>
          <button type="button" className="chip" aria-label={w.right} onClick={() => nudge(-slice * 2)}>
            →
          </button>
        </div>
        <div className="hologram">
          <div key={picked.slug} className="wall-build hologram-stage">
            <Shatter p={picked} />
          </div>
          <div aria-live="polite" className="relative">
            <h3 className="big-3">{picked.name}</h3>
            <p className="num mt-4 text-xl">{fill(w.cases, { n: picked.cases.toLocaleString("en-IN") })}</p>
            <p className="mt-1 text-xl font-semibold text-room-2">{verdict}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
              <Link href={picked.href} className="btn btn-solid">
                {w.open}
              </Link>
              <Link href={href(locale, copy.button.href)} className="link inline-flex min-h-11 items-center">
                {copy.button.label}
              </Link>
            </div>
            <Link href={href(locale, copy.study.href)} className="link mt-3 inline-flex min-h-11 items-center">
              {copy.study.label}
            </Link>
            <p className="mt-2 text-base text-muted">{w.model}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
