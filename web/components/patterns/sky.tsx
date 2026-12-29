"use client";

import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, ViewTransition, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { useDevice } from "@/lib/ui/capable";
import { fill } from "@/lib/ui/fill";
import { percent } from "@/lib/ui/i18n";
import { useMotionAllowed } from "@/lib/ui/motion";
import type { PatternCopy } from "@/lib/ui/pattern-copy";
import type { PackedShape, Star } from "@/lib/ui/pattern-space";
import { skyHeight } from "@/lib/ui/swarm";
import { BigTitle } from "@/components/home/lower/big-title";
import { Gauge, meaning, pointsText } from "./gauge";
import { inWall, roomOf, ROWS, useWall, type Room } from "./wall";
import type { Berth, SkyScene, Target } from "./sky-scene";

export interface SkyWords extends PatternCopy {
  search: string;
  bullish: string;
  bearish: string;
  neutral: string;
  candlestick: string;
  chart: string;
  few: string;
  none: string;
  direction: string;
  kind: string;
  result: string;
  casesLabel: string;
  workedLabel: string;
  failedLabel: string;
  average: string;
}
/** Where a beginner starts: shapes that are easy to see. Not chosen for their results. */
const FIRST = ["hammer", "bullish-engulfing", "double-bottom", "head-and-shoulders", "bull-flag", "ascending-triangle"];
type Show = keyof PatternCopy["shows"];
type Filter = "direction" | "kind" | "result";
type Order = keyof PatternCopy["sorts"];

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const side = (p: Star) => (p.few ? "few" : p.worked > p.chance ? "above" : "below");
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${percent(Math.abs(v), 2)}`;
const short = (p: Star) => {
  const n = (p.worked - p.chance) * 100;
  const size = Math.abs(n).toFixed(1);
  return size === "0.0" ? "0.0" : `${n > 0 ? "+" : "−"}${size}`;
};
const Flat = ({ slug, className = "" }: { slug: string; className?: string }) => (
  <svg aria-hidden className={`flat ${className}`}>
    <use href={`/pattern-shapes.svg#${slug}`} />
  </svg>
);

/**
 * All 45 patterns around you: spin the wall and pull one out. Scroll, and the same shapes fly on: six to begin with,
 * then each to its true height above or below chance, then to the shelf.
 * The server sends the whole thing as flat drawings and text; the 3D takes over their places once it is ready.
 */
