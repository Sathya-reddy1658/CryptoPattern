"use client";

import Link from "next/link";
import { useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import type { Locale } from "@/lib/contracts";
import { ApiFailure, joinWaitlist } from "@/lib/ui/api";
import type { proCopy } from "@/lib/ui/copy";
import { accountStore } from "@/lib/ui/store";
import { CardFace } from "./member-card";

type Copy = (typeof proCopy)["en"];

/** Members have it already, so nothing here asks them to join. */
export function NotForPro({ children, instead = null }: { children: ReactNode; instead?: ReactNode }) {
  return accountStore.use().pro ? instead : children;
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
/** The gold catches the light where the pointer is. */
const shine = (e: PointerEvent<HTMLElement>) => {
  const b = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--sx", `${(((e.clientX - b.left) / b.width) * 100).toFixed(1)}%`);
  e.currentTarget.style.setProperty("--sy", `${(((e.clientY - b.top) / b.height) * 100).toFixed(1)}%`);
};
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
      <div className="gold-edge plan-slab p-6 md:p-10" onPointerMove={shine}>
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

/** One email, one unticked box. No payment. What you type is pressed into the card, and stays on this page until you send it. */
export function Waitlist({ copy, locale, name, brand }: { copy: Copy["waitlist"]; locale: Locale; name: string; brand: string }) {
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
  const typed = email.split("@")[0].trim().slice(0, 26);
  const done = state === "done";
  const note = state === "badEmail" ? copy.badEmail : state === "error" ? copy.error : state === "consent" ? (locale === "en" ? "Tick the box first." : "Pehle box tick karo.") : "";
  return (
    <div className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[1.15fr_1fr]">
      <div className="press" data-done={done}>
        <CardFace name={typed || name} brand={brand} />
      </div>
      {done ? (
        <p role="status" className="display text-4xl text-gold md:text-5xl">
          {copy.done}
        </p>
      ) : (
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
      )}
    </div>
  );
}
