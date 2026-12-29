"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale, Signal } from "@/lib/contracts";
import { getSignals, saveProgress } from "@/lib/ui/api";
import { href } from "@/lib/ui/i18n";
import { useDone } from "./climb";
import { LevelCard, type LevelCardWords } from "./level-card";

/** "I did the task" is the only thing that marks a lesson done. No quiz. */
export function TaskDone({ slug, locale, words, level }: { slug: string; locale: Locale; words: { mark: string; done: string; card: LevelCardWords }; level: { n: number; title: string; slugs: string[] } }) {
  const all = useDone();
  const done = all.has(slug);
  return (
    <div className="mt-7">
      {done ? (
        <p role="status" className="display text-3xl text-up">
          ✓ {words.done}
        </p>
      ) : (
        <button type="button" onClick={() => saveProgress({ lessonSlug: slug, locale, status: "completed" })} className="btn btn-solid">
          {words.mark}
        </button>
      )}
      {done && level.slugs.every((s) => all.has(s)) && <LevelCard level={level.n} title={level.title} words={words.card} />}
    </div>
  );
}

/** Links a lesson to a real, closed signal with the same setup. Shows nothing until one exists. Examples do not count. */
export function MatchingSignal({ patterns, locale, label }: { patterns: string[]; locale: Locale; label: string }) {
  const [match, setMatch] = useState<Signal | null>(null);
  useEffect(() => {
    if (!patterns.length || process.env.NEXT_PUBLIC_API_MODE !== "live") return;
    let here = true;
    getSignals({ status: "closed" })
      .then((r) => here && setMatch(r.signals.find((s) => !s.example && s.pattern && patterns.includes(s.pattern)) ?? null))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, [patterns]);
  return match ? (
    <Link href={href(locale, `/signals/${match.id}`)} className="btn btn-line mt-6">
      {label}
    </Link>
  ) : null;
}
