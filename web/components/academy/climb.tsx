"use client";

import Link from "next/link";
import { useState } from "react";
import type { LessonCard, LevelCardData } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import { progressStore } from "@/lib/ui/store";
import type { LevelCardWords } from "./level-card";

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
