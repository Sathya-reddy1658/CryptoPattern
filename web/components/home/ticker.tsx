"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import type { TickersResponse } from "@/lib/contracts";
import { getTickers } from "@/lib/ui/api";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { motionAllowed } from "@/lib/ui/motion";

const EVERY = 15_000;
const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: n < 10 ? 4 : 2, maximumFractionDigits: n < 10 ? 4 : 2 })}`;
const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" });

/** Scene 3: real prices on a tilted band that leans and speeds up with the scroll. */
export function TickerBar({ copy }: { copy: HomeCopy["scene3Ticker"] }) {
  const [data, setData] = useState<TickersResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const before = useRef(new Map<string, number>());
  const [moves, setMoves] = useState<Record<string, "up" | "down">>({});
  const band = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!motionAllowed()) return;
    let last = window.scrollY;
    let lean = 0;
    const tick = () => {
      const speed = window.scrollY - last;
      last = window.scrollY;
      lean += (Math.max(-9, Math.min(9, speed * 0.22)) - lean) * 0.12;
      const el = band.current;
      if (!el) return;
      el.style.transform = `skewX(${(-lean * 2.4).toFixed(2)}deg)`;
      el.getAnimations({ subtree: true }).forEach((a) => a instanceof CSSAnimation && a.animationName === "ticker" && a.updatePlaybackRate(1 + Math.abs(lean) * 0.9));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  const items = data?.tickers ?? [];
  const status = failed ? (data ? copy.paused : copy.error) : data?.stale ? copy.paused : data?.updatedAt ? copy.updated.replace("{time}", clock.format(new Date(data.updatedAt))) : "";
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0">
      {items.map((t) => {
        const move = moves[t.symbol];
        return (
          <li key={t.symbol} className="flex items-baseline gap-3 px-6 py-4 text-lg">
            <span className="font-black">{t.coin}</span>
            <span key={t.price} className={`mono px-1 font-semibold ${move ? `flash-${move}` : ""}`}>
              {money(t.price)}
            </span>
            <span className={`mono text-base font-semibold ${t.change24h >= 0 ? "text-up" : "text-down"}`}>
              {t.change24h >= 0 ? "▲" : "▼"} {Math.abs(t.change24h * 100).toFixed(2)}%
            </span>
          </li>
        );
      })}
    </ul>
  );
  return (
    <section aria-label={copy.label} className="relative z-20 overflow-x-clip">
      <div className="-mx-4 -rotate-[1.6deg]">
        <div ref={band} className="ticker-wrap min-h-16 border-y border-gold/50 bg-[#090a10] shadow-[0_0_60px_rgb(255_107_26/0.35)]">
          <div className="ticker flex w-max">
            {row(false)}
            {row(true)}
          </div>
          {!items.length && <p className="px-9 py-4">{status || copy.label}</p>}
        </div>
      </div>
      <p className="shell mono mt-4 text-right text-sm text-muted">
        {items.length > 0 && (
          <>
            {copy.label}. {copy.change}. {status}
          </>
        )}
      </p>
    </section>
  );
}
