"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { SignalHead, type BoardCopy } from "@/components/signals/board-card";
import type { FullSignal, Locale } from "@/lib/contracts";
import { getResults } from "@/lib/ui/api";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { signedPercent } from "@/lib/ui/signals";
import { BigTitle } from "./lower/big-title";
import { useMoving, useScrub } from "./lower/scrub";

const SHOWN = 26;
/** Finished trades as a city on a glass floor: wins stand on it, losses hang below it. */
function City({ trades, chosen, cancelled, onPick }: { trades: FullSignal[]; chosen: string | undefined; cancelled: string; onPick: (t: FullSignal) => void }) {
  const line = [...trades].slice(0, SHOWN).reverse();
  const top = Math.max(0.001, ...line.map((t) => Math.abs(t.resultAfterFees ?? 0)));
  const root = useRef<HTMLDivElement>(null);
  const moving = useMoving();
  const hand = useRef({ held: false, from: 0, at: 0, start: 0 });
  /** Pull the city sideways to walk along it. */
  const pull = (e: PointerEvent<HTMLDivElement>) => {
    const h = hand.current;
    if (!h.held) return;
    const reach = line.length * 30;
    h.at = Math.max(-reach, Math.min(reach, h.start + e.clientX - h.from));
    if (Math.abs(e.clientX - h.from) > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.style.setProperty("--drag", `${h.at.toFixed(0)}px`);
  };
  useScrub(root, moving, ({ pass }, el) => el.style.setProperty("--pass", pass.toFixed(4)));
  return (
    <div
      ref={root}
      className="city cursor-grab touch-pan-y select-none active:cursor-grabbing"
      onPointerDown={(e) => Object.assign(hand.current, { held: true, from: e.clientX, start: hand.current.at })}
      onPointerMove={pull}
      onPointerUp={() => void (hand.current.held = false)}
      onPointerCancel={() => void (hand.current.held = false)}
      onPointerLeave={() => void (hand.current.held = false)}
    >
      <ul className="city-row" style={{ "--n": line.length, "--pass": 0.5 } as CSSProperties}>
        <li aria-hidden className="city-floor" />
        {line.map((t, i) => {
          const v = t.resultAfterFees;
          return (
            <li key={t.id} className="city-lot" style={{ "--i": i, "--size": v === null ? 0.02 : Math.abs(v) / top } as CSSProperties}>
              <button type="button" aria-pressed={chosen === t.id} aria-label={`${t.coin} ${t.direction}, ${v === null ? cancelled : signedPercent(v)}`} onClick={() => onPick(t)} onPointerEnter={(e) => e.pointerType === "mouse" && onPick(t)} className={`tower ${v === null ? "tower-flat" : v < 0 ? "tower-loss" : ""}`}>
                <i />
                <i />
                <i />
                <span>{t.coin}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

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
    <section aria-labelledby="record-title" className="relative z-10 overflow-clip bg-[#04080c] pb-20 pt-20 md:pb-28 md:pt-28">
      <div className="shell relative z-10 grid gap-x-12 gap-y-6 lg:grid-cols-[1.35fr_1fr]">
        <BigTitle id="record-title" text={copy.title} className="max-w-[11ch]" />
        <div className="lg:pt-4">
          <p className="lead max-w-[38ch]">{copy.sub}</p>
          {trades?.some((t) => t.example) && <p className="tag tag-example mt-5 !whitespace-normal !text-base">{examples}</p>}
        </div>
      </div>
      {trades?.length ? (
        <>
          <City trades={trades} chosen={chosen?.id} onPick={setChosen} cancelled={board.status.cancelled} />
          <div className="shell">
            <div className="city-read" aria-live="polite">
              {chosen ? (
                <>
                  <SignalHead signal={chosen} copy={board} />
                  <p className={`display num text-6xl md:text-8xl ${(chosen.resultAfterFees ?? 0) < 0 ? "text-[var(--down-text)]" : "text-up"}`}>{chosen.resultAfterFees === null ? "–" : signedPercent(chosen.resultAfterFees)}</p>
                  <div>
                    <p className="text-lg font-semibold">
                      {board.status[chosen.status]} <span className="font-normal text-muted">{board.words.result}</span>
                    </p>
                    <Link href={href(locale, `/signals/${chosen.id}`)} className="link inline-flex min-h-11 items-center">
                      {board.words.full}
                    </Link>
                  </div>
                </>
              ) : (
                <p>{w.pick}</p>
              )}
              <Link href={href(locale, copy.button.href)} className="btn btn-line lg:ml-auto">
                {copy.button.label}
              </Link>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="city">
            <ul aria-hidden className="city-row" style={{ "--n": 20, "--pass": 0.5 } as CSSProperties}>
              <li className="city-floor" />
            </ul>
            <p className="lead absolute inset-x-5 top-1/2 mx-auto max-w-[40ch] -translate-y-1/2 bg-[#04080c]/80 p-5 text-center">{trades ? copy.empty : w.loading}</p>
          </div>
          <div className="shell">
            <Link href={href(locale, copy.button.href)} className="btn btn-line">
              {copy.button.label}
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
