"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { Locale } from "@/lib/contracts";
import { syncProgress } from "@/lib/ui/api";
import { href, percent } from "@/lib/ui/i18n";
import { visibleStreak } from "@/lib/ui/progress";
import { traderTypes, type TraderType } from "@/lib/ui/quiz";
import { accountStore, gameStore, progressStore, quizStore, useIndiaToday } from "@/lib/ui/store";

const copy = {
  en: {
    streak: "Learning streak",
    day: (n: number) => (n === 1 ? "day" : "days"),
    longest: "Longest",
    freeze: "Freeze days left",
    freezeHelp: "A freeze day covers a day you miss. No need to rush.",
    zero: "Finish one lesson to start. Coming back after a break is fine too.",
    lessons: "Lessons",
    of: (a: number, b: number) => `${a} of ${b} done`,
    next: "Continue",
    game: "Candle game",
    gameNone: "You have not played yet.",
    gameLine: (c: number, p: number) => `${c} right out of ${p} (${percent(c / p)}). A coin toss gets about 50%.`,
    best: (n: number) => `Best run: ${n} in a row.`,
    play: "Play",
    quiz: "Your trader type",
    quizNone: "Take the 30-second quiz",
    local: "This is saved on this phone only. Clearing your browser removes it.",
    signin: "Sign in",
    cloud: "This is saved in your account.",
    account: "Your account",
  },
  hinglish: {
    streak: "Seekhne ki streak",
    day: () => "din",
    longest: "Sabse lambi",
    freeze: "Freeze days bache",
    freezeHelp: "Koi din chhoot jaaye toh freeze day sambhal leta hai. Koi jaldi nahi.",
    zero: "Ek lesson poora karo aur shuru. Break ke baad wapas aana bhi theek hai.",
    lessons: "Lessons",
    of: (a: number, b: number) => `${b} mein se ${a} ho gaye`,
    next: "Aage badho",
    game: "Candle game",
    gameNone: "Abhi khela nahi hai.",
    gameLine: (c: number, p: number) => `${p} mein se ${c} sahi (${percent(c / p)}). Sikka uchhalne par lagbhag 50% aata hai.`,
    best: (n: number) => `Best: lagataar ${n}.`,
    play: "Khelo",
    quiz: "Aapka trader type",
    quizNone: "30 second ka quiz khelo",
    local: "Yeh sirf isi phone par save hai. Browser clear kiya toh hat jaayega.",
    signin: "Sign in karo",
    cloud: "Yeh aapke account mein save hai.",
    account: "Aapka account",
  },
};

export function ProgressPanel({ locale, lessons }: { locale: Locale; lessons: { slug: string; title: string }[] }) {
  const t = copy[locale];
  const today = useIndiaToday();
  const progress = progressStore.use();
  const game = gameStore.use();
  const { signedIn } = accountStore.use();
  const { outcome } = quizStore.use();
  useEffect(() => {
    void syncProgress(locale);
  }, [locale]);

  const days = today ? visibleStreak(progress.streak, today) : 0;
  const done = new Set(progress.lessons.filter((l) => l.status === "completed").map((l) => l.lessonSlug));
  const count = lessons.filter((l) => done.has(l.slug)).length;
  const next = lessons.find((l) => !done.has(l.slug));
  const type = outcome && outcome in traderTypes ? traderTypes[outcome as TraderType] : null;

  return (
    <div className="grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
      <section>
        <h2>{t.streak}</h2>
        <p className="num mt-4 flex items-baseline gap-3">
          <span className="text-8xl font-extrabold leading-none text-accent">{days}</span>
          <span className="text-2xl font-bold">{t.day(days)}</span>
        </p>
        <div aria-hidden="true" className="mt-5 grid max-w-xs grid-cols-7 gap-2">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className={`aspect-square rounded-full ${i < days ? "bg-accent" : "bg-rule"}`} />
          ))}
        </div>
        {days === 0 && <p className="mt-4">{t.zero}</p>}
        <dl className="num mt-5 grid max-w-xs gap-2">
          {[
            [t.longest, progress.streak.longestDays],
            [t.freeze, progress.streak.freezeDaysLeft],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between">
              <dt>{k}</dt>
              <dd className="font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 max-w-xs text-base text-muted">{t.freezeHelp}</p>
      </section>
      <div className="grid content-start gap-10">
        <section>
          <h2>{t.lessons}</h2>
          <p className="num mt-2">{t.of(count, lessons.length)}</p>
          {next && (
            <Link className="btn btn-solid mt-4" href={href(locale, `/lessons/${next.slug}`)}>
              {t.next}: {next.title}
            </Link>
          )}
        </section>
        <section className="border-t border-rule pt-8">
          <h2>{t.game}</h2>
          <p className="num mt-2">{game.played ? `${t.gameLine(game.correct, game.played)} ${t.best(game.bestStreak)}` : t.gameNone}</p>
          <Link className="btn btn-line mt-4" href={href(locale, "/play")}>
            {t.play}
          </Link>
        </section>
        <section className="border-t border-rule pt-8">
          <h2>{t.quiz}</h2>
          <Link className="link mt-2 inline-flex min-h-11 items-center text-2xl" href={href(locale, "/quiz")}>
            {type ? type.name[locale] : t.quizNone}
          </Link>
        </section>
        <p className="border-t border-rule pt-6 text-base text-muted">
          {signedIn ? t.cloud : t.local}{" "}
          <Link className="link" href={href(locale, "/sign-in")}>
            {signedIn ? t.account : t.signin}
          </Link>
        </p>
      </div>
    </div>
  );
}
