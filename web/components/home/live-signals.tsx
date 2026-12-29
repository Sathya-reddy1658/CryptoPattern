"use client";

import gsap from "gsap";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { BoardCard, SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import { Distances, Ladder } from "@/components/signals/ladder";
import { SignalChart } from "@/components/signals/signal-chart";
import { stage } from "@/components/stage/stage-state";
import type { FullSignal, Locale, SignalDirection, SignalsResponse, SignalTab } from "@/lib/contracts";
import { getSignals } from "@/lib/ui/api";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { usePrices } from "@/lib/ui/prices";
import { isOpen } from "@/lib/ui/signals";
import { clamp01, mix, ramp, smooth } from "@/lib/ui/trade";
import { isWide } from "@/lib/ui/wide";
import { BigTitle } from "./lower/big-title";
import { useMoving, useScrub } from "./lower/scrub";
import { Scramble } from "./scramble";
import { useStage } from "./stage-host";

type Filter = "all" | SignalTab | SignalDirection;
const filters: Filter[] = ["all", "active", "waiting", "closed", "long", "short"];
const queryFor = (f: Filter) => (f === "all" ? {} : f === "long" || f === "short" ? { direction: f } : { status: f });

/** Scene 5. The large card is the one the story folds into: it waits in the middle of the screen, then flies to its place. */
export function LiveSignals({ copy, board, locale, first }: { copy: HomeCopy["scene5Signals"]; board: BoardCopy; locale: Locale; first: SignalsResponse | null }) {
  const { live } = useStage();
  const prices = usePrices();
  const [filter, setFilter] = useState<Filter>("all");
  const [data, setData] = useState<SignalsResponse | null>(first);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState(0);
  const section = useRef<HTMLElement>(null);
  const slot = useRef<HTMLLIElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const shock = useRef<HTMLSpanElement>(null);
  const hand = useRef<HTMLUListElement>(null);
  const ghost = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let gone = false;
    getSignals(queryFor(filter)).then(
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
  }, [filter, asked]);

  const land = useCallback(() => {
    const [home, box, words] = [slot.current, section.current, header.current];
    const card = home?.firstElementChild as HTMLElement | null;
    if (!home || !card || !box || !words) return;
    const h = window.innerHeight;
    const wide = isWide();
    const at = home.getBoundingClientRect();
    const appear = smooth(ramp(stage.story, 0.945, 0.985));
    if (box.getBoundingClientRect().top > h * 1.02 && appear === 0) {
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
    const text = words.getBoundingClientRect();
    const edge = at.top + at.height / 2 + dy - (at.height * size) / 2 - 14;
    words.style.clipPath = wide ? "" : `inset(0 -20px ${Math.max(0, text.bottom - edge).toFixed(1)}px -20px)`;
  }, []);

  useEffect(() => {
    if (!live || filter !== "all") return;
    const home = slot.current;
    const words = header.current;
    gsap.ticker.add(land);
    return () => {
      gsap.ticker.remove(land);
      words?.removeAttribute("style");
      home?.firstElementChild?.removeAttribute("style");
    };
  }, [live, filter, land]);

  const moving = useMoving();
  useScrub(section, moving, ({ pass }) => {
    // The four cards lie on one pile, then fan out as they come up the screen.
    const at = hand.current?.getBoundingClientRect().top;
    if (at !== undefined) hand.current!.style.setProperty("--deal", smooth(ramp((window.innerHeight * 0.98 - at) / window.innerHeight, 0, 0.42)).toFixed(3));
    if (ghost.current) ghost.current.style.transform = `translate3d(${(18 - pass * 60).toFixed(2)}vw, 0, 0)`;
  });

  const signals = data?.signals ?? [];
  const price = (symbol: string) => (prices.fresh ? (prices.of[symbol] ?? null) : null);
  const shown = signals.filter((s): s is FullSignal => !s.locked && s.status !== "cancelled");
  const lead = shown.find(isOpen) ?? shown[0];
  const rest = signals.filter((s) => s !== lead).slice(0, 4);
  return (
    <section ref={section} id="signals" data-room="signals" aria-labelledby="signals-title" className="relative z-20 overflow-x-clip pb-24 pt-16 md:pb-36 md:pt-24">
      {lead && (
        <p ref={ghost} aria-hidden className="ghost-coin">
          {lead.coin} {lead.coin} {lead.coin}
        </p>
      )}
      <div className="shell">
        <div ref={header} className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-[1.7fr_1fr]">
          <div>
            <Scramble text={copy.eyebrow} />
            <BigTitle id="signals-title" text={copy.title} className="mt-3 max-w-[9ch]" />
          </div>
          <div>
            <p className="lead">{copy.sub}</p>
            <div role="group" aria-label={copy.eyebrow} className="mt-5 flex flex-wrap gap-2">
              {filters.map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className="chip">
                  {copy.filters[f]}
                </button>
              ))}
            </div>
          </div>
        </div>
        {failed ? (
          <div role="alert" className="mt-8 max-w-xl">
            <h3>{copy.error.title}</h3>
            <p className="mt-1">{copy.error.text}</p>
            <button type="button" className="btn btn-solid mt-4" onClick={() => setAsked(asked + 1)}>
              {copy.error.button}
            </button>
          </div>
        ) : (
          <>
            <ul className="mt-10">
              {lead && (
                <li ref={slot} className="relative">
                  <Lead key={lead.id} signal={lead} price={price(lead.symbol)} copy={copy} board={board} locale={locale} />
                  <span ref={shock} aria-hidden className="shock" />
                </li>
              )}
            </ul>
            <ul ref={hand} className="hand" style={{ "--n": rest.length } as CSSProperties}>
              {rest.map((s, i) => (
                <li key={s.id} style={{ "--i": i - (rest.length - 1) / 2 } as CSSProperties}>
                  <BoardCard as="div" signal={s} price={price(s.symbol)} copy={board} locale={locale} />
                </li>
              ))}
            </ul>
          </>
        )}
        {data && !failed && signals.length === 0 && (
          <div className="mt-8 max-w-xl border-l-4 border-gold pl-5">
            <h3>{copy.empty.title}</h3>
            <p className="mt-1">{copy.empty.text.split(". ")[0].replace(/\.?$/, ".")}</p>
          </div>
        )}
        <div className="mt-12 flex justify-center">
          <Link href={href(locale, "/signals")} className="btn btn-solid">
            {copy.allButton}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** The newest open signal, large, with its real candles moving. */
function Lead({ signal: s, price, copy, board, locale }: { signal: FullSignal; price: number | null; copy: HomeCopy["scene5Signals"]; board: BoardCopy; locale: Locale }) {
  const light = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--sx", `${(((e.clientX - b.left) / b.width) * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty("--sy", `${(((e.clientY - b.top) / b.height) * 100).toFixed(1)}%`);
  };
  return (
    <div className="console" onPointerMove={light}>
      <div className="console-in">
        <span aria-hidden className="console-light" />
        <div className="relative flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <p className="eyebrow mb-2">{isOpen(s) ? board.words.lead : board.words.was}</p>
            <SignalHead signal={s} copy={board} big />
          </div>
          <StatusLine signal={s} copy={board} />
        </div>
        <div className="relative mt-6 grid gap-x-9 gap-y-7 lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0">
            <SignalChart signal={s} words={board.words} names={board.names} events={board.events} example={board.example} replay={board.replay} size="h-64 md:h-[25rem]" />
          </div>
          <div>
            <Ladder signal={s} price={price} names={board.names} words={board.words} size="h-64 md:h-72" />
            <div className="mt-3">
              <Distances signal={s} price={price} words={board.words} />
            </div>
          </div>
        </div>
        <div className="relative mt-6 grid items-end gap-x-10 gap-y-5 lg:grid-cols-[1fr_auto]">
          <p className="max-w-[64ch]">
            <strong>{board.why}:</strong> {s.reason} <span className="text-muted">{board.education}.</span>
          </p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link href={href(locale, `/signals/${s.id}`)} className="btn btn-solid">
              {board.words.full}
            </Link>
            {isOpen(s) && (
              <Link href={`${href(locale, "/paper-trading")}?signal=${s.id}`} className="link inline-flex min-h-11 items-center">
                {board.words.paper}
              </Link>
            )}
            {s.pattern && (
              <Link href={href(locale, `/academy/patterns/${s.pattern}`)} className="link inline-flex min-h-11 items-center">
                {copy.lead.lesson}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
