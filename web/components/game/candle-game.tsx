"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PowderChart } from "@/components/chart/powder-chart";
import { Icon } from "@/components/shell/icons";
import type { GameGuess, Locale } from "@/lib/contracts";
import { ApiFailure, getRound, postAnswer } from "@/lib/ui/api";
import type { Answer, Round } from "@/lib/ui/backend-types";
import { isUp } from "@/lib/ui/chart";
import { percent, shortDate } from "@/lib/ui/i18n";
import { luckRange, recordGuess } from "@/lib/ui/progress";
import { gameStore } from "@/lib/ui/store";
import { LuckChart } from "./luck-chart";

const copy = {
  en: {
    up: "Up",
    down: "Down",
    hint: "Tap a button, or draw the next candle in the dotted box.",
    more: "Draw a bit longer, up or down.",
    legend: "Green went up. Pink, with a line inside, went down.",
    interval: { "15m": "15-minute candles", "1h": "1-hour candles", "4h": "4-hour candles", "1d": "1-day candles", "1w": "1-week candles" },
    right: "Right.",
    wrong: "Not this time.",
    late: "Time up.",
    wentUp: (n: number) => (n === 1 ? "The next candle went up." : `After ${n} candles, price closed higher.`),
    wentDown: (n: number) => (n === 1 ? "The next candle went down." : `After ${n} candles, price closed lower.`),
    many: (n: number) => `${n} candles are hidden. Will the last one close higher or lower than now?`,
    notCounted: "Your guess was right, but it came after 10 minutes, so it does not count.",
    next: "Next round, 10 seconds",
    nextCalm: "Next round",
    start: "Start, 10 seconds",
    startCalm: "Start",
    loading: "Bringing a chart",
    error: "The chart did not load. Your internet may be slow.",
    retry: "Try again",
    timer: "10-second timer",
    seconds: "seconds left",
    streak: "In a row",
    best: "Best",
    score: "Right",
    luck: "Your score next to a coin toss",
    inside: "You are inside the range luck gives. Most people are.",
    above: "That is more than luck usually gives. Play more rounds before you trust it.",
    below: "That is less than luck usually gives. It happens.",
    chart: "Real past chart",
  },
  hinglish: {
    up: "Upar",
    down: "Neeche",
    hint: "Button dabao, ya dotted box mein ungli se agli candle banao.",
    more: "Thoda aur lamba banao, upar ya neeche.",
    legend: "Hara matlab upar gaya. Pink, beech mein line wala, matlab neeche.",
    interval: { "15m": "15 minute ki candles", "1h": "1 ghante ki candles", "4h": "4 ghante ki candles", "1d": "1 din ki candles", "1w": "1 hafte ki candles" },
    right: "Sahi pakde!",
    wrong: "Is baar nahi.",
    late: "Time khatam.",
    wentUp: (n: number) => (n === 1 ? "Agli candle upar gayi." : `${n} candles baad price upar band hua.`),
    wentDown: (n: number) => (n === 1 ? "Agli candle neeche gayi." : `${n} candles baad price neeche band hua.`),
    many: (n: number) => `${n} candles chhupi hain. Aakhri wali abhi ke price se upar band hogi ya neeche?`,
    notCounted: "Guess sahi tha, par 10 minute ke baad aaya, isliye gina nahi gaya.",
    next: "Agla round, 10 second",
    nextCalm: "Agla round",
    start: "Shuru karo, 10 second",
    startCalm: "Shuru karo",
    loading: "Chart aa raha hai",
    error: "Chart load nahi hua. Shayad internet slow hai.",
    retry: "Phir se try karo",
    timer: "10 second ka timer",
    seconds: "second bache",
    streak: "Lagataar sahi",
    best: "Best",
    score: "Sahi",
    luck: "Aapka score aur sikke ka score",
    inside: "Aap wahin ho jahan tukka bhi pahunch jaata hai. Zyada log yahin hote hain.",
    above: "Yeh tukke se zyada hai. Par bharosa karne se pehle aur rounds khelo.",
    below: "Yeh tukke se bhi kam hai. Hota hai.",
    chart: "Asli purana chart",
  },
};

