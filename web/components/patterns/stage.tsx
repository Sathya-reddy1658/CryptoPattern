"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useDevice } from "@/lib/ui/capable";
import type { Ohlc } from "@/lib/ui/chart";
import { useMotionAllowed } from "@/lib/ui/motion";
import type { PatternCopy } from "@/lib/ui/pattern-copy";
import { ending, unpack, type StageData } from "@/lib/ui/stage-data";
import type { Fate, StageScene } from "./stage-scene";

export interface StageWords {
  buyers: string;
  sellers: string;
  entry: string;
  stop: string;
  target: string;
  worked: string;
  failed: string;
  chance: string;
  model: string;
  copy: Pick<PatternCopy, "both" | "modelWorks" | "modelFails" | "drag" | "flat" | "solid">;
}

/**
 * The chapters scroll as normal text. Behind them stays one 3D picture that follows where the reader is.
 * Without 3D, without scripts or with animation off, the same chapters stand on the page with flat drawings.
 */
export function Stage({ data, words: w, hero, chapters, fork, cases }: { data: StageData; words: StageWords; hero: ReactNode; chapters: ReactNode[]; fork: ReactNode; cases: ReactNode }) {
  const device = useDevice();
  const moving = useMotionAllowed();
  const [flat, setFlat] = useState(false);
  const [ready, setReady] = useState(false);
  const [fate, setFate] = useState<Fate>("both");
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const world = useRef<StageScene | null>(null);
  const can = Boolean(device?.webgl) && moving;
  const live = can && !flat;

  useEffect(() => {
    const [el, host, tags] = [canvas.current, root.current, pins.current];
    if (!live || !el || !host || !tags) return;
    let gone = false;
    let frame = 0;
    let scene: StageScene | null = null;
    let stop = () => {};
    const timer = setTimeout(async () => {
      const { StageScene } = await import("./stage-scene");
      if (gone) return;
      const tag = (name: string) => tags.querySelector<HTMLElement>(`[data-pin="${name}"]`)!;
      const made = (scene = world.current = new StageScene(el, data, { parts: [...tags.querySelectorAll<HTMLElement>('[data-pin="part"]')], target: tag("target"), entry: tag("entry"), stop: tag("stop"), worked: tag("worked"), failed: tag("failed"), chance: tag("chance") }, device!.light));
      const steps = [...host.querySelectorAll<HTMLElement>("[data-step]")];
      const [buy, sell, rope, note] = ["buy", "sell", "rope", "note"].map((n) => host.querySelector<HTMLElement>(`[data-${n}]`)!);
      let middles: number[] = [];
      const fit = () => {
        const top = host.getBoundingClientRect().top;
        middles = steps.map((s) => {
          const r = s.getBoundingClientRect();
          return r.top - top + r.height / 2;
        });
        const end = (box: DOMRect) => box.right / window.innerWidth;
        const name = document.createRange();
        name.selectNodeContents(host.querySelector("h1")!);
        const text = end(host.querySelector(".chapter-card")!.getBoundingClientRect());
        host.style.setProperty("--words", `${(text * 100).toFixed(1)}%`);
        made.resize(el.clientWidth, el.clientHeight, text, Math.max(text, end(name.getBoundingClientRect())), steps.map((s, i) => {
          // Seen when the middle of the chapter is in the middle of the screen, or for the first one at the top of the page.
          if (!i) return (host.querySelector(".stage-facts")!.getBoundingClientRect().bottom - top + (window.innerWidth < 900 ? 38 : 50)) / el.clientHeight;
          return (s.querySelector(".chapter-card")!.getBoundingClientRect().top - top - middles[i]) / el.clientHeight + 0.5;
        }));
      };
      fit();
      let last = 0;
      const loop = (now: number) => {
        frame = requestAnimationFrame(loop);
        const delta = Math.min(0.05, (now - (last || now)) / 1000);
        last = now;
        const here = window.innerHeight / 2 - host.getBoundingClientRect().top;
        let k = 0;
        while (k < middles.length - 2 && here > middles[k + 1]) k++;
        const p = k + Math.min(1, Math.max(0, (here - middles[k]) / (middles[k + 1] - middles[k])));
        made.draw(p, delta);
        buy.style.opacity = Math.max(0, made.tide).toFixed(2);
        sell.style.opacity = Math.max(0, -made.tide).toFixed(2);
        rope.style.transform = `translateX(${(made.tide * -22).toFixed(1)}%)`;
        rope.parentElement!.parentElement!.style.opacity = p > 0.5 && p < middles.length - 3.4 ? "1" : "0";
        // The blocks of the last chapter are real cases, so the word "model" goes.
        note.style.opacity = p > middles.length - 1.7 ? "0" : "1";
      };
      const aim = (e: globalThis.PointerEvent) => {
        if (e.pointerType === "mouse") made.aim = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
      };
      const size = new ResizeObserver(fit);
      size.observe(host);
      size.observe(el);
      window.addEventListener("pointermove", aim, { passive: true });
      const watch = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(frame);
        last = 0;
        if (e.isIntersecting) frame = requestAnimationFrame(loop);
      });
      watch.observe(host);
      stop = () => {
        size.disconnect();
        watch.disconnect();
        window.removeEventListener("pointermove", aim);
      };
      setReady(true);
    }, 60);
    return () => {
      gone = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      stop();
      scene?.dispose();
      world.current = null;
      setReady(false);
    };
  }, [live, data, device]);

  const choose = (f: Fate) => {
    setFate(f);
    if (world.current) world.current.fate = f;
  };
  const grab = useRef<number | null>(null);
  const hold = (e: PointerEvent<HTMLElement>) => {
    if (!world.current || (e.target as Element).closest("a, button, summary, .prose")) return;
    grab.current = e.clientX;
    world.current.grab(true);
  };
  const drag = (e: PointerEvent<HTMLElement>) => {
    if (grab.current === null) return;
    world.current?.turn(e.clientX - grab.current);
    grab.current = e.clientX;
  };
  const drop = () => {
    grab.current = null;
    world.current?.grab(false);
  };

  return (
    <section ref={root} className="stage" data-live={live || undefined} data-ready={ready || undefined} onPointerDown={hold} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} onPointerLeave={drop}>
      <div className="stage-view">
        <div aria-hidden data-buy className="stage-buy" />
        <div aria-hidden data-sell className="stage-sell" />
        {live && <canvas ref={canvas} aria-hidden className="stage-canvas" />}
        <div ref={pins} aria-hidden className="stage-pins num">
          {data.parts.flatMap((p) =>
            p.labels.map((l) => (
              <span key={`${p.at}${l.text}`} data-pin="part">
                {l.text}
              </span>
            )),
          )}
          <span data-pin="target" className="text-up">{w.target}</span>
          <span data-pin="entry" className="text-gold">{w.entry}</span>
          <span data-pin="stop" className="text-[var(--down-text)]">{w.stop}</span>
          <span data-pin="worked" className="text-up">{w.worked}</span>
          <span data-pin="failed" className="text-[var(--down-text)]">{w.failed}</span>
          <span data-pin="chance" className="text-gold">{w.chance}</span>
        </div>
        <div aria-hidden className="tug">
          <span className="text-[var(--down-text)]">{w.sellers}</span>
          <span className="tug-rope">
            <span data-rope />
          </span>
          <span className="text-up">{w.buyers}</span>
        </div>
        <p aria-hidden data-note className="stage-note">
          {w.model}. {w.copy.drag}.
        </p>
      </div>
      <div className="stage-chapters">
        <div data-step className="stage-hero">
          <div className="shell">{hero}</div>
          <svg aria-hidden className="stage-still">
            <use href={`/pattern-shapes.svg#${data.slug}`} />
          </svg>
        </div>
        {chapters.map((c, i) => (
          <div key={i} data-step className="shell chapter">
            <div className="chapter-card">{c}</div>
          </div>
        ))}
        <div data-step className="shell chapter">
          <div className="chapter-card">
            {fork}
            <div role="group" className="mt-5 flex flex-wrap gap-2">
              {(["both", "works", "fails"] as const).map((f) => (
                <button key={f} type="button" className="chip" aria-pressed={fate === f} onClick={() => choose(f)}>
                  {f === "both" ? w.copy.both : f === "works" ? w.copy.modelWorks : w.copy.modelFails}
                </button>
              ))}
            </div>
          </div>
          <StillFork data={data} fate={fate} w={w} />
        </div>
        <div data-step className="shell chapter chapter-tall">
          <div className="chapter-card">{cases}</div>
        </div>
      </div>
      {can && (
        <div className="shell stage-switch">
          <button type="button" className="min-h-11 font-semibold text-room-2 underline underline-offset-4" onClick={() => setFlat(!flat)}>
            {flat ? w.copy.solid : w.copy.flat}
          </button>
        </div>
      )}
    </section>
  );
}

