"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Ladder } from "@/components/signals/ladder";
import { SignalHead, StatusLine, type BoardCopy } from "@/components/signals/board-card";
import type { FullSignal, Locale } from "@/lib/contracts";
import { ApiFailure, joinWaitlist } from "@/lib/ui/api";
import type { proCopy } from "@/lib/ui/copy";
import { signedPercent } from "@/lib/ui/signals";
import { accountStore } from "@/lib/ui/store";

type Copy = (typeof proCopy)["en"];

/** Members have it already, so nothing here asks them to join. */
export function NotForPro({ children, instead = null }: { children: ReactNode; instead?: ReactNode }) {
  return accountStore.use().pro ? instead : children;
}

/** One signal, two views. The line can be dragged, tapped or moved with the arrow keys. */
export function TwoViews({ signal, copy, board }: { signal: FullSignal; copy: Copy["slider"]; board: BoardCopy }) {
  const [at, setAt] = useState(50);
  const head = (
    <>
      <SignalHead signal={signal} copy={board} big />
      <div className="mt-3">
        <StatusLine signal={signal} copy={board} />
      </div>
    </>
  );
  return (
    <div className="relative select-none">
      <div className="grid overflow-hidden shadow-[inset_0_0_0_1px_rgb(255_224_138/0.5)]">
        <div className="col-start-1 row-start-1 bg-[linear-gradient(150deg,#241a08,#0b0906_75%)] p-6 md:p-10" inert={at > 90}>
          {head}
          <div className="mt-6 grid gap-x-12 gap-y-5 md:grid-cols-2">
            <Ladder signal={signal} price={60_700} names={board.names} words={board.words} />
            <div>
              <h3 className="text-2xl">{board.why}</h3>
              <p className="mt-2">{signal.reason}</p>
            </div>
          </div>
        </div>
        <div className="col-start-1 row-start-1 bg-[var(--night-2)] p-6 md:p-10" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} inert={at < 10}>
          {head}
          <div aria-hidden className="relative mt-6 h-72 md:w-1/2">
            <span className="absolute bottom-[4%] left-3 top-[4%] w-1 bg-white/15" />
            {[8, 29, 50, 71, 92].map((top, i) => (
              <span key={top} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-3" style={{ top: `${top}%` }}>
                <span className="size-7 bg-[var(--night-3)] shadow-[inset_0_0_0_2px_rgb(255_255_255/0.3)]" />
                <span className="h-2.5 bg-white/15" style={{ width: `${[42, 34, 48, 30, 40][i]}%` }} />
              </span>
            ))}
          </div>
        </div>
        <span aria-hidden className="pointer-events-none relative col-start-1 row-start-1 w-1 bg-gold" style={{ marginLeft: `calc(${at}% - 2px)` }}>
          <span className="absolute left-1/2 top-1/2 grid size-12 -translate-1/2 place-items-center rounded-full bg-gold text-xl font-bold text-black">⇆</span>
        </span>
      </div>
      <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label={copy.sub} className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0" />
      <p className="mt-3 flex justify-between text-lg font-semibold">
        <span className={at > 12 ? "" : "text-muted"}>{copy.free}</span>
        <span className={at < 88 ? "text-gold" : "text-muted"}>{copy.pro}</span>
      </p>
    </div>
  );
}

/** Digits that roll to their new value. Screen readers get the plain number. */
function Rolling({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="num inline-flex">
        {[...text].map((c, i) =>
          /\d/.test(c) ? (
            <span key={text.length - i} className="roll">
              <span style={{ transform: `translateY(-${Number(c)}em)` }}>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`${i}c`} className="roll">
              {c}
            </span>
          ),
        )}
      </span>
    </>
  );
}

