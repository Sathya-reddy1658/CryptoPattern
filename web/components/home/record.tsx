"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Skyline } from "@/components/results/results";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import type { FullSignal, Locale } from "@/lib/contracts";
import { getResults } from "@/lib/ui/api";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";

/** Every finished trade as a block, up or down. With no trades yet it says so, and nothing else. */
export function Record({ copy, words: w, board, examples, locale }: { copy: HomeCopy["scene9Record"]; words: HomeWords["record"]; board: BoardCopy; examples: string; locale: Locale }) {
  const [trades, setTrades] = useState<FullSignal[] | null>(null);
  const [chosen, setChosen] = useState<FullSignal | null>(null);
  useEffect(() => {
    let gone = false;
    getResults("all").then(
      (r) => {
        if (gone) return;
        const list = (r?.trades ?? []).slice(0, 40);
        setTrades(list);
        // A loss is picked first: it is the thing other sites hide.
        setChosen(list.find((t) => (t.resultAfterFees ?? 0) < 0) ?? list[0] ?? null);
      },
      () => !gone && setTrades([]),
    );
    return () => {
      gone = true;
    };
  }, []);
  return (
    <section aria-labelledby="record-title" className="relative z-10 border-y border-rule bg-bg py-16 md:py-24">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h2 id="record-title" className="max-w-[12ch]">
            {copy.title}
          </h2>
          <p className="lead max-w-[38ch]">{copy.sub}</p>
        </div>
        {trades?.length ? (
          <>
            {trades.some((t) => t.example) && <p className="tag tag-example mt-7 !whitespace-normal !text-base">{examples}</p>}
            <div className="mt-6">
              <Skyline trades={trades} chosen={chosen?.id} onPick={setChosen} cancelled={board.status.cancelled} size="h-72 md:h-96" />
            </div>
            <div className="mt-6 flex min-h-24 flex-wrap items-center gap-x-10 gap-y-3" aria-live="polite">
              {chosen ? (
                <>
                  <SignalHead signal={chosen} copy={board} />
                  <StatusLine signal={chosen} copy={board} />
                  <Link href={href(locale, `/signals/${chosen.id}`)} className="link inline-flex min-h-11 items-center">
                    {board.words.full}
                  </Link>
                </>
              ) : (
                <p>{w.pick}</p>
              )}
            </div>
          </>
        ) : (
          <div className="relative mt-10 grid h-56 place-items-center border-y border-white/15">
            <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-white/40" />
            <p className="lead relative max-w-[40ch] bg-bg px-6 text-center">{trades ? copy.empty : w.loading}</p>
          </div>
        )}
        <Link href={href(locale, copy.button.href)} className="btn btn-line mt-6">
          {copy.button.label}
        </Link>
      </div>
    </section>
  );
}