/** Rounds are ten seconds even if the server allows longer. */
const ROUND_SECONDS = 10;
/** More candles than this turn into hairlines on a phone. */
const MOST_CANDLES = 24;

type Phase = "idle" | "loading" | "open" | "sending" | "answered" | "error";

interface Props {
  locale: Locale;
  first: Round;
  /** On the homepage the first chart is open straight away, with no timer. */
  hero?: boolean;
}

export function CandleGame({ locale, first, hero = false }: Props) {
  const t = copy[locale];
  const [round, setRound] = useState(first);
  const [phase, setPhase] = useState<Phase>(hero ? "open" : "idle");
  const [result, setResult] = useState<Answer | null>(null);
  const [late, setLate] = useState(false);
  const [guessed, setGuessed] = useState<GameGuess | null>(null);
  const [timerOn, setTimerOn] = useState(true);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [left, setLeft] = useState(ROUND_SECONDS);
  const [nudge, setNudge] = useState(false);
  const saved = gameStore.use();
  const totals = result?.totals ?? saved;
  const nextButton = useRef<HTMLButtonElement>(null);
  const pending = useRef<GameGuess | null>(null);

  const open = useCallback(
    (r: Round) => {
      const seconds = Math.min(ROUND_SECONDS, r.timeLimitSeconds);
      setLeft(seconds);
      setDeadline(timerOn ? Date.now() + seconds * 1000 : null);
      setPhase("open");
    },
    [timerOn],
  );

  const answer = useCallback(
    async (guess: GameGuess | null) => {
      pending.current = guess;
      setGuessed(guess);
      setDeadline(null);
      setNudge(false);
      setPhase("sending");
      try {
        const res = await postAnswer({ roundId: round.roundId, guess });
        gameStore.set(res.totals ?? recordGuess(gameStore.get(), res.correct, res.chanceRate));
        setLate(guess === null);
        setResult(res);
        setPhase("answered");
      } catch (e) {
        // The first reply was lost and this round is closed, or it no longer exists: deal a new one.
        if (e instanceof ApiFailure && (e.status === 409 || e.status === 404)) pending.current = null;
        setPhase("error");
      }
    },
    [round.roundId],
  );

  const next = async () => {
    setPhase("loading");
    try {
      const r = await getRound();
      setResult(null);
      setRound(r);
      open(r);
    } catch {
      setResult(null);
      setPhase("error");
      pending.current = null;
    }
  };

  useEffect(() => {
    if (phase !== "open" || deadline === null) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) void answer(null);
    };
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [phase, deadline, answer]);

  useEffect(() => {
    // Keep keyboard players in place: the buttons they used have just gone.
    if (phase === "answered") nextButton.current?.focus({ preventScroll: true });
  }, [phase]);

  const [shown, revealed] = useMemo(
    () => [
      round.candles.slice(-MOST_CANDLES),
      result && result.revealed.map((c) => ({ open: c.open * result.scale.price, high: c.high * result.scale.price, low: c.low * result.scale.price, close: c.close * result.scale.price })),
    ],
    [round, result],
  );
  const ups = shown.filter(isUp).length;
  const n = shown.length;
  const change = shown[n - 1].close / shown[0].open - 1;
  const label =
    locale === "en"
      ? `Real past chart with ${n} candles: ${ups} up and ${n - ups} down. Price moved ${percent(change, 1)} from first to last. What came next is hidden.`
      : `Asli purana chart, ${n} candles: ${ups} upar, ${n - ups} neeche. Shuru se ab tak price ${percent(change, 1)} hila. Aage kya hua, woh chhupa hai.`;

  const timed = phase === "open" && deadline !== null;
  const { played, correct } = totals;
  const answered = phase === "answered" && result;
  // Without the timer, an answer can miss the server's own limit of 10 minutes.
  const overtime = !late && result !== null && !result.correct && guessed === result.answer;

  return (
    <div>
      <div className="flex min-h-9 items-center justify-between gap-4 pb-2 text-base font-semibold">
        <p>
          {answered ? (
            <>
              {result.symbol.replace("USDT", " / USDT")}, {shortDate(result.revealed[0].openTime)}
            </>
          ) : (
            <>
              {t.chart}, {t.interval[round.interval]}
            </>
          )}
        </p>
        {timed && (
          <p className="flex items-center gap-2" role="timer" aria-live="off">
            <span className="hidden gap-1 min-[380px]:flex" aria-hidden="true">
              {Array.from({ length: ROUND_SECONDS }, (_, i) => (
                <span key={i} className={`size-1.5 rounded-full ${i < left ? "bg-accent" : "bg-rule"}`} />
              ))}
            </span>
            <span className="num w-[2ch] text-right text-2xl font-extrabold leading-none">{left}</span>
            <span className="sr-only">{t.seconds}</span>
          </p>
        )}
      </div>

      <div className={phase === "idle" || phase === "loading" ? "opacity-45" : ""}>
        <PowderChart candles={shown} label={label} drawable hidden={round.hiddenCount} onDraw={phase === "open" ? (g) => (g ? void answer(g) : setNudge(true)) : undefined} revealed={revealed} />
      </div>

      <div className="mt-3 min-h-[7.75rem]">
        {(phase === "open" || phase === "sending") && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn btn-up min-h-16 text-2xl" disabled={phase === "sending"} onClick={() => void answer("up")}>
                <Icon name="up" /> {t.up}
              </button>
              <button type="button" className="btn btn-down min-h-16 text-2xl" disabled={phase === "sending"} onClick={() => void answer("down")}>
                <Icon name="down" /> {t.down}
              </button>
            </div>
            <p className="mt-2 text-base text-muted" aria-live="polite">
              {nudge ? t.more : round.hiddenCount > 1 ? t.many(round.hiddenCount) : t.hint}
            </p>
          </>
        )}
        {phase === "idle" && (
          <button type="button" className="btn btn-solid min-h-16 w-full text-2xl" onClick={() => void next()}>
            {timerOn ? t.start : t.startCalm}
          </button>
        )}
        {phase === "loading" && <p className="py-5 text-xl font-semibold">{t.loading}</p>}
        {phase === "error" && (
          <div role="alert">
            <p className="font-semibold">{t.error}</p>
            <button type="button" className="btn btn-solid mt-2" onClick={() => (pending.current ? void answer(pending.current) : void next())}>
              {t.retry}
            </button>
          </div>
        )}
        {answered && (
          <div className="grid gap-2">
            <p role="status" className="text-xl font-bold leading-snug">
              {late ? t.late : result.correct ? t.right : overtime ? t.notCounted : t.wrong} {(result.answer === "up" ? t.wentUp : t.wentDown)(result.revealed.length)}
            </p>
            <button ref={nextButton} type="button" className="btn btn-solid min-h-16 text-xl" onClick={() => void next()}>
              {timerOn ? t.next : t.nextCalm}
            </button>
          </div>
        )}
      </div>

      {(saved.played > 0 || !hero) && (
        <div className="mt-4 border-t border-rule pt-4">
          <dl className="num flex flex-wrap gap-x-8 gap-y-2">
            {[
              [t.score, totals.played ? `${totals.correct} / ${totals.played}` : "0"],
              [t.streak, String(totals.currentStreak)],
              [t.best, String(totals.bestStreak)],
            ].map(([name, value]) => (
              <div key={name} className="flex items-baseline gap-2">
                <dt className="text-base text-muted">{name}</dt>
                <dd className="text-2xl font-extrabold">{value}</dd>
              </div>
            ))}
          </dl>
          {played >= 3 && (
            <div className="mt-4">
              <h2 className="text-xl">{t.luck}</h2>
              <LuckChart played={played} correct={correct} locale={locale} p={totals.expectedByChance / played || undefined} />
              <Verdict played={played} correct={correct} t={t} />
            </div>
          )}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 text-base text-muted">
        <p>{t.legend}</p>
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" className="size-5 accent-[var(--p-accent)]" checked={timerOn} onChange={(e) => setTimerOn(e.target.checked)} />
          {t.timer}
        </label>
      </div>
    </div>
  );
}

function Verdict({ played, correct, t }: { played: number; correct: number; t: (typeof copy)["en"] }) {
  const [lo, hi] = luckRange(played);
  return <p className="mt-2 max-w-[42ch] font-semibold">{correct > hi ? t.above : correct < lo ? t.below : t.inside}</p>;
}
