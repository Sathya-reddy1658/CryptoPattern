"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import type { BoardCopy } from "@/components/signals/board-card";
import type { Locale, Signal, SignalsResponse } from "@/lib/contracts";
import { getSignals } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { usePrices } from "@/lib/ui/prices";
import { isOpen, signedPercent } from "@/lib/ui/signals";
import { clamp01 } from "@/lib/ui/trade";
import { BigTitle } from "./lower/big-title";

/** What a signal is, shown on three of them: each one straight track, from the stop on the left to the last target on the right. */
export function LiveSignals({ copy, words: w, board, locale, first }: { copy: HomeCopy["scene5Signals"]; words: HomeWords["board2"]; board: BoardCopy; locale: Locale; first: SignalsResponse | null }) {
  const prices = usePrices();
  const [data, setData] = useState<SignalsResponse | null>(first);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let gone = false;
    getSignals({}).then(
      (r) => {
        if (gone) return;
        setData(r);
        setFailed(false);
      },
      () => !gone && setFailed(true),
    );
    return () => {
      gone = true;
    };
  }, [asked]);
  const all = (data?.signals ?? []).filter((s) => s.status !== "cancelled");
  // One that can be read in full comes first, so the first line explains the rest.
  const lead = all.find((s) => !s.locked && isOpen(s)) ?? all.find((s) => !s.locked);
  const rest = all.filter((s) => s !== lead);
  // The finished one shows a loss if there is one: a win as the only result would look like a promise.
  const ended = rest.filter((s) => !s.locked && !isOpen(s) && s.status !== "waiting");
  const lost = ended.filter((s) => !s.locked && (s.resultAfterFees ?? 0) < 0);
  // One that ended at its stop explains itself: the loss is the distance drawn on the bar.
  const over = lost.find((s) => s.status === "stopped") ?? lost[0] ?? ended[0];
  // Three are enough to learn how to read them. The rest is one tap away.
  const list = [...(lead ? [lead] : []), ...(over ? [over] : []), ...rest.filter((s) => s.locked).slice(0, 1)];
  const real = list.some((s) => !s.example);
  return (
    <section id="signals" data-room="signals" aria-labelledby="signals-title" className="board relative z-20 overflow-x-clip pb-24 pt-20 md:pb-36 md:pt-28">
      <div className="shell grid items-end gap-x-12 gap-y-4 lg:grid-cols-[1.5fr_1fr]">
        <BigTitle id="signals-title" text={real ? w.title : w.example} />
        <p className="lead max-w-[40ch] lg:pb-3">
          {w.sub} {!real && <strong className="text-gold">{w.exampleSub}</strong>}
        </p>
      </div>
      {failed ? (
        <div role="alert" className="shell mt-8">
          <h3 className="text-2xl font-bold">{copy.error.title}</h3>
          <p className="mt-1">{copy.error.text}</p>
          <button type="button" className="btn btn-solid mt-4" onClick={() => setAsked(asked + 1)}>
            {copy.error.button}
          </button>
        </div>
      ) : data && !list.length ? (
        <div className="shell mt-8">
          <h3 className="text-2xl font-bold">{copy.empty.title}</h3>
          <p className="mt-1">{copy.empty.text.split(". ")[0].replace(/\.?$/, ".")}</p>
        </div>
      ) : (
        <ul className="tracks">
          {list.map((s) => (
            <Track key={s.id} signal={s} price={prices.fresh ? (prices.of[s.symbol] ?? null) : null} copy={copy} words={w} board={board} locale={locale} />
          ))}
        </ul>
      )}
      <div className="shell mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
        <Link href={href(locale, "/signals")} className="btn btn-solid">
          {copy.allButton}
        </Link>
        <Link href={href(locale, "/results")} className="link inline-flex min-h-11 items-center">
          {w.results}
        </Link>
      </div>
    </section>
  );
}

