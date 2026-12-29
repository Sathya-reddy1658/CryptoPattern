"use client";

import gsap from "gsap";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { BoardCopy } from "@/components/signals/board-card";
import { stage } from "@/components/stage/stage-state";
import type { Locale, Signal, SignalsResponse } from "@/lib/contracts";
import { getSignals } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { follow, placeOf } from "@/lib/ui/place";
import { usePrices } from "@/lib/ui/prices";
import { isOpen, signedPercent } from "@/lib/ui/signals";
import { clamp01, mix, ramp, smooth } from "@/lib/ui/trade";
import { isWide } from "@/lib/ui/wide";
import { BigTitle } from "./lower/big-title";
import { PriceRide } from "./lower/price-ride";
import { useStage } from "./stage-host";

/** What a signal is, in three plain lines. The story ends on this ticket and it flies here. Then the price tells the rest. */
export function LiveSignals({ copy, words: w, board, boardWords, locale, first }: { copy: HomeCopy["scene5Signals"]; words: HomeWords["signal"]; board: BoardCopy; boardWords: HomeWords["board2"]; locale: Locale; first: SignalsResponse | null }) {
  const { live } = useStage();
  const section = useRef<HTMLElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const shock = useRef<HTMLSpanElement>(null);

  const land = useCallback(() => {
    const [home, box, words] = [slot.current, section.current, header.current];
    const card = home?.firstElementChild as HTMLElement | null;
    if (!home || !card || !box || !words) return;
    const h = window.innerHeight;
    const wide = isWide();
    const at = placeOf(home);
    const appear = smooth(ramp(stage.story, 0.945, 0.985));
    if (placeOf(box).top > h * 1.02 && appear === 0) {
      card.style.opacity = "0";
      return;
    }
    // Progress follows the slot, so the card drops first and then slides in under the heading.
    const e = clamp01((h * (wide ? 1.3 : 1.45) - at.top) / (h * (wide ? 0.72 : 0.7)));
    const hit = ramp((h * 0.58 - at.top) / h, 0, 0.22);
    if (shock.current) {
      shock.current.style.opacity = (hit > 0 && hit < 1 ? 1 - hit : 0).toFixed(3);
      shock.current.style.transform = `scale(${(1 + hit * 0.25).toFixed(3)}, ${(1 + hit * 0.18).toFixed(3)})`;
    }
    if (e === 1) {
      card.style.transform = card.style.opacity = home.style.zIndex = words.style.clipPath = "";
      return;
    }
    const [drop, slide] = [smooth(clamp01(e * 1.25)), smooth(ramp(e, wide ? 0.6 : 0, 1))];
    const dx = (window.innerWidth * (wide ? 0.68 : 0.5) - at.left - at.width / 2) * (1 - slide);
    const dy = (h * (wide ? 0.5 : 0.58) - at.top - at.height / 2) * (1 - drop);
    // While it hangs in the story it has to fit beside the words, however large its place on the board is.
    const fits = Math.min(1, (window.innerWidth * (wide ? 0.52 : 0.86)) / at.width, (h * (wide ? 0.8 : 0.62)) / at.height);
    const size = mix(fits, 1, drop) * mix(0.15, 1, appear);
    home.style.zIndex = "30";
    card.style.opacity = appear.toFixed(3);
    card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) perspective(1200px) rotateY(${((1 - appear) * -140 + (1 - drop) * -10).toFixed(1)}deg) rotateZ(${(Math.sin(slide * Math.PI) * 4).toFixed(2)}deg) scale(${size.toFixed(3)})`;
    // The falling card uncovers the heading on a phone, so the two never overlap.
    const text = placeOf(words);
    const edge = at.top + at.height / 2 + dy - (at.height * size) / 2 - 14;
    words.style.clipPath = wide ? "" : `inset(0 -20px ${Math.max(0, text.bottom - edge).toFixed(1)}px -20px)`;
  }, []);

  useEffect(() => {
    if (!live) return;
    const home = slot.current;
    const words = header.current;
    const leave = follow(...[section.current, home, words].filter((el) => el !== null));
    gsap.ticker.add(land);
    return () => {
      leave();
      gsap.ticker.remove(land);
      words?.removeAttribute("style");
      home?.firstElementChild?.removeAttribute("style");
    };
  }, [live, land]);

  return (
    <section ref={section} id="signals" data-room="signals" aria-labelledby="signals-title" className="relative z-20 overflow-x-clip pt-16 md:pt-24">
      <div className="shell grid items-center gap-x-16 gap-y-10 pb-16 lg:grid-cols-[1.5fr_1fr]">
        <div ref={header}>
          <BigTitle id="signals-title" text={w.title} />
          <p className="lead mt-5 max-w-[42ch]">{w.sub}</p>
        </div>
        <div ref={slot} className="relative w-full max-w-md max-lg:mx-auto">
          <dl className="ticket num">
            <div className="ticket-head">
              <dt className="display text-4xl">Bitcoin</dt>
              <dd className="tag tag-example">{board.example}</dd>
            </div>
            <div style={{ "--tone": "var(--up)" } as CSSProperties}>
              <dt>
                {w.profit} <small>{w.profitTerm}</small>
              </dt>
              <dd className="ticket-three">
                <span>$61,200</span> <span>$62,400</span> <span>$64,200</span>
              </dd>
            </div>
            <div style={{ "--tone": "var(--gold)" } as CSSProperties}>
              <dt>
                {w.in} <small>{w.inTerm}</small>
              </dt>
              <dd>$60,000</dd>
            </div>
            <div style={{ "--tone": "var(--down-text)" } as CSSProperties}>
              <dt>
                {w.out} <small>{w.outTerm}</small>
              </dt>
              <dd>$58,800</dd>
            </div>
          </dl>
          <span ref={shock} aria-hidden className="shock" />
        </div>
      </div>
      <PriceRide words={w} example={board.example} />
      <Board copy={copy} words={boardWords} board={board} locale={locale} first={first} />
    </section>
  );
}

/** Every signal as one straight track, from the stop on the left to the last target on the right. */
function Board({ copy, words: w, board, locale, first }: { copy: HomeCopy["scene5Signals"]; words: HomeWords["board2"]; board: BoardCopy; locale: Locale; first: SignalsResponse | null }) {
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
    <div className="pb-24 pt-20 md:pb-36 md:pt-28">
      <div className="shell grid items-end gap-x-12 gap-y-4 lg:grid-cols-[1.5fr_1fr]">
        <h3 className="big">{real ? w.title : w.example}</h3>
        <p className="lead max-w-[40ch] lg:pb-3">
          {w.sub} {!real && <strong className="text-gold">{w.exampleSub}</strong>}
        </p>
      </div>
      {failed ? (
        <div role="alert" className="shell mt-8">
          <h4 className="text-2xl font-bold">{copy.error.title}</h4>
          <p className="mt-1">{copy.error.text}</p>
          <button type="button" className="btn btn-solid mt-4" onClick={() => setAsked(asked + 1)}>
            {copy.error.button}
          </button>
        </div>
      ) : data && !list.length ? (
        <div className="shell mt-8">
          <h4 className="text-2xl font-bold">{copy.empty.title}</h4>
          <p className="mt-1">{copy.empty.text.split(". ")[0].replace(/\.?$/, ".")}</p>
        </div>
      ) : (
        <ul className="tracks">
          {list.map((s) => (
            <Track key={s.id} signal={s} price={prices.fresh ? (prices.of[s.symbol] ?? null) : null} copy={copy} words={w} board={board} locale={locale} />
          ))}
        </ul>
      )}
      <div className="shell mt-10">
        <Link href={href(locale, "/signals")} className="btn btn-solid">
          {copy.allButton}
        </Link>
      </div>
    </div>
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