export interface PlanWords {
  name: string;
  line: string;
  features: string[];
  button: { label: string; href: string };
}
/** Free on the left, PRO in gold on the right, one switch for the price. */
export function Plans({ free, pro, freePrice, prices, saves, words }: { free: PlanWords; pro: PlanWords; freePrice: string; prices: { monthly: string; yearly: string }; saves: string; words: { monthly: string; yearly: string } }) {
  const [yearly, setYearly] = useState(false);
  const price = yearly ? prices.yearly : prices.monthly;
  const [amount, ...rest] = price.split(" ");
  const list = (items: string[], mark: string) => (
    <ul className="mt-7 grid gap-3">
      {items.map((f) => (
        <li key={f} className="flex gap-3">
          <span aria-hidden className={`mt-2 h-3.5 w-1.5 shrink-0 ${mark}`} />
          {f}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.35fr]">
      <div className="bg-[var(--night-2)] p-6 md:p-9 lg:mt-16">
        <h3 className="text-3xl">{free.name}</h3>
        <p className="display num mt-4 text-5xl">{freePrice}</p>
        <p className="mt-3 text-muted">{free.line}</p>
        {list(free.features, "bg-white/50")}
        <Link href={free.button.href} className="btn btn-line mt-8">
          {free.button.label}
        </Link>
      </div>
      <div className="gold-edge p-6 md:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-4xl text-[#ffe08a]">{pro.name}</h3>
          <div role="group" className="flex gap-2">
            <button type="button" className="chip" aria-pressed={!yearly} onClick={() => setYearly(false)}>
              {words.monthly}
            </button>
            <button type="button" className="chip" aria-pressed={yearly} onClick={() => setYearly(true)}>
              {words.yearly}
            </button>
          </div>
        </div>
        <p className="mt-6">
          <span className="display text-6xl md:text-7xl">
            <Rolling text={amount} />
          </span>{" "}
          <span className="text-xl">{rest.join(" ")}</span>
        </p>
        <p className={`num mt-2 min-h-7 font-semibold text-gold ${yearly ? "" : "invisible"}`}>{saves}</p>
        <p className="mt-2">{pro.line}</p>
        {list(pro.features, "bg-gold")}
        <NotForPro>
          <a href={pro.button.href} className="btn btn-solid mt-8">
            {pro.button.label}
          </a>
        </NotForPro>
      </div>
    </div>
  );
}

const demo = {
  setup: [
    ["Bull flag", 9, 0.021],
    ["Retest", 7, 0.008],
    ["Double bottom", 5, -0.006],
    ["", 6, -0.019],
  ],
  time: [
    ["08:00 - 12:00", 8, 0.012],
    ["12:00 - 16:00", 6, 0.017],
    ["16:00 - 20:00", 7, 0.002],
    ["00:00 - 04:00", 6, -0.031],
  ],
  mistake: [
    ["no-plan", 6, -0.019],
    ["moved-stop", 4, -0.038],
    ["entered-late", 6, -0.012],
    ["revenge-trade", 4, -0.034],
  ],
} as const;
const names: Record<Locale, Record<string, string>> = {
  en: { "": "No setup written", "no-plan": "No plan", "moved-stop": "Moved the stop", "entered-late": "Entered late", "revenge-trade": "Revenge trade" },
  hinglish: { "": "Setup likha nahi", "no-plan": "Plan nahi tha", "moved-stop": "Stop khiskaya", "entered-late": "Late entry", "revenge-trade": "Badla trade" },
};
/** The journal's statistics, working, on made-up trades. */
export function JournalDemo({ views, example, locale }: { views: Record<keyof typeof demo, string>; example: string; locale: Locale }) {
  const [view, setView] = useState<keyof typeof demo>("mistake");
  return (
    <div className="bg-[var(--night-2)] p-5 md:p-8">
      <div className="flex flex-wrap items-center gap-2">
        {(["setup", "time", "mistake"] as const).map((v) => (
          <button key={v} type="button" className="chip" aria-pressed={view === v} onClick={() => setView(v)}>
            {views[v]}
          </button>
        ))}
        <span className="tag tag-example ml-auto">{example}</span>
      </div>
      <ul className="num mt-7 grid gap-5">
        {demo[view].map(([name, n, result]) => (
          <li key={name}>
            <span className="flex justify-between gap-4">
              <span>
                <strong>{names[locale][name] ?? name}</strong> <span className="text-muted">{n} trades</span>
              </span>
              <strong className={result < 0 ? "text-[var(--down-text)]" : "text-up"}>{signedPercent(result, 1)}</strong>
            </span>
            <span aria-hidden className="mt-1.5 grid h-5 grid-cols-2">
              <span className="flex justify-end border-r border-white/50">{result < 0 && <span className="bg-down transition-[width] duration-500" style={{ width: `${(-result / 0.04) * 100}%` }} />}</span>
              <span>{result > 0 && <span className="block h-full bg-up transition-[width] duration-500" style={{ width: `${(result / 0.04) * 100}%` }} />}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The switch works: turn emails off and the sample goes quiet. */
export function AlertDemo({ sample, example, label, quiet }: { sample: { subject: string; body: string }; example: string; label: string; quiet: string }) {
  const [on, setOn] = useState(true);
  return (
    <div>
      <button type="button" role="switch" aria-checked={on} onClick={() => setOn(!on)} className="flex min-h-12 items-center gap-4 text-lg font-semibold">
        <span aria-hidden className={`flex h-9 w-16 p-1 transition-colors ${on ? "bg-gold" : "bg-white/20"}`}>
          <span className={`h-full w-7 bg-black transition-transform ${on ? "translate-x-7" : ""}`} />
        </span>
        {label}
      </button>
      <div className="relative mt-5 min-h-44">
        <div aria-hidden={!on} className={`num bg-[#f5f1e8] p-6 text-[#17130c] transition-all duration-500 ${on ? "" : "translate-y-6 opacity-0"}`}>
          <p className="flex justify-between gap-4 text-base">
            <span>Crypto Pattern</span>
            <span className="tag tag-example">{example}</span>
          </p>
          <p className="mt-3 text-2xl font-bold">{sample.subject}</p>
          <p className="mt-2">{sample.body}</p>
        </div>
        {!on && <p className="absolute inset-0 grid place-items-center text-muted">{quiet}</p>}
      </div>
    </div>
  );
}

/** One email, one unticked box. No payment. */
export function Waitlist({ copy, locale }: { copy: Copy["waitlist"]; locale: Locale }) {
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done" | "badEmail" | "consent" | "error">("idle");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setState("badEmail");
    if (!agree) return setState("consent");
    setState("busy");
    try {
      await joinWaitlist(email.trim(), "pro", locale);
      setState("done");
    } catch (problem) {
      setState(problem instanceof ApiFailure && problem.code === "INVALID_REQUEST" ? "badEmail" : "error");
    }
  };
  if (state === "done")
    return (
      <p role="status" className="display text-4xl text-gold">
        {copy.done}
      </p>
    );
  const note = state === "badEmail" ? copy.badEmail : state === "error" ? copy.error : state === "consent" ? (locale === "en" ? "Tick the box first." : "Pehle box tick karo.") : "";
  return (
    <form onSubmit={submit} noValidate className="grid max-w-md gap-5">
      <label className="font-semibold">
        {copy.email}
        <input type="email" autoComplete="email" className="field mt-1.5" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={state === "badEmail"} />
      </label>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-gold" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        {copy.consent}
      </label>
      <button type="submit" disabled={state === "busy"} className="btn btn-solid justify-self-start">
        {copy.button}
      </button>
      <p role="alert" className="min-h-7 font-semibold text-gold">
        {note}
      </p>
    </form>
  );
}
