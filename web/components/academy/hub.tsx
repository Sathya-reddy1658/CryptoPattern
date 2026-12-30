"use client";

import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { LessonCard, LevelCardData } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import { skyVars } from "@/lib/ui/sky";
import { BeforeAfter } from "./before-after";
import { useDone, type ClimbWords } from "./climb";
import { Lens, type LensWords } from "./lens";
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
  words: HubWords;
  lens: LensWords;
  note: { text: string; href: string; label: string };
  children: ReactNode;
}

/** The Academy: one chart before and after, then level 1, open and large, and seven levels that open on a tap. */
export function Hub({ levels, words: w, lens, note, children }: Props) {
  const done = useDone();
  const all = levels.flatMap((l) => l.lessons);
  const next = all.find((l) => l.href && !l.pro && !done.has(l.slug)) ?? all[0];
  const finished = all.filter((l) => done.has(l.slug)).length;
  const go = finished ? fill(w.continue, { n: next.order }) : w.start.replace("1", String(next.order));
  const minutes = levels.filter((l) => !l.pro).reduce((a, l) => a + l.lessons.reduce((b, x) => b + x.minutes, 0), 0);
  const shared = { words: w, lens, done, next, go };
  return (
    <>
      <header className="hub-hero">
        <BeforeAfter words={lens} />
        <div className="shell">
          <div className="hub-title">{children}</div>
          <div className="hub-go">
            <Link href={next.href ?? "#path"} className="btn btn-solid">
              {go}
            </Link>
            {finished > 0 && <p className="num text-lg font-semibold">{fill(w.done, { n: finished })}</p>}
          </div>
        </div>
      </header>
      <section id="path" className="path" aria-labelledby="path-title">
        <div className="shell">
          <div className="path-head">
            <h2 id="path-title" className="panel-title">
              <Title>{w.pathTitle}</Title>
            </h2>
            <p className="lead">{fill(w.pathSub, { n: minutes })}</p>
          </div>
          <First level={levels[0]} {...shared} />
          <ol className="steps">
            {levels.slice(1).map((l) => (
              <li key={l.level} style={skyVars(l.level)}>
                <Step level={l} {...shared} note={l.level === levels.length ? note : undefined} />
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

type Shared = { level: LevelCardData; go: string; done: ReadonlySet<string>; next: LessonCard } & Pick<Props, "words" | "lens">;

/** Level 1 is where everybody starts, so it is the only one that is large. */
function First({ level: l, words: w, lens, go, next, ...rest }: Shared) {
  const here = l.lessons.includes(next);
  return (
    <section id={`level-${l.level}`} className="first" aria-labelledby="level-1-name" style={skyVars(1)}>
      <div className="first-words">
        <p className="first-here">
          {here ? w.here : fill(w.level, { n: 1 })} <span>· {w.free}</span>
        </p>
        <h3 id="level-1-name" className="panel-title">
          <span className="first-number num" aria-hidden>
            1
          </span>
          {l.title}
        </h3>
        <p className="step-can">
          <span>{w.can}: </span>
          {l.can}
        </p>
        {here && (
          <Link href={next.href ?? "#path"} className="btn btn-solid first-go">
            {go}
          </Link>
        )}
        <div className="first-lens">
          <Lens at={1} words={lens} />
          <p>{w.sees[0]}</p>
        </div>
      </div>
      <Lessons level={l} words={w} next={next} {...rest} />
    </section>
  );
}

/** One of the seven other levels. Its lessons are in the page from the start, folded. */
function Step({ level: l, words: w, lens, note, next, ...rest }: Shared & { note?: Props["note"] }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [seen, setSeen] = useState(false);
  const here = l.lessons.includes(next);
  useEffect(() => {
    // A link to this level, or your next lesson inside it, opens it.
    const look = () => {
      if (location.hash !== `#level-${l.level}`) return;
      box.current!.open = true;
      box.current!.scrollIntoView();
    };
    if (here) box.current!.open = true;
    look();
    window.addEventListener("hashchange", look);
    return () => window.removeEventListener("hashchange", look);
  }, [here, l.level]);
  return (
    <details ref={box} id={`level-${l.level}`} className="step" onToggle={(e) => e.currentTarget.open && setSeen(true)}>
      <summary>
        <span className="step-number num" aria-hidden>
          {l.level}
        </span>
        <span className="step-name">
          <h3>
            <span className="sr-only">{fill(w.level, { n: l.level })}: </span>
            {l.title}
          </h3>
          <span>{l.can}</span>
        </span>
        <span className="step-size num">
          {here && <em>{w.here}</em>}
          {fill(w.lessons, { n: l.lessons.length })} · {l.pro ? "PRO" : w.free}
        </span>
        <i aria-hidden />
      </summary>
      <div className="step-inside">
        <div className="step-lens" aria-hidden>
          {seen && <Lens at={l.level} words={lens} />}
          <p>{w.sees[l.level - 1]}</p>
        </div>
        <div>
          <Lessons level={l} words={w} next={next} {...rest} />
          {note && (
            <p className="mt-8 max-w-[44ch] text-lg">
              {note.text}{" "}
              <Link href={note.href} className="link">
                {note.label}
              </Link>
            </p>
          )}
        </div>
      </div>
    </details>
  );
}

function Lessons({ level: l, words: w, done, next }: { level: LevelCardData; next: LessonCard; done: ReadonlySet<string> } & Pick<Props, "words">) {
  return (
    <div>
      {l.lessons.every((x) => done.has(x.slug)) && <LevelCard level={l.level} title={l.title} words={w.card} />}
      <ol className="rows">
        {l.lessons.map((x, i) => (
          <li key={x.slug} style={{ "--i": i } as CSSProperties}>
            <LessonRow lesson={x} words={w} done={done.has(x.slug)} now={x === next} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function LessonRow({ lesson: l, words: w, done, now }: { lesson: LessonCard; words: HubWords; done: boolean; now: boolean }) {
  const body = (
    <>
      <span className="row-number num">{l.order}</span>
      <span className="row-words">
        <b>{l.title}</b>
        <span>{l.promise}</span>
        <small className="num">{done ? <span className="text-up">✓ {w.lessonDone}</span> : l.href ? (l.pro ? "PRO" : fill(w.minutes, { n: l.minutes })) : w.soon}</small>
      </span>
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
