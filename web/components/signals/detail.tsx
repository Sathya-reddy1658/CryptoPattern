"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Locale, SignalResponse } from "@/lib/contracts";
import type { signalsCopy } from "@/lib/ui/copy";
import { getSignal } from "@/lib/ui/api";
import { fill } from "@/lib/ui/fill";
import { href } from "@/lib/ui/i18n";
import { usePrices } from "@/lib/ui/prices";
import { isOpen, priceText, when } from "@/lib/ui/signals";
import { accountStore, REFRESH } from "@/lib/ui/store";
import { SignalHead, StatusLine, type BoardCopy } from "./board-card";
import { Distances, Ladder } from "./ladder";
import { SignalChart } from "./signal-chart";

type Detail = (typeof signalsCopy)["en"]["detail"];

export function SignalDetail({ copy, detail: d, patterns, locale }: { copy: BoardCopy; detail: Detail; patterns: Record<string, string>; locale: Locale }) {
  const { id } = useParams<{ id: string }>();
  const { words } = copy;
  const prices = usePrices();
  const { pro, signedIn } = accountStore.use();
  const [got, setGot] = useState<SignalResponse | "missing" | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    try {
      setGot((await getSignal(id)) ?? "missing");
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [id]);
  useEffect(() => {
    const go = () => void load();
    const start = setTimeout(go, 0);
    window.addEventListener(REFRESH, go);
    return () => {
      clearTimeout(start);
      window.removeEventListener(REFRESH, go);
    };
  }, [load, pro, signedIn]);

  const back = (
    <Link href={href(locale, "/signals")} className="link inline-flex min-h-11 items-center">
      {words.back}
    </Link>
  );
  if (!got || got === "missing")
    return (
      <div className="min-h-[60svh]">
        {back}
        <h1 className="lesson-title mt-3">{got ? d.notFound : failed ? words.failed : words.loading}</h1>
        {failed && (
          <button type="button" className="btn btn-solid mt-6" onClick={() => void load()}>
            {words.retry}
          </button>
        )}
      </div>
    );
  const s = got.signal;
  const pattern = s.pattern && patterns[s.pattern] && (
    <p className="mt-6">
      {d.learn}:{" "}
      <Link href={href(locale, `/academy/patterns/${s.pattern}`)} className="link">
        {patterns[s.pattern]}
      </Link>
    </p>
  );
  const head = (
    <>
      {back}
      <h1 className="sr-only">
        {s.coin} {s.direction}
      </h1>
      <div className="mt-3">
        <SignalHead signal={s} copy={copy} big />
      </div>
      <div className="mt-4">
        <StatusLine signal={s} copy={copy} />
      </div>
      <p className="num mt-1 text-muted">
        {words.posted} {when(s.createdAt)}
      </p>
    </>
  );
  if (s.locked)
    return (
      <div className="min-h-[60svh]">
        {head}
        <div className="gold-edge mt-10 max-w-2xl p-6 md:p-9">
          <h2 className="part-title">{copy.locked.title}</h2>
          <p className="mt-3">{copy.locked.text}</p>
          <Link href={href(locale, "/pro")} className="btn btn-solid mt-6">
            {copy.locked.button}
          </Link>
        </div>
        {pattern}
      </div>
    );
  const price = prices.fresh ? (prices.of[s.symbol] ?? null) : null;
  return (
    <div>
      {head}
      <div className="mt-8">
        <SignalChart key={s.id + s.status} signal={s} words={words} names={copy.names} events={d.events} example={copy.example} replay={copy.replay} size="h-80 md:h-[34rem]" />
      </div>
      <Link href={`${href(locale, "/paper-trading")}?signal=${s.id}`} className="btn btn-line mt-6">
        {isOpen(s) ? words.paper : words.study}
      </Link>
      <div className="mt-14 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <section>
          <h2 className="part-title">{d.levels}</h2>
          <div className="mt-8">
            <Ladder signal={s} price={price} names={copy.names} words={words} size="h-80" />
          </div>
          <div className="mt-4">
            <Distances signal={s} price={price} words={words} />
          </div>
          <ul className="mt-6 grid gap-1.5">
            {[d.tp1, d.tp2, d.tp3].map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {s.currentStop && s.currentStop !== s.stop && (
            <p className="num mt-4 font-semibold">
              {d.stopNow}: {priceText(s.currentStop)}
            </p>
          )}
          {s.status === "waiting" && <p className="mt-4 text-muted">{fill(d.expires, { time: when(s.expiresAt) })}</p>}
        </section>
        <section>
          <h2 className="part-title">{d.reason}</h2>
          <p className="lead mt-4">{s.reason}</p>
          <p className="mt-3 text-base text-muted">{copy.education}</p>
          {pattern}
          {isOpen(s) && (
            <div className="mt-10 bg-[linear-gradient(120deg,rgb(255_197_61/0.18),transparent_80%)] p-6">
              <h3 className="text-2xl">{d.size.title}</h3>
              <p className="mt-2">{d.size.text}</p>
              <Link href={`${href(locale, d.size.href)}?entry=${s.entry}&stop=${s.stop}`} className="btn btn-solid mt-5">
                {d.size.button}
              </Link>
              <h3 className="mt-8 text-xl">{d.missed.title}</h3>
              <p className="mt-1">{d.missed.text}</p>
            </div>
          )}
        </section>
      </div>
      <section className="mt-16">
        <h2 className="part-title">{d.timeline}</h2>
        <ol className="num mt-6 border-l-2 border-gold/50">
          {s.events.map((e) => (
            <li key={e.sequence} className="relative grid gap-x-8 pb-7 pl-7 md:grid-cols-[12rem_1fr]">
              <span aria-hidden className="absolute -left-[0.4375rem] top-2 size-3 bg-gold" />
              <span className="text-muted">{when(e.at)}</span>
              <span>
                <strong className="text-lg">{d.events[e.kind]}</strong> {e.price && priceText(e.price)}
                {e.text && <span className="block">{e.text}</span>}
                {e.unclear && <span className="block text-gold">{d.unclear}</span>}
              </span>
            </li>
          ))}
        </ol>
        <details className="mt-2 max-w-[70ch] text-muted">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{words.record}</summary>
          <p>{d.log}</p>
          <p className="mt-2 break-all text-base">{s.events.at(-1)?.hash}</p>
        </details>
      </section>
    </div>
  );
}