export function Sky({ stars, words: w, head, skyHead }: { stars: Star[]; words: SkyWords; head: ReactNode; skyHead: ReactNode }) {
  const best = useMemo(() => [...stars].sort((a, b) => b.worked - b.chance - (a.worked - a.chance)), [stars]);
  const [picked, setPicked] = useState(() => best.find((p) => p.slug === "bull-flag") ?? best[0]);
  const [text, setText] = useState("");
  const [on, setOn] = useState<Partial<Record<Filter, string>>>({});
  const [order, setOrder] = useState<Order>("course");
  const [pair, setPair] = useState<string[]>([]);
  const query = useDeferredValue(text.trim().toLowerCase());
  const shown = useMemo(() => {
    const list = stars.filter((p) => (!query || p.name.toLowerCase().includes(query)) && (!on.direction || p.direction === on.direction) && (!on.kind || p.kind === on.kind) && (!on.result || side(p) === on.result));
    if (order === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    if (order === "result") list.sort((a, b) => b.worked - b.chance - (a.worked - a.chance));
    return list;
  }, [stars, query, on, order]);
  const two = pair.map((s) => stars.find((p) => p.slug === s)!);
  const [show, setShow] = useState<Show>("all");
  const [out, setOut] = useState<Star | null>(null);
  const six = useMemo(() => FIRST.map((slug) => stars.find((p) => p.slug === slug)!), [stars]);
  const [first, setFirst] = useState(six[0]);
  const fits = useCallback((p: Star) => show === "all" || p.kind === show || p.direction === show || (show === "first" && FIRST.includes(p.slug)), [show]);
  const { root, canvas, live, rebuild, spin, wall, drum } = useSkyScene(stars, shown, pair, stars.indexOf(picked), fits, out, first);
  const pull = (p: Star | null) => {
    setOut(p);
    if (!p) return;
    wall.face(stars.indexOf(p));
    wall.show();
    rebuild(p.slug);
  };
  const along = (by: number) => {
    const list = stars.filter(fits);
    pull(list[(list.indexOf(out!) + by + list.length) % list.length]);
  };
  const arena = useRef<HTMLElement>(null);

  const step = (by: number) => setPicked(best[(best.indexOf(picked) + by + best.length) % best.length]);
  const toggle = (slug: string) => setPair((old) => (old.includes(slug) ? old.filter((s) => s !== slug) : [...old, slug].slice(-2)));
  const filters: [Filter, string, [string, string][]][] = [
    ["direction", w.direction, [["bullish", w.bullish], ["bearish", w.bearish], ["neutral", w.neutral]]],
    ["kind", w.kind, [["candlestick", w.candlestick], ["chart", w.chart]]],
    ["result", w.result, [["above", w.aboveChip], ["below", w.belowChip], ["few", w.few]]],
  ];
  const clear = picked.low > picked.chance || picked.high < picked.chance;

  return (
    <div ref={root} className="space" data-live={live || undefined}>
      <canvas ref={canvas} aria-hidden className="space-canvas" />
      <section className="sphere">
        <div className="shell text-center">
          {head}
          <div role="group" aria-label={w.filters} className="sphere-chips">
            {(Object.keys(w.shows) as Show[]).map((x) => (
              <button
                key={x}
                type="button"
                className="chip"
                aria-pressed={show === x}
                onClick={() => {
                  setShow(x);
                  setOut(null);
                }}
              >
                {w.shows[x]}
              </button>
            ))}
          </div>
        </div>
        <div className="drum-wall" data-wall data-out={out ? true : undefined} style={{ "--slice": `${360 / Math.ceil(stars.length / ROWS)}deg` } as CSSProperties} onPointerDown={wall.down} onPointerMove={wall.move} onPointerUp={wall.up} onPointerCancel={wall.up} onPointerLeave={wall.up}>
          <div ref={drum} className="drum">
            {stars.map((p, i) => (
              <a
                key={p.slug}
                href={p.href}
                draggable={false}
                className={`drum-card ${fits(p) ? "" : "drum-dim"}`}
                style={{ "--at": Math.floor(i / ROWS) + (i % ROWS === 1 ? 0.5 : 0), "--row": (i % ROWS) - 1 } as CSSProperties}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && wall.face(i)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  if (!wall.dragged(e)) pull(p);
                }}
              >
                <Flat slug={p.slug} />
                <span>{p.name}</span>
              </a>
            ))}
          </div>
          {out && (
            <div className="pulled" onPointerDown={(e) => e.stopPropagation()}>
              <div data-hold={out.slug} className="pulled-stage" onPointerDown={spin} onPointerMove={spin}>
                <Flat slug={out.slug} />
              </div>
              <div>
                <div aria-live="polite">
                  <p className="display big-3">{out.name}</p>
                  <p className="mt-3 text-lg font-semibold md:text-xl">{out.what}</p>
                  <p className="mt-3 font-semibold text-gold">{meaning(out, w)}</p>
                  <p className="num mt-1 text-muted max-md:hidden">
                    {fill(w.rate, { worked: percent(out.worked, 1), cases: out.cases.toLocaleString("en-IN"), chance: percent(out.chance, 1) })}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 md:mt-6">
                  <Link href={out.href} className="btn btn-solid">
                    {w.open}
                  </Link>
                  <button type="button" className="chip" aria-label={w.before} onClick={() => along(-1)}>
                    ←
                  </button>
                  <button type="button" className="chip" aria-label={w.after} onClick={() => along(1)}>
                    →
                  </button>
                  <button type="button" className="min-h-11 px-2 font-semibold text-room-2 underline underline-offset-4" onClick={() => setOut(null)}>
                    {w.putBack}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="sphere-hint">
          <button type="button" className="chip" aria-label={w.turnLeft} onClick={() => wall.nudge(1)}>
            ←
          </button>
          <p>{w.spinHint}</p>
          <button type="button" className="chip" aria-label={w.turnRight} onClick={() => wall.nudge(-1)}>
            →
          </button>
        </div>
      </section>

      <section aria-labelledby="first-title" className="first shell">
        <div className="first-grid">
          <div className="first-head">
            <BigTitle id="first-title" text={w.firstTitle} />
            <p className="lead mt-5 max-w-[44ch]">{w.firstText}</p>
          </div>
          <div data-first-stage className="first-stage" onPointerDown={spin} onPointerMove={spin} data-arena-of={first.slug}>
            <Flat slug={first.slug} />
          </div>
          <ol>
            {six.map((p) => (
              <li key={p.slug} data-on={first === p || undefined} className="first-item">
                <button
                  type="button"
                  aria-expanded={first === p}
                  onClick={() => {
                    setFirst(p);
                    rebuild(p.slug);
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse" || first === p) return;
                    setFirst(p);
                    rebuild(p.slug);
                  }}
                >
                  <span className="display big-3">{p.name}</span>
                  <span data-first={p.slug} className="first-spot">
                    <Flat slug={p.slug} />
                  </span>
                </button>
                <div className="first-more">
                  <p className="text-lg md:text-xl">{p.what}</p>
                  <p className="mt-2 font-semibold text-gold">{meaning(p, w)}</p>
                  <p className="num text-muted">{fill(w.rate, { worked: percent(p.worked, 1), cases: p.cases.toLocaleString("en-IN"), chance: percent(p.chance, 1) })}</p>
                  <Link href={p.href} className="link inline-flex min-h-11 items-center font-semibold">
                    {w.open}
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sky" aria-labelledby="line-title">
        <div className="shell sky-head">{skyHead}</div>
        <div aria-hidden className="sky-field">
          <span className="sky-line" style={{ top: `${skyHeight(0)}%` }}>
            <b>{w.lineName}</b>
          </span>
          <span className="sky-side">{w.better}</span>
          <span className="sky-side sky-worse">{w.worse}</span>
          {[20, 10, -10].map((n) => (
            <span key={n} className="sky-mark num" style={{ top: `${skyHeight(n)}%` }}>
              {n > 0 ? "+" : "−"}
              {Math.abs(n)}
            </span>
          ))}
          <span className="sky-range" style={{ "--x": `${picked.x}%`, "--xs": `${picked.xs}%`, top: `${Math.max(0, skyHeight((picked.high - picked.chance) * 100))}%`, bottom: `${100 - skyHeight((picked.low - picked.chance) * 100)}%` } as CSSProperties} />
          {stars.map((p) => (
            <a
              key={p.slug}
              href={p.href}
              tabIndex={-1}
              data-star
              data-on={picked === p || undefined}
              className="star"
              style={{ "--x": `${p.x}%`, "--xs": `${p.xs}%`, top: `${p.y}%` } as CSSProperties}
              onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(p)}
              onClick={(e) => {
                if (picked === p) return;
                e.preventDefault();
                setPicked(p);
                rebuild(p.slug);
              }}
            >
              <Flat slug={p.slug} />
              <span className="star-name num">
                {p.name} {short(p)}
              </span>
            </a>
          ))}
        </div>
        <div className="shell sky-foot">
          <div className="readout" role="group" aria-label={picked.name}>
            <div aria-live="polite">
              <p className="display text-xl md:text-4xl">{picked.name}</p>
              <p className="mt-1 max-md:text-[0.9375rem] max-md:leading-snug">{picked.what}</p>
              <p className="mt-1 font-semibold text-gold max-md:text-[0.9375rem] max-md:leading-snug md:mt-2">{meaning(picked, w)}</p>
              <Gauge p={picked} className="mt-1 md:mt-4" />
              <p className="num mt-2 text-base max-md:hidden">
                {percent(picked.worked, 1)} {w.worked}, {percent(picked.chance, 1)} {w.byChance}. {fill(w.cases, { n: picked.cases.toLocaleString("en-IN") })}.
              </p>
              <p className="num mt-1 text-[0.9375rem] leading-snug md:hidden">
                {pointsText(picked, w)}. {fill(w.cases, { n: picked.cases.toLocaleString("en-IN") })}.
              </p>
              {clear && !picked.few && <p className="mt-1 max-w-[44ch] text-sm leading-snug text-muted md:text-base">{w.luck}</p>}
            </div>
            <div className="mt-2 flex items-center gap-2 md:mt-5">
              <Link href={picked.href} className="btn btn-solid max-md:!min-h-11 max-md:grow">
                {w.open}
              </Link>
              <button type="button" className="chip" aria-label={w.previous} onClick={() => step(-1)}>
                ↑
              </button>
              <button type="button" className="chip" aria-label={w.next} onClick={() => step(1)}>
                ↓
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="space-bar">
        <div className="shell">
          <div className="flex items-center gap-x-6 gap-y-2 py-2.5 max-xl:flex-wrap">
            <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={w.search} aria-label={w.search} className="space-search" />
            <div className="space-chips">
              {filters.map(([key, name, options]) => (
                <div key={key} role="group" aria-label={name} className="flex gap-1.5">
                  {options.map(([value, label]) => (
                    <button key={value} type="button" className="chip whitespace-nowrap" aria-pressed={on[key] === value} onClick={() => setOn({ ...on, [key]: on[key] === value ? undefined : value })}>
                      {label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {two.length > 0 && (
            <p role="status" className="flex min-h-12 flex-wrap items-center gap-x-5 border-t border-rule pb-1 font-semibold">
              {two.length === 1 ? (
                fill(w.pickSecond, { name: two[0].name })
              ) : (
                <button type="button" className="link min-h-11" onClick={() => arena.current?.scrollIntoView({ block: "start" })}>
                  {w.see}
                </button>
              )}
              <button type="button" className="min-h-11 text-muted underline underline-offset-4" onClick={() => setPair([])}>
                {w.close}
              </button>
            </p>
          )}
        </div>
      </div>

      <div className="shell pb-10">
        {two.length === 2 && (
          <section ref={arena} aria-label={w.faceOff} className="arena">
            <h2 className="text-center">{w.faceOff}</h2>
            <div className="arena-stage">
              {two.map((p) => (
                <div key={p.slug} data-arena={p.slug} className="arena-slot" onPointerDown={spin} onPointerMove={spin}>
                  <Flat slug={p.slug} />
                </div>
              ))}
            </div>
            <Versus two={two} w={w} />
          </section>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pt-12">
          <h2 className="big-3">{w.shelf}</h2>
          <div role="group" aria-label={w.sort} className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(w.sorts) as Order[]).map((o) => (
              <button key={o} type="button" className="chip" aria-pressed={order === o} onClick={() => setOrder(o)}>
                {w.sorts[o]}
              </button>
            ))}
          </div>
        </div>
        <p role="status" className="num mt-3 text-muted">
          {shown.length ? `${shown.length} / ${stars.length}` : w.none}
        </p>
        <ul className="shelf">
          {shown.map((p) => (
            <li key={p.slug} className="berth" data-few={p.few || undefined}>
              <Link href={p.href} className="block" onPointerEnter={() => rebuild(p.slug)} onFocus={(e) => e.currentTarget.matches(":focus-visible") && rebuild(p.slug)}>
                <span data-berth={p.slug} className="berth-stage">
                  <Flat slug={p.slug} />
                </span>
                <ViewTransition name={`pattern-${p.slug}`} share="morph" default="none">
                  <span className="display berth-name">{p.name}</span>
                </ViewTransition>
                <span className="mt-2 block text-base leading-snug">{p.what}</span>
                <Gauge p={p} className="mt-3" />
                <span className="num mt-2 block text-base font-semibold leading-snug">{meaning(p, w)}</span>
                <span className="num block text-base leading-snug text-muted">
                  {percent(p.worked, 1)} {w.worked}, {percent(p.chance, 1)} {w.byChance}, {fill(w.cases, { n: p.cases.toLocaleString("en-IN") })}
                </span>
              </Link>
              <button type="button" aria-pressed={pair.includes(p.slug)} aria-label={`${w.compareAdd}: ${p.name}`} onClick={() => toggle(p.slug)} className="berth-pick">
                {pair.includes(p.slug) ? `✓ ${w.compareOn}` : `+ ${w.compareAdd}`}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Two results back to back. The bars grow away from the middle, both against the same gold line. */
function Versus({ two, w }: { two: Star[]; w: SkyWords }) {
  const rows: { name: string; show: (p: Star) => string; size: (p: Star) => number; tone: string; gold?: boolean }[] = [
    { name: w.workedLabel, show: (p) => percent(p.worked, 1), size: (p) => p.worked, tone: "var(--up)", gold: true },
    { name: w.failedLabel, show: (p) => percent(p.failed, 1), size: (p) => p.failed, tone: "var(--down)" },
    { name: w.casesLabel, show: (p) => p.cases.toLocaleString("en-IN"), size: (p) => p.cases / Math.max(...two.map((t) => t.cases)), tone: "var(--room)" },
  ];
  return (
    <div className="mt-8 grid gap-5">
      <div className="versus items-end">
        {two.map((p, i) => (
          <Link key={p.slug} href={p.href} className={`display text-2xl leading-tight underline decoration-room decoration-2 underline-offset-8 md:text-4xl ${i ? "order-3" : "text-right"}`}>
            {p.name}
          </Link>
        ))}
        <span className="order-2" />
      </div>
      {rows.map((r) => (
        <div key={r.name} className="versus num">
          {two.map((p, i) => (
            <span key={p.slug} className={i ? "order-3" : ""}>
              <span className="relative block h-7 bg-white/5">
                <span className="versus-bar" style={{ [i ? "left" : "right"]: 0, width: `${r.size(p) * 100}%`, background: r.tone }} />
                {r.gold && <span className="versus-gold" style={{ [i ? "left" : "right"]: `${p.chance * 100}%` }} />}
              </span>
              <strong className={`mt-1 block text-xl ${i ? "" : "text-right"}`}>{r.show(p)}</strong>
            </span>
          ))}
          <span className="versus-name">{r.name}</span>
        </div>
      ))}
      <div className="versus num">
        {two.map((p, i) => (
          <span key={p.slug} className={i ? "order-3" : "text-right"}>
            <strong className="block text-xl">{signed(p.average)}</strong>
            {meaning(p, w)}
          </span>
        ))}
        <span className="versus-name">{w.average}</span>
      </div>
    </div>
  );
}

/** Reads where the page has put every star, card and arena place, and flies the shapes there. */
function useSkyScene(stars: Star[], shown: Star[], pair: string[], chosen: number, wanted45: (p: Star) => boolean, out: Star | null, first: Star) {
  const device = useDevice();
  const moving = useMotionAllowed();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<SkyScene | null>(null);
  const berths = useRef<{ stars: Berth[]; shelf: Map<string, Berth>; arena: Map<string, Berth>; hold: Map<string, Berth>; first: Map<string, Berth>; stage: Berth | null; room: Room | null; firstEnd: number; skyEnd: number; tall: number }>({ stars: [], shelf: new Map(), arena: new Map(), hold: new Map(), first: new Map(), stage: null, room: null, firstEnd: 0, skyEnd: 0, tall: 0 });
  const { wall, drum, state } = useWall(root, stars.length);
  const fits = useRef(new Set<string>());
  const [live, setLive] = useState(false);
  const wanted = Boolean(device?.webgl) && moving;
  const lead = useRef(chosen);
  useEffect(() => {
    lead.current = chosen;
  }, [chosen]);
  const now = useRef({ wanted45, out, first });

  const measure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const base = el.getBoundingClientRect();
    const spot = (node: Element): Berth => {
      const r = node.getBoundingClientRect();
      return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2, w: r.width, h: r.height };
    };
    const map = (name: string) => new Map([...el.querySelectorAll<HTMLElement>(`[data-${name}]`)].map((n) => [n.dataset[name]!, spot(n)]));
    berths.current = { stars: [...el.querySelectorAll("[data-star]")].map(spot), shelf: map("berth"), arena: map("arena"), hold: map("hold"), first: map("first"), stage: spot(el.querySelector("[data-first-stage]")!), room: roomOf(el, spot), firstEnd: el.querySelector(".first")!.getBoundingClientRect().bottom - base.top, skyEnd: el.querySelector(".sky")!.getBoundingClientRect().bottom - base.top, tall: base.height };
  }, []);

  useLayout(() => {
    fits.current = new Set(shown.map((p) => p.slug));
    now.current = { wanted45, out, first };
    measure();
  }, [shown, pair, wanted45, out, first, measure]);

  useEffect(() => {
    const [el, host] = [canvas.current, root.current];
    if (!wanted || !el || !host) return;
    let gone = false;
    let frame = 0;
    let scene: SkyScene | null = null;
    let stop = () => {};
    const begin = async () => {
      const [{ SkyScene }, shapes] = await Promise.all([import("./sky-scene"), fetch("/pattern-shapes.json").then((r) => r.json() as Promise<Record<string, PackedShape>>)]);
      if (gone) return;
      scene = world.current = new SkyScene(el, stars.map((s) => shapes[s.slug]), device!.light);
      const mine = scene;
      let [w, h] = [0, 0];
      const fit = () => {
        measure();
        // The address bar of a phone comes and goes; only a real change is worth a new canvas.
        if (host.clientWidth === w && Math.abs(window.innerHeight - h) < 130) return;
        [w, h] = [host.clientWidth, window.innerHeight];
        mine.resize(w, h);
      };
      fit();
      const targets: Target[] = stars.map(() => ({ x: 0, y: 0, z: 0, w: 1, h: 1, seen: 0, turn: 0, big: false }));
      const aim = (top: number) => {
        const b = berths.current;
        const tall = window.innerHeight;
        stars.forEach((s, i) => {
          const t = targets[i];
          t.wall = null;
          const { out, first, wanted45 } = now.current;
          const room = b.room;
          if (room && top + tall * 0.45 < room.bottom) {
            const held = b.hold.get(s.slug);
            if (held) return void Object.assign(t, held, { z: 60, seen: 1, turn: 0.35, big: false });
            return void inWall(t, i, room, state.current, mine.view(top, b.tall), wanted45(s) ? (out ? 0 : 1) : 0.02);
          }
          const spot = b.first.get(s.slug);
          if (spot && top + tall * 0.4 < b.firstEnd) return void Object.assign(t, first === s ? b.stage! : spot, { z: 0, seen: first === s ? 1 : 0.7, turn: 0.35, big: false });
          const ring = b.arena.get(s.slug);
          const berth = b.shelf.get(s.slug);
          if (ring) return void Object.assign(t, ring, { z: 0, seen: 1, turn: 0.6, big: false });
          if (berth && (berth.y - berth.h * 0.3 < top + tall || top > b.skyEnd)) return void Object.assign(t, berth, { z: 0, seen: s.few ? 0.55 : 1, turn: 0.75, big: false });
          const star = b.stars[i];
          if (star && top < b.skyEnd - tall * 0.1) return void Object.assign(t, star, { z: 0, seen: fits.current.has(s.slug) ? (s.few ? 0.42 : 1) : 0.09, turn: 0.3, big: true });
          // Not asked for: it waits far behind the shelf.
          const a = i * 2.4;
          Object.assign(t, { x: w / 2 + Math.cos(a) * w * 0.75, y: top + tall / 2 + Math.sin(a) * tall * 0.75, w: 130, h: 80, z: -1300, seen: 0, turn: 0.2, big: false });
        });
      };
      let last = 0;
      let ready = false;
      let skip = false;
      const loop = (now: number) => {
        frame = requestAnimationFrame(loop);
        // Weak devices draw every second frame, unless the page is moving under the finger.
        if (device!.light && (skip = !skip) && Math.abs(host.getBoundingClientRect().top - lastTop) < 1) return;
        const delta = Math.min(0.05, (now - (last || now)) / 1000);
        last = now;
        const top = -(lastTop = host.getBoundingClientRect().top);
        const room = berths.current.room;
        const inside = room && top + window.innerHeight * 0.45 < room.bottom ? 1 : 0;
        mine.look(inside, ready ? delta : 0);
        if (room && top < room.bottom) {
          const { far, y } = mine.view(top, berths.current.tall);
          room.el.style.perspective = `${far.toFixed(1)}px`;
          room.el.style.perspectiveOrigin = `50% ${(y - room.top).toFixed(1)}px`;
        }
        aim(top);
        mine.chosen = lead.current;
        if (!ready) mine.start(targets);
        mine.draw(targets, top, berths.current.tall, now, delta);
        if (!ready) {
          ready = true;
          setLive(true);
        }
      };
      let lastTop = 0;
      const point = (e: globalThis.PointerEvent) => {
        const base = host.getBoundingClientRect();
        mine.pointer = { x: e.clientX - base.left, y: e.clientY - base.top };
      };
      const size = new ResizeObserver(fit);
      size.observe(host);
      window.addEventListener("resize", fit);
      window.addEventListener("pointermove", point, { passive: true });
      window.addEventListener("pointerdown", point, { passive: true });
      const watch = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(frame);
        last = 0;
        if (e.isIntersecting) frame = requestAnimationFrame(loop);
      });
      watch.observe(host);
      stop = () => {
        size.disconnect();
        watch.disconnect();
        window.removeEventListener("resize", fit);
        window.removeEventListener("pointermove", point);
        window.removeEventListener("pointerdown", point);
      };
    };
    // The headline and the flat drawings come first.
    const timer = setTimeout(() => void begin().catch(() => setLive(false)), 80);
    return () => {
      gone = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      stop();
      scene?.dispose();
      world.current = null;
      setLive(false);
    };
  }, [wanted, device, stars, measure, state]);

  const rebuild = useCallback((slug: string) => world.current?.rebuild(stars.findIndex((s) => s.slug === slug)), [stars]);
  const grab = useRef<{ x: number; slug: string } | null>(null);
  const spin = (e: PointerEvent<HTMLElement>) => {
    const slug = (e.currentTarget.dataset.arena ?? e.currentTarget.dataset.hold ?? e.currentTarget.dataset.arenaOf)!;
    if (e.type === "pointerdown") {
      grab.current = { x: e.clientX, slug };
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (grab.current?.slug === slug && e.buttons) {
      world.current?.spin(
        stars.findIndex((s) => s.slug === slug),
        (e.clientX - grab.current.x) * 0.012,
      );
      grab.current.x = e.clientX;
    }
  };
  return { root, canvas, live, rebuild, spin, wall, drum };
}