function Track({ signal: s, price, copy, words: w, board, locale }: { signal: Signal; price: number | null; copy: HomeCopy["scene5Signals"]; words: HomeWords["board2"]; board: BoardCopy; locale: Locale }) {
  const result = s.locked ? null : s.resultAfterFees;
  const reached = s.status === "tp1" ? 1 : s.status === "tp2" ? 2 : s.status === "tp3" ? 3 : 0;
  const open = isOpen(s);
  const state = s.status === "waiting" ? w.waiting : open ? (reached ? fill(w.tp, { n: reached }) : w.active) : result === null || result === 0 ? w.even : result > 0 ? w.won : w.lost;
  // Where the trade stands at this moment, so a losing one never looks cheerful.
  const moved = !s.locked && open && s.status !== "waiting" && price !== null ? (price / Number(s.entry) - 1) * (s.direction === "long" ? 1 : -1) : null;
  const tone = s.status === "waiting" ? "var(--gold)" : open ? (moved !== null && moved < 0 ? "var(--down)" : "var(--up)") : result !== null && result < 0 ? "var(--down)" : result ? "var(--up)" : "var(--muted)";
  const head = (
    <div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="track-coin">{s.coin}</span>
        {s.example && <span className="tag tag-example">{board.example}</span>}
      </p>
      <p className="mt-1 text-lg font-semibold">
        {s.direction === "long" ? w.long : w.short} <span className="text-base font-normal text-muted">({s.direction})</span>
      </p>
    </div>
  );
  if (s.locked)
    return (
      <li className="track track-pro" style={{ "--tone": "var(--gold)" } as CSSProperties}>
        <Link href={href(locale, "/pro")} className="shell track-row">
          {head}
          {/* No numbers here: the server never sends them for a locked signal. */}
          <span aria-hidden className="track-shutter">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <path d="M5 10H19V21H5zM8 10V7A4 4 0 0 1 16 7V10M12 14V17" />
            </svg>
          </span>
          <span>
            <strong className="block text-xl text-gold">{copy.locked.title}</strong>
            <span>{copy.locked.text}</span>
          </span>
        </Link>
      </li>
    );
  const [stop, entry, last] = [Number(s.stop), Number(s.entry), Number(s.targets[2])];
  const at = (v: number) => clamp01((v - stop) / (last - stop));
  const here = open ? price : null;
  return (
    <li className="track" style={{ "--tone": tone } as CSSProperties}>
      <Link href={href(locale, `/signals/${s.id}`)} aria-label={`${s.coin}: ${state} ${w.open}`} className="shell track-row">
        {head}
        <span className="track-line num" style={{ "--in": at(entry), "--now": here === null ? at(entry) : at(here) } as CSSProperties}>
          <span className="track-bar" />
          <span className="track-end">
            {w.stop}
            <b>${stop.toLocaleString("en-US")}</b>
          </span>
          <span className="track-entry">
            {w.entry}
            <b>${entry.toLocaleString("en-US")}</b>
          </span>
          {s.targets.map((t, i) => (
            <i key={i} className={`track-target ${i < reached ? "track-hit" : ""}`} style={{ left: `${at(Number(t)) * 100}%` }} />
          ))}
          <span className="track-end track-end-right">
            {w.last}
            <b>${last.toLocaleString("en-US")}</b>
          </span>
          {here !== null && <span className="track-dot" />}
        </span>
        <span>
          <strong className="block text-xl" style={{ color: tone === "var(--down)" ? "var(--down-text)" : tone }}>
            {moved === null ? state : fill(moved < 0 ? w.down : w.up, { x: `${Math.abs(moved * 100).toFixed(1)}%` })}
          </strong>
          {moved !== null && <span className="block">{state}</span>}
          {s.status === "closed" && <span className="block">{w.early}</span>}
          {result !== null && (
            <span className="display num text-4xl">
              {signedPercent(result)} <span className="font-sans text-base font-normal tracking-normal text-muted">{board.words.result}</span>
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
