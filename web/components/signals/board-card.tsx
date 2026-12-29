"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale, Signal, SignalEventKind } from "@/lib/contracts";
import { href } from "@/lib/ui/i18n";
import { isOpen, signedPercent, tabOf, when, type SignalWords } from "@/lib/ui/signals";
import { Distances, Ladder } from "./ladder";
import { SignalChart } from "./signal-chart";

/** Words every signal part needs. Made on the server from the copy files. */
export interface BoardCopy {
  words: SignalWords;
  names: { entry: string; stop: string };
  status: Record<Signal["status"], string>;
  events: Record<SignalEventKind, string>;
  locked: { badge: string; title: string; text: string; button: string };
  example: string;
  education: string;
  why: string;
  replay: string;
}

export function SignalHead({ signal, copy, big = false }: { signal: Signal; copy: BoardCopy; big?: boolean }) {
  const long = signal.direction === "long";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className={`display ${big ? "text-5xl md:text-7xl" : "text-4xl"}`}>{signal.coin}</span>
      <span className={`tag ${long ? "tag-up" : "tag-down"}`}>{long ? "▲ LONG" : "▼ SHORT"}</span>
      <span className="tag tag-plain">{signal.timeframe}</span>
      {signal.example && <span className="tag tag-example">{copy.example}</span>}
    </div>
  );
}

export function StatusLine({ signal, copy }: { signal: Signal; copy: BoardCopy }) {
  const tone = signal.status === "stopped" ? "text-[var(--down-text)]" : signal.status === "waiting" ? "text-gold" : signal.status === "cancelled" || signal.status === "breakeven" ? "text-muted" : signal.status === "closed" && !signal.locked && (signal.resultAfterFees ?? 0) < 0 ? "text-[var(--down-text)]" : "text-up";
  return (
    <p className={`flex flex-wrap items-center gap-x-2.5 text-lg font-semibold ${tone}`}>
      <span aria-hidden className={`size-2.5 rounded-full ${signal.status === "waiting" ? "shadow-[inset_0_0_0_2px_currentColor]" : "bg-current"} ${tabOf(signal.status) === "active" ? "animate-pulse" : ""}`} />
      {copy.status[signal.status]}
      {!signal.locked && signal.resultAfterFees !== null && (
        <span className="num">
          {signedPercent(signal.resultAfterFees)} <span className="text-base font-normal text-muted">{copy.words.result}</span>
        </span>
      )}
    </p>
  );
}

const looks: Record<string, string> = {
  waiting: "outline-2 outline-dashed -outline-offset-2 outline-gold/60 bg-[var(--night-2)]",
  active: "bg-[linear-gradient(170deg,rgb(25_245_140/0.16),var(--night-2)_55%)] shadow-[inset_0_3px_0_var(--up)]",
  stopped: "bg-[linear-gradient(170deg,rgb(255_74_104/0.15),var(--night-2)_55%)] shadow-[inset_0_3px_0_var(--down)]",
  closed: "bg-[var(--night-2)] shadow-[inset_0_3px_0_rgb(255_255_255/0.35)]",
};

/** One signal on the board. It opens where it stands, into the full chart. */
export function BoardCard({ signal, price, copy, locale, as: Tag = "li" }: { signal: Signal; price: number | null; copy: BoardCopy; locale: Locale; as?: "li" | "div" }) {
  const [open, setOpen] = useState(false);
  if (signal.locked)
    return (
      <Tag className="gold-edge flex h-full flex-col p-5 md:p-6">
        <SignalHead signal={signal} copy={copy} />
        <div className="mt-2">
          <StatusLine signal={signal} copy={copy} />
        </div>
        {/* An empty ladder. The server never sends a locked signal's numbers, so there is nothing here to uncover. */}
        <div role="img" aria-label={copy.words.lockedAlt} className="relative my-6 min-h-40 flex-1">
          <span className="absolute inset-y-0 left-3 w-1 bg-gold/30" />
          {[4, 27, 50, 73, 96].map((top, i) => (
            <span key={top} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-3" style={{ top: `${top}%` }}>
              <span className="size-7 bg-[var(--night-3)] shadow-[inset_0_0_0_2px_rgb(255_197_61/0.55)]" />
              <span className="h-2.5 bg-gold/25" style={{ width: `${[42, 34, 48, 30, 40][i]}%` }} />
            </span>
          ))}
        </div>
        <h3 className="text-2xl">{copy.locked.title}</h3>
        <p className="mt-1">{copy.locked.text}</p>
        <Link href={href(locale, "/pro")} className="link mt-1 inline-flex min-h-11 items-center self-start">
          {copy.locked.button}
        </Link>
      </Tag>
    );
  const look = signal.status === "stopped" ? "stopped" : isOpen(signal) ? tabOf(signal.status) : "closed";
  return (
    <Tag data-open={open || undefined} className={`flex h-full flex-col p-5 md:p-6 ${looks[look]} ${open ? "md:col-span-full" : ""}`}>
      <SignalHead signal={signal} copy={copy} />
      <div className="mt-2">
        <StatusLine signal={signal} copy={copy} />
      </div>
      <div className={open ? "mt-6 grid gap-8 lg:grid-cols-[2fr_1fr]" : "mt-6"}>
        {open && <SignalChart signal={signal} words={copy.words} names={copy.names} events={copy.events} example={copy.example} replay={copy.replay} />}
        <div>
          <Ladder signal={signal} price={price} names={copy.names} words={copy.words} />
          <div className="mt-4">
            <Distances signal={signal} price={price} words={copy.words} />
          </div>
          {open && (
            <>
              <h3 className="mt-5 text-xl">{copy.why}</h3>
              <p className="mt-1">{signal.reason}</p>
              <p className="mt-2 text-base text-muted">{copy.education}</p>
            </>
          )}
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-5 pt-4">
        <button type="button" aria-expanded={open} className="link min-h-11" onClick={() => setOpen(!open)}>
          {open ? copy.words.hide : copy.words.chart}
        </button>
        <Link href={href(locale, `/signals/${signal.id}`)} className="link inline-flex min-h-11 items-center">
          {copy.words.full}
        </Link>
        {isOpen(signal) && (
          <Link href={`${href(locale, "/paper-trading")}?signal=${signal.id}`} className="link inline-flex min-h-11 items-center">
            {copy.words.paper}
          </Link>
        )}
      </div>
      <p className="num text-base text-muted">
        {copy.words.posted} {when(signal.createdAt)}
      </p>
    </Tag>
  );
}
