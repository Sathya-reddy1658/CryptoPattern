"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { Locale } from "@/lib/contracts";
import { ApiFailure, joinWaitlist } from "@/lib/ui/api";
import type { proCopy } from "@/lib/ui/copy";
import { accountStore } from "@/lib/ui/store";

type Copy = (typeof proCopy)["en"];

/** Members have it already, so nothing here asks them to join. */
export function NotForPro({ children, instead = null }: { children: ReactNode; instead?: ReactNode }) {
  return accountStore.use().pro ? instead : children;
}

/** The price of PRO, by the month or by the year. Without JavaScript both prices stand in the first screen. */
export function PriceSwitch({ prices, saves, words }: { prices: { monthly: string; yearly: string }; saves: string; words: { monthly: string; yearly: string } }) {
  const [yearly, setYearly] = useState(false);
  const [amount, ...rest] = (yearly ? prices.yearly : prices.monthly).split(" ");
  return (
    <div className="price-switch">
      <p aria-live="polite" className="num">
        <b className="big">{amount}</b> <span>{rest.join(" ")}</span>
      </p>
      <div role="group">
        {([false, true] as const).map((year) => (
          <button key={String(year)} type="button" aria-pressed={yearly === year} onClick={() => setYearly(year)}>
            {year ? words.yearly : words.monthly}
          </button>
        ))}
      </div>
      <small className="num">{yearly ? saves : "\u00a0"}</small>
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
  const note = state === "badEmail" ? copy.badEmail : state === "error" ? copy.error : state === "consent" ? (locale === "en" ? "Tick the box first." : "Pehle box tick karo.") : "";
  if (state === "done")
    return (
      <p role="status" className="big-3 text-gold">
        {copy.done}
      </p>
    );
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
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
