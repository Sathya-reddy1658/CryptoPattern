"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/lib/contracts";
import { saveProgress } from "@/lib/ui/api";
import { href } from "@/lib/ui/i18n";
import { visibleStreak } from "@/lib/ui/progress";
import { progressStore, useIndiaToday } from "@/lib/ui/store";

const useDone = (slug: string) => progressStore.use().lessons.some((l) => l.lessonSlug === slug && l.status === "completed");

export function LessonDone({ slug, locale }: { slug: string; locale: Locale }) {
  return useDone(slug) ? <span className="shrink-0 rounded-sm bg-up px-2 py-0.5 text-sm font-bold text-[var(--on-up)]">{locale === "en" ? "Done" : "Ho gaya"}</span> : null;
}

export function FinishLesson({ slug, locale, nextHref, nextTitle }: { slug: string; locale: Locale; nextHref?: string; nextTitle?: string }) {
  const en = locale === "en";
  const done = useDone(slug);
  const today = useIndiaToday();
  const streak = progressStore.use().streak;
  const [saving, setSaving] = useState(false);
  const days = today ? visibleStreak(streak, today) : 0;
  return (
    <div className="floor mt-10 rounded-md p-5 md:p-8">
      {done ? (
        <>
          <p role="status" className="text-2xl font-extrabold">
            {en ? "Lesson done." : "Lesson ho gaya."} {days > 0 && (en ? `Day ${days} of learning.` : `Seekhne ka din ${days}.`)}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {nextHref && (
              <Link className="btn btn-solid" href={nextHref}>
                {en ? "Next" : "Agla"}: {nextTitle}
              </Link>
            )}
            <Link className="btn btn-line" href={href(locale, "/play")}>
              {en ? "Practise on a chart" : "Chart par practice karo"}
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="text-lg">{en ? "One lesson a day keeps your streak. Miss a day and a freeze day covers it." : "Roz ek lesson se streak chalti hai. Ek din chhoota toh freeze day sambhal lega."}</p>
          <button
            type="button"
            disabled={saving}
            className="btn btn-solid mt-4"
            onClick={async () => {
              setSaving(true);
              await saveProgress({ lessonSlug: slug, locale, status: "completed" });
              setSaving(false);
            }}
          >
            {en ? "I finished this lesson" : "Maine yeh lesson poora kiya"}
          </button>
        </>
      )}
    </div>
  );
}