/** Both endings on one flat drawing, for the page without 3D. */
function StillFork({ data, fate, w }: { data: StageData; fate: Fate; w: StageWords }) {
  const picture = useMemo(() => {
    const all = unpack(data.packed);
    const candles = all.slice(-18);
    const runs = { works: ending(data, "target"), fails: ending(data, "stop") };
    const { target, stop } = data.levels;
    const prices = [...candles.flatMap((c) => [c.high, c.low]), target, stop];
    const [low, high] = [Math.min(...prices), Math.max(...prices)];
    const slot = 100 / (candles.length + 13);
    const n = (v: number) => Math.round(v * 10) / 10;
    const y = (p: number) => 4 + ((high - p) / (high - low)) * 92;
    const draw = (list: Ohlc[], from: number) => {
      const out = { up: "", down: "" };
      list.forEach((c, i) => {
        const x = (from + i + 0.5) * slot;
        const [top, bottom] = [y(Math.max(c.open, c.close)), y(Math.min(c.open, c.close))];
        out[c.close >= c.open ? "up" : "down"] += `M${n(x - 0.15)} ${n(y(c.high))}h.3V${n(y(c.low))}h-.3zM${n(x - slot * 0.34)} ${n(top)}h${n(slot * 0.68)}V${n(Math.max(bottom, top + 0.6))}h-${n(slot * 0.68)}z`;
      });
      return out;
    };
    return { before: draw(candles, 0), works: draw(runs.works, candles.length), fails: draw(runs.fails, candles.length), from: candles.length * slot, y };
  }, [data]);
  const levels = [
    ["target", "var(--up)"],
    ["entry", "var(--gold)"],
    ["stop", "var(--down-text)"],
  ] as const;
  return (
    <div aria-hidden className="still-fork">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        {[picture.before, fate === "fails" ? null : picture.works, fate === "works" ? null : picture.fails].map(
          (d, i) =>
            d && (
              <g key={i}>
                <path d={d.up} fill="var(--up)" />
                <path d={d.down} fill="var(--down)" />
              </g>
            ),
        )}
        {levels.map(([name, tone]) => (
          <path key={name} d={`M${picture.from} ${picture.y(data.levels[name])}H100`} stroke={tone} strokeWidth={2} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {levels.map(([name, tone]) => (
        <span key={name} className="chart-word right-0" style={{ top: `${picture.y(data.levels[name])}%`, translate: "0 -105%", color: tone }}>
          {w[name]}
        </span>
      ))}
    </div>
  );
}
