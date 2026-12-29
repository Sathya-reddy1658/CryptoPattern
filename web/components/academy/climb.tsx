"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { LessonCard, LevelCardData } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import { progressStore } from "@/lib/ui/store";
import { LevelCard, type LevelCardWords } from "./level-card";
import { MiniChart } from "./mini-chart";

export interface ClimbWords {
  level: string;
  can: string;
  done: string;
  start: string;
  continue: string;
  proNote: string;
  free: string;
  soon: string;
  minutes: string;
  lessonDone: string;
  pick: string;
  card: LevelCardWords;
}

export const useDone = () => new Set(progressStore.use().lessons.filter((l) => l.status === "completed").map((l) => l.lessonSlug));

/** Eight candles, each a level, climbing to PRO. Tap one to see its lessons. */
export function Climb({ levels, words, compact = false }: { levels: LevelCardData[]; words: ClimbWords; compact?: boolean }) {
  const done = useDone();
  const [picked, setPicked] = useState<number | null>(null);
  const all = levels.flatMap((l) => l.lessons);
  const next = all.find((l) => l.href && !l.pro && !done.has(l.slug)) ?? all[0];
  const nextLevel = levels.find((l) => l.lessons.includes(next))?.level ?? 1;
  const open = levels.find((l) => l.level === (picked ?? nextLevel)) ?? levels[0];
  const finished = all.filter((l) => done.has(l.slug)).length;
  const levelDone = open.lessons.every((l) => done.has(l.slug));

  return (
    <div>
      {!compact && (
        <div className="mb-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link href={next.href ?? "#lessons"} className="btn btn-solid">
            {finished ? fill(words.continue, { n: next.order }) : words.start.replace("1", String(next.order))}
          </Link>
          <p className="num text-lg">{fill(words.done, { n: finished })}</p>
        </div>
      )}
      <div role="group" aria-label={words.pick} className="grid h-72 grid-cols-8 items-end gap-1.5 sm:gap-3 md:h-96">
        {levels.map((l, i) => {
          const share = l.lessons.filter((x) => done.has(x.slug)).length / l.lessons.length;
          return (
            <button
              key={l.level}
              type="button"
              aria-pressed={open.level === l.level}
              aria-label={`${fill(words.level, { n: l.level })}: ${l.title}`}
              onClick={() => setPicked(l.level)}
              className={`climb-candle ${l.pro ? "climb-pro" : ""}`}
              style={{ height: `${34 + i * 9.2}%`, "--share": share, "--i": i } as CSSProperties}
            >
              <span aria-hidden className="climb-fill" />
              <span className="display num relative text-2xl sm:text-4xl">{l.level}</span>
              {l.pro && <span className="relative text-sm font-bold">PRO</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-10" aria-live="polite">
        <div className="grid gap-x-12 gap-y-2 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div>
            <p className={`font-semibold ${open.pro ? "text-gold" : "text-room-2"}`}>
              {fill(words.level, { n: open.level })} · {open.pro ? "PRO" : words.free}
            </p>
            <h3 className="display mt-1 text-3xl md:text-5xl">{open.title}</h3>
          </div>
          <p className="max-w-[46ch] lg:justify-self-end">
            <span className="text-muted">{words.can}: </span>
            {open.can}
          </p>
        </div>
        {levelDone && <LevelCard level={open.level} title={open.title} words={words.card} />}
        <ul className="-mx-5 mt-7 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 lg:mx-0 lg:grid lg:grid-cols-6 lg:px-0">
          {open.lessons.map((l, i) => (
            <li key={l.slug} className={`w-[76vw] max-w-80 shrink-0 snap-start lg:w-auto lg:max-w-none ${i < (open.lessons.length % 3 || 3) && open.lessons.length % 3 ? "lg:col-span-3" : "lg:col-span-2"}`}>
              <Lesson lesson={l} words={words} done={done.has(l.slug)} />
            </li>
          ))}
        </ul>
        {open.pro && <p className="mt-2 text-muted">{words.proNote}</p>}
      </div>
    </div>
  );
}

function Lesson({ lesson: l, words, done }: { lesson: LessonCard; words: ClimbWords; done: boolean }) {
  const body = (
    <>
      <MiniChart seed={l.order} gold={l.pro} className="h-24 w-full" />
      <span className="num mt-4 flex items-center justify-between gap-3 text-sm font-semibold text-muted">
        <span>{l.order}</span>
        <span>{done ? <span className="text-up">✓ {words.lessonDone}</span> : l.href ? l.pro ? "PRO" : fill(words.minutes, { n: l.minutes }) : words.soon}</span>
      </span>
      <span className="display mt-1.5 block text-[1.4rem] leading-tight">{l.title}</span>
      <span className="mt-2 block text-base text-muted">{l.promise}</span>
    </>
  );
  const look = `lesson-card ${l.pro ? "lesson-pro" : ""}`;
  return l.href ? (
    <Link href={l.href} className={look}>
      {body}
    </Link>
  ) : (
    <div className={`${look} opacity-70`}>{body}</div>
  );
}

/** The fast way in: every lesson on one page, with filters. */
export function LessonList({ levels, words }: { levels: LevelCardData[]; words: ClimbWords & { filters: { all: string; free: string; pro: string; todo: string }; none: string } }) {
  const done = useDone();
  const [show, setShow] = useState<"all" | "free" | "pro" | "todo">("all");
  const fits = (l: LessonCard) => show === "all" || (show === "todo" ? !done.has(l.slug) : l.pro === (show === "pro"));
  const groups = levels.map((l) => ({ ...l, lessons: l.lessons.filter(fits) })).filter((l) => l.lessons.length);
  return (
    <div id="lessons">
      <div role="group" className="flex flex-wrap gap-2">
        {(["all", "free", "pro", "todo"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)} className="chip">
            {words.filters[k]}
          </button>
        ))}
      </div>
      {!groups.length && <p className="mt-8 text-lg">{words.none}</p>}
      <div className="mt-8 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        {groups.map((l) => (
          <section key={l.level}>
            <h3 className="flex items-baseline gap-3">
              <span className={`num ${l.pro ? "text-gold" : "text-room-2"}`}>{l.level}</span>
              {l.title}
            </h3>
            <ol className="mt-3 border-t border-rule">
              {l.lessons.map((x) => {
                const row = (
                  <>
                    <span className="num w-7 shrink-0 text-muted">{x.order}</span>
                    <span className="flex-1 font-semibold">{x.title}</span>
                    <span className="num shrink-0 text-sm text-muted">{done.has(x.slug) ? <span className="text-up">✓ {words.lessonDone}</span> : x.href ? x.pro ? <span className="text-gold">PRO</span> : fill(words.minutes, { n: x.minutes }) : words.soon}</span>
                  </>
                );
                return (
                  <li key={x.slug} className="border-b border-rule">
                    {x.href ? (
                      <Link href={x.href} className="flex min-h-13 items-center gap-3 py-2 hover:text-room-2">
                        {row}
                      </Link>
                    ) : (
                      <span className="flex min-h-13 items-center gap-3 py-2 text-muted">{row}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
