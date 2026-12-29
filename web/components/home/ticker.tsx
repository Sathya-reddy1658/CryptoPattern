"use client";

import gsap from "gsap";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Locale, TickersResponse } from "@/lib/contracts";
import { getTickers } from "@/lib/ui/api";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { motionAllowed } from "@/lib/ui/motion";

const EVERY = 15_000;
/** Enough repeats to fill a very wide screen while the band loops. */
const COPIES = 4;
const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: n < 10 ? 4 : 2, maximumFractionDigits: n < 10 ? 4 : 2 })}`;
const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" });

/** Scene 3: real prices on two crossing bands. Scroll speeds them up, a drag throws them, and a tap opens the coin in paper trading. */
export function TickerBar({ copy, locale }: { copy: HomeCopy["scene3Ticker"]; locale: Locale }) {
  const [data, setData] = useState<TickersResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const before = useRef(new Map<string, number>());
  const [moves, setMoves] = useState<Record<string, "up" | "down">>({});
  const band = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let gone = false;
    const load = async () => {
      if (document.hidden) return;
      try {
        const next = await getTickers();
        if (gone) return;
        const changed: Record<string, "up" | "down"> = {};
        for (const t of next.tickers) {
          const old = before.current.get(t.symbol);
          if (old !== undefined && old !== t.price) changed[t.symbol] = t.price > old ? "up" : "down";
          before.current.set(t.symbol, t.price);
        }
        setMoves(changed);
        setData(next);
        setFailed(false);
      } catch {
        if (!gone) setFailed(true);
      }
    };
    void load();
    const timer = setInterval(load, EVERY);
    return () => {
      gone = true;
      clearInterval(timer);
    };
  }, []);

  // Both bands run on one number. Scrolling pushes it, a drag throws it, a resting cursor holds it still.
  useEffect(() => {
    const el = band.current;
    if (!el || !motionAllowed()) return;
    let [at, pace, lean, last] = [0, 0, 0, window.scrollY];
    let [held, over, grab, begun] = [false, false, 0, 0];
    const widths = { front: 0, back: 0 };
    const measure = () => {
      widths.front = (front.current?.scrollWidth ?? 0) / COPIES;
      widths.back = (back.current?.scrollWidth ?? 0) / COPIES;
    };
    const watch = new ResizeObserver(measure);
    if (front.current) watch.observe(front.current);
    if (back.current) watch.observe(back.current);
    const wrap = (x: number, w: number) => (w ? -(((x % w) + w) % w) : 0);
    let seen = true;
    const near = new IntersectionObserver(([e]) => void (seen = e.isIntersecting), { rootMargin: "20% 0px" });
    near.observe(el);
    const tick = (_: number, ms: number) => {
      if (!seen) return void (last = window.scrollY);
      const step = Math.min(ms, 50) / 16.7;
      const speed = window.scrollY - last;
      last = window.scrollY;
      lean += (Math.max(-9, Math.min(9, speed * 0.22 + (held ? 0 : pace * 0.12))) - lean) * 0.12 * step;
      if (!held) {
        pace *= Math.pow(0.95, step);
        at += (pace + (over ? 0 : 1.1 + Math.abs(lean) * 1.6)) * step;
      }
      if (front.current) front.current.style.transform = `translate3d(${wrap(at, widths.front).toFixed(1)}px, 0, 0) skewX(${(-lean * 2.4).toFixed(2)}deg)`;
      if (back.current) back.current.style.transform = `translate3d(${wrap(-at * 0.6, widths.back).toFixed(1)}px, 0, 0) skewX(${(lean * 2.4).toFixed(2)}deg)`;
    };
    const down = (e: PointerEvent) => {
      [held, grab, begun, pace] = [true, e.clientX, e.clientX, 0];
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      // Only a real drag takes over the pointer, so a tap still reaches the link.
      if (Math.abs(e.clientX - begun) > 6 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      pace = grab - e.clientX;
      at += pace;
      grab = e.clientX;
    };
    const up = () => void (held = false);
    const enter = (e: PointerEvent) => void (over = e.pointerType === "mouse");
    const leave = () => void ([over, held] = [false, false]);
    const click = (e: MouseEvent) => {
      if (Math.abs(e.clientX - begun) > 6 && e.detail > 0) e.preventDefault();
    };
    const focus = () => void (over = true);
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerenter: enter, pointerleave: leave, focusin: focus, focusout: leave, click } as const;
    for (const [name, fn] of Object.entries(events)) el.addEventListener(name, fn as EventListener);
    gsap.ticker.add(tick);
    return () => {
      watch.disconnect();
      near.disconnect();
      gsap.ticker.remove(tick);
      for (const [name, fn] of Object.entries(events)) el.removeEventListener(name, fn as EventListener);
    };
  }, []);

  const items = data?.tickers ?? [];
  const status = failed ? (data ? copy.paused : copy.error) : data?.stale ? copy.paused : data?.updatedAt ? copy.updated.replace("{time}", clock.format(new Date(data.updatedAt))) : "";
  const rows = Array.from({ length: COPIES }, (_, i) => i);
  return (
    <section aria-label={copy.label} className="relative z-20 overflow-x-clip py-14 md:py-16">
      <div ref={band} className="ticker-wrap relative -mx-6 cursor-grab touch-pan-y select-none active:cursor-grabbing">
        <div aria-hidden className="absolute inset-x-0 top-1/2 -translate-y-1/2 rotate-[9deg] md:rotate-[3.6deg] overflow-hidden bg-gradient-to-r from-ember via-gold to-ember text-black">
          <div ref={back} className="flex w-max">
            {rows.map((r) => (
              <ul key={r} className="flex shrink-0">
                {items.map((t) => (
                  <li key={t.symbol} className="flex items-baseline gap-3 px-5 py-1 text-4xl font-black leading-none md:py-2 md:text-6xl">
                    {t.coin}
                    <span className="num text-xl font-bold md:text-2xl">
                      {t.change24h >= 0 ? "+" : "−"}
                      {Math.abs(t.change24h * 100).toFixed(2)}%
                    </span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
          {!items.length && <p className="py-2 text-4xl md:py-3 md:text-6xl">&nbsp;</p>}
        </div>
        <div className="relative min-h-20 -rotate-[4deg] md:-rotate-[2.4deg] overflow-hidden border-y-2 border-gold bg-[#07080d] shadow-[0_0_70px_rgb(255_107_26/0.45)] md:min-h-28">
          <div ref={front} className="flex w-max">
            {rows.map((r) => (
              <ul key={r} aria-hidden={r > 0 || undefined} className="flex shrink-0">
                {items.map((t) => {
                  const move = moves[t.symbol];
                  return (
                    <li key={t.symbol} className="border-r border-gold/25">
                      <Link href={`${href(locale, "/paper-trading")}?symbol=${t.symbol}`} prefetch={false} draggable={false} tabIndex={r ? -1 : undefined} className="flex items-center gap-4 px-6 py-4 hover:bg-gold/10 md:px-9 md:py-6">
                      <span className="text-3xl font-black md:text-5xl">{t.coin}</span>
                      <span className="grid">
                        <span key={t.price} className={`num px-1 text-xl font-semibold leading-tight md:text-2xl ${move ? `flash-${move}` : ""}`}>
                          {money(t.price)}
                        </span>
                        <span className={`num px-1 text-base font-semibold ${t.change24h >= 0 ? "text-up" : "text-down"}`}>
                          {t.change24h >= 0 ? "▲" : "▼"} {Math.abs(t.change24h * 100).toFixed(2)}%
                        </span>
                      </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
          {!items.length && <p className="px-9 py-6">{status || copy.label}</p>}
        </div>
      </div>
      <p className="shell num story-text relative mt-10 text-right text-sm text-fg/80 md:mt-14">
        {items.length > 0 && (
          <>
            {copy.label}. {copy.change}. {status}
          </>
        )}
      </p>
    </section>
  );
}
