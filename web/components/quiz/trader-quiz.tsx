"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/shell/icons";
import type { Locale } from "@/lib/contracts";
import { saveQuiz } from "@/lib/ui/api";
import { href } from "@/lib/ui/i18n";
import { QUIZ_ID, quizQuestions, traderFrom, traderTypes, type TraderType } from "@/lib/ui/quiz";
import { quizStore } from "@/lib/ui/store";
import { CARD_H, CARD_W, drawShareCard } from "./share-card";

const copy = {
  en: {
    of: (i: number, n: number) => `${i} of ${n}`,
    back: "Back",
    lesson: "Start your lesson",
    play: "Play the candle game",
    share: "Share card",
    download: "Download card",
    again: "Take it again",
    card: "Your card for Instagram stories",
    failed: "The card could not be shared. Try the download link.",
    alt: (n: string) => `Share card that says ${n}, with the crypto risk warning at the bottom.`,
  },
  hinglish: {
    of: (i: number, n: number) => `${i} / ${n}`,
    back: "Peeche",
    lesson: "Apna lesson shuru karo",
    play: "Candle game khelo",
    share: "Card share karo",
    download: "Card download karo",
    again: "Phir se khelo",
    card: "Instagram story ke liye aapka card",
    failed: "Card share nahi hua. Download button try karo.",
    alt: (n: string) => `Share card jis par ${n} likha hai, neeche crypto risk warning ke saath.`,
  },
};

/** `lessons` maps each result to a lesson link that exists right now. */
export function TraderQuiz({ locale, lessons }: { locale: Locale; lessons: Record<TraderType, string> }) {
  const t = copy[locale];
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const q = quizQuestions[step];

  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  const go = (n: number) => {
    moved.current = true;
    setStep(n);
  };

  if (!q) {
    return (
      <Result
        locale={locale}
        type={traderFrom(answers)}
        lessons={lessons}
        heading={heading}
        onAgain={() => {
          setAnswers({});
          go(0);
        }}
      />
    );
  }

  const choose = (option: string) => {
    const next = { ...answers, [q.id]: option };
    setAnswers(next);
    go(step + 1);
    if (step === quizQuestions.length - 1) {
      const outcome = traderFrom(next);
      quizStore.set({ outcome });
      void saveQuiz({ quizId: QUIZ_ID, outcome, answers: next });
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3">
        <span className="num font-bold">{t.of(step + 1, quizQuestions.length)}</span>
        <span className="flex gap-2" aria-hidden="true">
          {quizQuestions.map((x, i) => (
            <span key={x.id} className={`size-3 rounded-full ${i <= step ? "bg-accent" : "bg-rule"}`} />
          ))}
        </span>
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-4 min-h-[4.5rem] text-3xl outline-none md:min-h-0 md:text-5xl">
        {q.ask[locale]}
      </h2>
      <ul className="mt-6 grid gap-3">
        {q.options.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              onClick={() => choose(o.id)}
              className="min-h-16 w-full rounded-md border-2 border-rule px-5 py-3 text-left text-xl font-semibold leading-snug hover:border-current active:bg-raise"
            >
              {o.label[locale]}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-3 min-h-11">
        {step > 0 && (
          <button type="button" className="link min-h-11" onClick={() => go(step - 1)}>
            {t.back}
          </button>
        )}
      </div>
    </div>
  );
}

function Result({
  locale,
  type,
  lessons,
  heading,
  onAgain,
}: {
  locale: Locale;
  type: TraderType;
  lessons: Record<TraderType, string>;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onAgain: () => void;
}) {
  const t = copy[locale];
  const info = traderTypes[type];
  const canvas = useRef<HTMLCanvasElement>(null);
  const [card, setCard] = useState<{ file: File; url: string; canShare: boolean } | null>(null);
  const [failed, setFailed] = useState(false);

  // Make the image before anyone taps: share sheets only open straight after a tap,
  // and encoding a big picture can take a slow phone a while.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    let url = "";
    void drawShareCard(el, info, locale).then(() => {
      if (gone) return;
      el.toBlob((blob) => {
        if (gone) return;
        if (!blob) return setFailed(true);
        const file = new File([blob], `trader-type-${type}.png`, { type: "image/png" });
        url = URL.createObjectURL(file);
        setCard({ file, url, canShare: Boolean(navigator.canShare?.({ files: [file] })) });
      }, "image/png");
    });
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [info, locale, type]);

  const share = async (file: File) => {
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      // Closing the share sheet is not a failure.
      if ((e as Error).name !== "AbortError") setFailed(true);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[7fr_4fr] lg:gap-16">
      <div>
        <h2 ref={heading} tabIndex={-1} className="text-6xl text-accent outline-none md:text-8xl">
          {info.name[locale]}
        </h2>
        <p className="mt-4 text-2xl font-bold leading-snug">{info.line[locale]}</p>
        <p className="mt-4 max-w-[52ch] text-lg">{info.body[locale]}</p>
        <div className="mt-7 grid gap-3 sm:flex">
          <Link className="btn btn-solid" href={lessons[type]}>
            {t.lesson}
          </Link>
          <Link className="btn btn-line" href={href(locale, "/play")}>
            {t.play}
          </Link>
        </div>
        <button type="button" className="link mt-5 min-h-11" onClick={onAgain}>
          {t.again}
        </button>
      </div>
      <div>
        <h3>{t.card}</h3>
        <canvas ref={canvas} width={CARD_W} height={CARD_H} role="img" aria-label={t.alt(info.name[locale])} className="mt-3 w-full max-w-72 rounded-md border-2 border-rule" />
        <div className="mt-4 flex min-h-32 max-w-72 flex-col gap-3">
          {card?.canShare && (
            <button type="button" className="btn btn-solid" onClick={() => void share(card.file)}>
              <Icon name="share" /> {t.share}
            </button>
          )}
          {card && (
            <a className="btn btn-line" href={card.url} download={card.file.name}>
              {t.download}
            </a>
          )}
          {failed && <p role="alert">{t.failed}</p>}
        </div>
      </div>
    </div>
  );
}
