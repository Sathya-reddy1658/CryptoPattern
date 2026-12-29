"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { LessonCard, LevelCardData } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import type { Glyph } from "@/lib/ui/glyph";
import { skyVars } from "@/lib/ui/sky";
import { useDone, type ClimbWords } from "./climb";
import { Drawing } from "./drawing";
import { BeforeAfter, Lens, type LensWords } from "./lens";
import { LevelCard } from "./level-card";

export interface HubWords extends ClimbWords {
  pathTitle: string;
  pathSub: string;
  here: string;
  lessons: string;
  sees: string[];
}
interface Props {
  levels: LevelCardData[];
  art: Record<string, Glyph>;
  words: HubWords;
  lens: LensWords;
  note: { text: string; href: string; label: string };
  children: ReactNode;
}
const sum = (l: LevelCardData) => l.lessons.reduce((a, x) => a + x.minutes, 0);

/** The Academy: your chart before and after, the whole way at a glance, then the same chart level by level. */
export function Hub({ levels, art, words: w, lens, note, children }: Props) {
  const done = useDone();
  const all = levels.flatMap((l) => l.lessons);
  const next = all.find((l) => l.href && !l.pro && !done.has(l.slug)) ?? all[0];
  const finished = all.filter((l) => done.has(l.slug)).length;
  return (
    <>
      <header className="hub-hero" style={skyVars(1)}>
        <div className="shell">
          <div className="hub-title">{children}</div>
          <BeforeAfter words={lens} />
          <div className="hub-go">
            <Link href={next.href ?? "#path"} className="btn btn-solid">
              {finished ? fill(w.continue, { n: next.order }) : w.start.replace("1", String(next.order))}
            </Link>
            {finished > 0 && <p className="num text-lg font-semibold">{fill(w.done, { n: finished })}</p>}
          </div>
        </div>
      </header>
      <Path levels={levels} words={w} done={done} next={next} />
      <Floors levels={levels} art={art} words={w} lens={lens} note={note} done={done} next={next} />
    </>
  );
}

/** The whole course on one screen. A block is as long as its reading time, and starts where the one before it ends. */
function Path({ levels, words: w, done, next }: { levels: LevelCardData[]; words: HubWords; done: ReadonlySet<string>; next: LessonCard }) {
  // PRO texts are not in the page, so their length is not known here: each PRO lesson gets an average width and no time.
  const free = levels.filter((l) => !l.pro);
  const total = free.reduce((a, l) => a + sum(l), 0);
  const mean = total / free.reduce((a, l) => a + l.lessons.length, 0);
  const size = levels.map((l) => (l.pro ? l.lessons.length * mean : sum(l)));
  const whole = size.reduce((a, b) => a + b, 0);
  return (
    <section id="path" className="path" aria-labelledby="path-title">
      <div className="shell">
        <div className="path-head">
          <h2 id="path-title" className="panel-title">
            {w.pathTitle}
          </h2>
          <p className="lead">{fill(w.pathSub, { n: total })}</p>
        </div>
        <ol>
          {levels.map((l, i) => (
            <li key={l.level} style={{ ...skyVars(l.level), "--from": size.slice(0, i).reduce((a, b) => a + b, 0) / whole, "--long": size[i] / whole, "--i": i } as CSSProperties} data-here={l.lessons.includes(next)}>
              <a href={`#level-${l.level}`}>
                <span className="path-number num" aria-hidden>
                  {l.level}
                </span>
                <span className="path-words">
                  <b>{l.title}</b>
                  <span>{l.can}</span>
                </span>
                <span className="path-lane" data-late={size.slice(0, i).reduce((a, b) => a + b, 0) / whole > 0.5}>
                  <span className="path-bar">
                    {l.lessons.map((x) => (
                      <i key={x.slug} data-done={done.has(x.slug)} style={{ flexGrow: l.pro ? 1 : x.minutes }} />
                    ))}
                    {l.lessons.includes(next) && <em>{w.here}</em>}
                  </span>
                  <span className="path-time num">
                    {fill(w.lessons, { n: l.lessons.length })} · {l.pro ? "PRO" : fill(w.minutes, { n: sum(l) })}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Level by level. The chart stays in view and gains what the level teaches. */
function Floors({ levels, art, words: w, lens, note, done, next }: Omit<Props, "children"> & { done: ReadonlySet<string>; next: LessonCard }) {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(1);
  useEffect(() => {
    const floors = [...(root.current?.querySelectorAll<HTMLElement>("[data-floor]") ?? [])];
    let frame = 0;
    const look = () => {
      frame = 0;
      const line = window.innerHeight * 0.6;
      setAt(Math.max(1, floors.findLastIndex((f) => f.getBoundingClientRect().top < line) + 1));
    };
    const soon = () => void (frame ||= requestAnimationFrame(look));
    look();
    window.addEventListener("scroll", soon, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", soon);
    };
  }, []);
  return (
    <div ref={root} className="floors" style={skyVars(at)}>
      <div className="shell floors-grid">
        <div className="floors-stage">
          <div className="floors-pin" aria-hidden>
            <p className="floors-now">
              <b className="num">{at}</b>
              <span key={at}>{w.sees[at - 1]}</span>
            </p>
            <Lens at={at} words={lens} />
          </div>
        </div>
        <div className="floors-list">
          {levels.map((l) => (
            <section key={l.level} id={`level-${l.level}`} data-floor aria-labelledby={`level-${l.level}-name`} style={skyVars(l.level)}>
              <p className="panel-step">
                {fill(w.level, { n: l.level })} · {l.pro ? "PRO" : w.free}
              </p>
              <h2 id={`level-${l.level}-name`} className="panel-title">
                {l.title}
              </h2>
              <p className="floor-can">
                <span>{w.can}: </span>
                {l.can}
              </p>
              {l.lessons.every((x) => done.has(x.slug)) && <LevelCard level={l.level} title={l.title} words={w.card} />}
              <ol>
                {l.lessons.map((x) => (
                  <li key={x.slug}>
                    <LessonRow lesson={x} art={art[x.slug]} words={w} done={done.has(x.slug)} now={x === next} />
                  </li>
                ))}
              </ol>
              {l.pro && l.level === levels.length && (
                <p className="mt-8 max-w-[44ch] text-lg">
                  {note.text}{" "}
                  <Link href={note.href} className="link">
                    {note.label}
                  </Link>
                </p>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function LessonRow({ lesson: l, art, words: w, done, now }: { lesson: LessonCard; art: Glyph; words: HubWords; done: boolean; now: boolean }) {
  const body = (
    <>
      <span className="row-number num">{l.order}</span>
      <span className="row-words">
        <b>{l.title}</b>
        <span>{l.promise}</span>
        <small className="num">{done ? <span className="text-up">✓ {w.lessonDone}</span> : l.href ? (l.pro ? "PRO" : fill(w.minutes, { n: l.minutes })) : w.soon}</small>
      </span>
      <Drawing g={art} />
    </>
  );
  return l.href ? (
    <Link href={l.href} className="lesson-row" data-now={now}>
      {body}
    </Link>
  ) : (
    <div className="lesson-row">{body}</div>
  );
}
