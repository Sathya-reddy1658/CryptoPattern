"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { LessonCard, LevelCardData } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import type { Glyph } from "@/lib/ui/glyph";
import { useMotionAllowed } from "@/lib/ui/motion";
import { skyVars } from "@/lib/ui/sky";
import { useDone, type ClimbWords } from "./climb";
import { Drawing } from "./drawing";
import type { Glow } from "./glow/gl";
import type { Climb, Tower } from "./glow/tower";
import { use3d } from "./glow/use-3d";
import { LevelCard } from "./level-card";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The course as a place: a stair of 40 candles that you climb by scrolling, from a dark street to the sun. */
export function Journey({ levels, art, words: w, note, children }: { levels: LevelCardData[]; art: Record<string, Glyph>; words: ClimbWords & { levels: string }; note: { text: string; href: string; label: string }; children: ReactNode }) {
  const done = useDone();
  const able = use3d();
  const moving = useMotionAllowed();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLOListElement>(null);
  const world = useRef<{ tower: Tower; glow: Glow | null } | null>(null);
  const hot = useRef(-1);
  const [ready, setReady] = useState(false);
  const [named, setNamed] = useState<{ x: number; y: number; lesson: LessonCard } | null>(null);
  const all = levels.flatMap((l) => l.lessons);
  const next = all.find((l) => l.href && !l.pro && !done.has(l.slug)) ?? all[0];
  const finished = all.filter((l) => done.has(l.slug)).length;
  const light = able?.light ?? null;
  const doneKey = all.map((l) => (done.has(l.slug) ? 1 : 0)).join("");
  const counts = levels.map((l) => l.lessons.length).join();
  const at = all.indexOf(next);

  useEffect(() => {
    const [host, box, el] = [root.current, stage.current, canvas.current];
    if (light === null || !host || !box || !el) return;
    let stop = () => {};
    let gone = false;
    void Promise.all([import("./glow/run"), import("./glow/tower")]).then(([{ run }, { Tower }]) => {
      if (gone) return;
      const sizes = counts.split(",").map(Number);
      const tower = new Tower(sizes, light);
      const before = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0));
      world.current = { tower, glow: null };
      host.dispatchEvent(new Event("ready"));
      const floors = [...host.querySelectorAll<HTMLElement>("[data-floor]")];
      let shown = false;
      stop = run(
        el,
        box,
        (glow, f) => {
          world.current!.glow = glow;
          const line = f.height * 0.55;
          const wide = f.width >= 1024;
          const c: Climb = { step: 0.6, sky: 0, side: wide ? 0.46 : 0.1, lift: wide ? 0 : -0.3, up: 1, hot: hot.current };
          for (const [i, floor] of floors.entries()) {
            const r = floor.getBoundingClientRect();
            if (r.top > line) {
              // On the way in: the light starts to change before the words arrive.
              const near = clamp(1 - (r.top - line) / (f.height * 0.5));
              if (i > 0) c.sky = i - 1 + near * 0.75;
              else c.up = 1 - near;
              break;
            }
            c.up = 0;
            const t = clamp((line - r.top) / r.height);
            c.step = before[i] + t * (sizes[i] - 0.4);
            c.sky = Math.min(7, i - 0.25 + Math.min(0.25, t * 1.6));
            c.side = wide ? (i % 2 ? -0.44 : 0.44) : 0;
            c.lift = wide ? 0 : mixIn(t);
          }
          tower.paint(glow, f, c);
          const here = Math.round(Math.max(0, c.sky));
          [...(meter.current?.children ?? [])].forEach((m, i) => ((m as HTMLElement).dataset.here = String(i === here && c.step >= 0)));
          if (!shown) setReady((shown = true));
        },
        { light, still: !moving },
      );
    });
    // On a phone the tower stands above the title of a level, then moves behind the lessons.
    const mixIn = (t: number) => 0.34 - clamp(t * 4) * 0.34;
    // Without animation the picture is drawn again only when the page has moved.
    const redraw = () => window.dispatchEvent(new Event("resize"));
    if (!moving) window.addEventListener("scrollend", redraw);
    return () => {
      gone = true;
      stop();
      world.current = null;
      setReady(false);
      window.removeEventListener("scrollend", redraw);
    };
  }, [light, moving, counts]);

  useEffect(() => {
    const host = root.current;
    const mark = () => world.current?.tower.mark([...doneKey].map((d) => d === "1"), at);
    mark();
    host?.addEventListener("ready", mark);
    return () => host?.removeEventListener("ready", mark);
  }, [doneKey, at, light, moving]);

  /** Which candle is under the finger, unless something on the page is in front of it. */
  const find = (e: React.MouseEvent) => {
    const [box, now] = [stage.current, world.current];
    if (!box || !now?.glow || (e.target as Element).closest("a, button, h1, h2, h3, p, .slab")) return -1;
    const b = box.getBoundingClientRect();
    return now.tower.touch(now.glow, e.clientX - b.left, e.clientY - b.top, b.width, b.height);
  };
  const point = (e: React.MouseEvent) => {
    const i = find(e);
    if (i < 0 && !named) return;
    hot.current = i;
    const b = stage.current!.getBoundingClientRect();
    setNamed(i < 0 ? null : { x: e.clientX - b.left, y: e.clientY - b.top, lesson: all[i] });
  };

  let count = -1;
  return (
    <div
      ref={root}
      className="journey"
      data-ready={ready}
      data-named={Boolean(named)}
      onMouseMove={point}
      onMouseLeave={() => {
        hot.current = -1;
        setNamed(null);
      }}
      onClick={(e) => {
        const i = find(e);
        if (i >= 0 && all[i].href) router.push(all[i].href);
      }}
    >
      <div ref={stage} aria-hidden className="journey-stage">
        {able && <canvas ref={canvas} key={String(moving)} />}
        {named && (
          <span className="journey-name" style={{ left: named.x, top: named.y }}>
            <b className="num">{named.lesson.order}</b> {named.lesson.title}
          </span>
        )}
      </div>
      <nav aria-label={w.levels} className="altimeter">
        <ol ref={meter}>
          {levels.map((l) => (
            <li key={l.level} style={skyVars(l.level)} className={l.pro ? "alt-pro" : ""}>
              <a href={`#level-${l.level}`} aria-label={`${fill(w.level, { n: l.level })}: ${l.title}`}>
                <span className="num">{l.level}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <section className="journey-start shell" style={skyVars(1)}>
        {children}
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link href={next.href ?? "#lessons"} className="btn btn-solid">
            {finished ? fill(w.continue, { n: next.order }) : w.start.replace("1", String(next.order))}
          </Link>
          <p className="num text-lg font-semibold">{fill(w.done, { n: finished })}</p>
        </div>
        <div aria-hidden className="forty">
          {all.map((l, i) => (
            <span key={l.slug} data-done={done.has(l.slug)} style={{ "--i": i, background: done.has(l.slug) ? undefined : `var(--sky-${levels.findIndex((x) => x.lessons.includes(l)) + 1})` } as CSSProperties} />
          ))}
        </div>
      </section>
      {levels.map((l) => (
        <section key={l.level} id={`level-${l.level}`} data-floor data-side={l.level % 2 ? "left" : "right"} aria-labelledby={`level-${l.level}-name`} className={`floor ${l.pro ? "floor-pro" : ""}`} style={skyVars(l.level)}>
          <div className="shell">
            <header className="floor-head">
              <span aria-hidden className="floor-number display num">
                {l.level}
              </span>
              <p className="eyebrow">
                {fill(w.level, { n: l.level })} · {l.pro ? "PRO" : w.free}
              </p>
              <h2 id={`level-${l.level}-name`}>{l.title}</h2>
              <p className="floor-can">
                <span>{w.can}: </span>
                {l.can}
              </p>
            </header>
            {l.lessons.every((x) => done.has(x.slug)) && <LevelCard level={l.level} title={l.title} words={w.card} />}
            <ol className="slabs">
              {l.lessons.map((x, i) => {
                count++;
                const n = count;
                return (
                  <li key={x.slug} style={{ "--i": i } as CSSProperties} onMouseEnter={() => (hot.current = n)} onMouseLeave={() => (hot.current = -1)}>
                    <Slab lesson={x} art={art[x.slug]} words={w} done={done.has(x.slug)} now={x === next} />
                  </li>
                );
              })}
            </ol>
            {l.pro && l.level === levels.length && (
              <p className="mt-10 max-w-[44ch] text-lg">
                {note.text}{" "}
                <Link href={note.href} className="link">
                  {note.label}
                </Link>
              </p>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

function Slab({ lesson: l, art, words: w, done, now }: { lesson: LessonCard; art: Glyph; words: ClimbWords; done: boolean; now: boolean }) {
  const body = (
    <>
      <Drawing g={art} />
      <span className="slab-words">
        <span className="slab-top num">
          <b>{l.order}</b>
          <span>{done ? <span className="text-up">✓ {w.lessonDone}</span> : l.href ? (l.pro ? "PRO" : fill(w.minutes, { n: l.minutes })) : w.soon}</span>
        </span>
        <span className="slab-title display">{l.title}</span>
        <span className="slab-promise">{l.promise}</span>
      </span>
    </>
  );
  const look = `slab ${l.pro ? "slab-pro" : ""}`;
  return l.href ? (
    <Link href={l.href} className={look} data-done={done} data-now={now}>
      {body}
    </Link>
  ) : (
    <div className={look}>{body}</div>
  );
}
