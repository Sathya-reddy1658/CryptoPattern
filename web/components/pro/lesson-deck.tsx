"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";

export interface DeckLesson {
  slug: string;
  order: number;
  level: string;
  title: string;
  opening: string;
  inside: string[];
  href: string;
}
interface Words {
  open: string;
  inside: string;
  locked: string;
}

/** The eight PRO lessons as black and gold slabs in an arc. The front one shows how it begins, then the light goes out. */
export function LessonDeck({ lessons, words, locale }: { lessons: DeckLesson[]; words: Words; locale: "en" | "hinglish" }) {
  const [at, setAt] = useState(0);
  const grab = useRef<{ x: number; moved: boolean } | null>(null);
  const n = lessons.length;
  // The deck is a ring: after the last one comes the first.
  const go = (to: number) => setAt((to + n) % n);
  const place = (i: number) => ((i - at + n + n / 2) % n) - n / 2;
  const side = locale === "en" ? ["Lesson before", "Next lesson"] : ["Pichla lesson", "Agla lesson"];
  return (
    <div className="deck">
      <div
        className="deck-arc"
        onPointerDown={(e) => void (grab.current = { x: e.clientX, moved: false })}
        onPointerMove={(e) => {
          const g = grab.current;
          if (!g || Math.abs(e.clientX - g.x) < 60) return;
          go(at + (e.clientX < g.x ? 1 : -1));
          grab.current = { x: e.clientX, moved: true };
        }}
        onPointerUp={() => setTimeout(() => (grab.current = null), 0)}
        onPointerCancel={() => void (grab.current = null)}
      >
        {lessons.map((l, i) => (
          <button key={l.slug} type="button" aria-pressed={i === at} onClick={() => !grab.current?.moved && setAt(i)} className="slab" style={{ "--d": place(i), "--far": Math.abs(place(i)), zIndex: 20 - Math.abs(place(i)) } as CSSProperties}>
            <span className="text-base font-semibold text-gold">{l.level}</span>
            <span className="display num slab-number">{l.order}</span>
            <span className="slab-title">{l.title}</span>
          </button>
        ))}
      </div>
      <div className="deck-keys">
        <button type="button" className="chip" aria-label={side[0]} onClick={() => go(at - 1)}>
          ←
        </button>
        <span className="num font-semibold">
          {at + 1} / {lessons.length}
        </span>
        <button type="button" className="chip" aria-label={side[1]} onClick={() => go(at + 1)}>
          →
        </button>
      </div>
      <div className="deck-pages" aria-live="polite">
        {lessons.map((l, i) => (
          <article key={l.slug} data-on={i === at} className="deck-page">
            <div>
              <h3 className="text-3xl text-[#ffe08a] md:text-4xl">{l.title}</h3>
              <p className="deck-opening">{l.opening}</p>
              <p className="deck-dark">
                <span aria-hidden className="deck-lines">
                  <i />
                  <i />
                  <i />
                </span>
                {words.locked}
              </p>
            </div>
            <div>
              <h4 className="text-xl font-bold">{words.inside}</h4>
              <ul className="mt-3 grid gap-2.5">
                {l.inside.map((x) => (
                  <li key={x} className="flex gap-3">
                    <span aria-hidden className="mt-2 h-3.5 w-1.5 shrink-0 bg-gold" />
                    {x}
                  </li>
                ))}
              </ul>
              <Link href={l.href} className="link mt-4 inline-flex min-h-11 items-center">
                {words.open}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
