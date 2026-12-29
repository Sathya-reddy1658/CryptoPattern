"use client";

import gsap from "gsap";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SignalCard } from "@/components/signals/signal-card";
import type { Locale, SignalDirection, SignalsResponse, SignalTab } from "@/lib/contracts";
import { getSignals } from "@/lib/ui/api";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { useMotionAllowed } from "@/lib/ui/motion";
import { clamp01, mix, ramp, smooth } from "@/lib/ui/trade";
import { isWide } from "@/lib/ui/wide";
import { stage } from "@/components/stage/stage-state";
import { Scramble } from "./scramble";
import { useStage } from "./stage-host";

type Filter = "all" | SignalTab | SignalDirection;
const filters: Filter[] = ["all", "active", "waiting", "closed", "long", "short"];
const queryFor = (f: Filter) => (f === "all" ? {} : f === "long" || f === "short" ? { direction: f } : { status: f });

/** Scene 5. The first card is the one the story folds into: it waits in the middle of the screen, then flies to its place. */
export function LiveSignals({ copy, common, locale, first }: { copy: HomeCopy["scene5Signals"]; common: HomeCopy["common"]; locale: Locale; first: SignalsResponse | null }) {
  const { live } = useStage();
  const moving = useMotionAllowed();
  const [filter, setFilter] = useState<Filter>("all");
  const [data, setData] = useState<SignalsResponse | null>(first);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState(0);
  const section = useRef<HTMLElement>(null);
  const slot = useRef<HTMLLIElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const shock = useRef<HTMLSpanElement>(null);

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
    const others = [...(home.parentElement?.children ?? [])].slice(1) as HTMLElement[];
    const appear = smooth(ramp(stage.story, 0.945, 0.985));
    if (box.getBoundingClientRect().top > h * 1.02 && appear === 0) {
      card.style.opacity = "0";
      return;
    }
    // Progress follows the slot, so the card drops first and then slides in under the heading.
    const e = clamp01((h * (wide ? 1.3 : 1.45) - at.top) / (h * (wide ? 0.72 : 0.7)));
    const deal = smooth(ramp((h * 0.72 - at.top) / h, 0, 0.3));
    others.forEach((li, i) => {
      const inner = li.firstElementChild as HTMLElement | null;
      if (!inner) return;
      if (deal === 1 || !wide) {
        inner.style.transform = inner.style.opacity = "";
        return;
      }
      const own = smooth(clamp01(deal * 1.6 - i * 0.15));
      const box = li.getBoundingClientRect();
      inner.style.opacity = Math.min(1, own * 3).toFixed(3);
      inner.style.transform = `translate3d(${((at.left - box.left) * (1 - own)).toFixed(1)}px, ${((at.top - box.top) * (1 - own)).toFixed(1)}px, 0) rotateZ(${((1 - own) * (i % 2 ? -14 : 14)).toFixed(2)}deg)`;
    });
    const hit = ramp((h * 0.58 - at.top) / h, 0, 0.22);
    if (shock.current) {
      shock.current.style.opacity = (hit > 0 && hit < 1 ? 1 - hit : 0).toFixed(3);
      shock.current.style.transform = `scale(${(1 + hit * 0.7).toFixed(3)}, ${(1 + hit * 0.45).toFixed(3)})`;
    }
    if (e === 1) {
      card.style.transform = card.style.opacity = home.style.zIndex = words.style.clipPath = "";
      return;
    }
    const [drop, slide] = [smooth(clamp01(e * 1.25)), smooth(ramp(e, wide ? 0.6 : 0, 1))];
    const dx = (window.innerWidth * (wide ? 0.68 : 0.5) - at.left - at.width / 2) * (1 - slide);
    const dy = (h * (wide ? 0.5 : 0.58) - at.top - at.height / 2) * (1 - drop);
    const size = mix(wide ? 1.12 : 0.86, 1, drop) * mix(0.15, 1, appear);
    home.style.zIndex = "30";
    card.style.opacity = appear.toFixed(3);
    card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) perspective(1200px) rotateY(${((1 - appear) * -140 + (1 - drop) * -10).toFixed(1)}deg) rotateZ(${(Math.sin(slide * Math.PI) * 6).toFixed(2)}deg) scale(${size.toFixed(3)})`;
    // On a phone the falling card uncovers the heading, so the two never overlap.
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
      for (const li of home?.parentElement?.children ?? []) li.firstElementChild?.removeAttribute("style");
    };
  }, [live, filter, land]);

  const signals = data?.signals ?? [];
  const onlyExamples = signals.length > 0 && signals.every((s) => s.example);
  return (
    <section ref={section} id="signals" aria-labelledby="signals-title" className="relative z-20 overflow-x-clip pb-28 pt-16 md:pt-24">
      <div className="shell">
        <div ref={header}>
          <Scramble text={copy.eyebrow} />
          <h2 id="signals-title" className="mt-3 max-w-[14ch]">
            {copy.title}
          </h2>
          <p className="mt-4 max-w-[52ch] text-lg text-muted">{copy.sub}</p>
          {onlyExamples && (
            <div className="mt-8 max-w-xl border-l-4 border-gold bg-gold/10 px-5 py-4">
              <h3>{copy.empty.title}</h3>
              <p className="mt-1">{copy.empty.text}</p>
            </div>
          )}
          <div role="group" aria-label={copy.eyebrow} className="mt-8 flex flex-wrap gap-2">
            {filters.map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`relative min-h-11 px-4 font-bold ${filter === f ? "text-black" : "text-fg hover:text-gold"}`}>
                {filter === f && <motion.span layoutId="signal-filter" className="absolute inset-0 -z-10 bg-gradient-to-r from-ember to-gold" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                {copy.filters[f]}
              </button>
            ))}
          </div>
        </div>
        {failed ? (
          <div role="alert" className="glass mt-8 max-w-xl p-6">
            <h3>{copy.error.title}</h3>
            <p className="mt-1">{copy.error.text}</p>
            <button type="button" className="btn btn-solid mt-4" onClick={() => setAsked(asked + 1)}>
              {copy.error.button}
            </button>
          </div>
        ) : (
          <ul className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3" style={{ perspective: "1600px" }}>
            <AnimatePresence mode="popLayout" initial={false}>
              {signals.map((s, i) => (
                <motion.li
                  key={s.id}
                  ref={i === 0 ? slot : undefined}
                  layout={moving ? "position" : false}
                  className="relative"
                  initial={moving ? { opacity: 0, rotateY: 80 } : false}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={moving ? { opacity: 0, scale: 0.8 } : undefined}
                  transition={{ duration: 0.45 }}
                >
                  <div className="h-full">
                    <SignalCard signal={s} copy={copy} example={common.exampleLabel} education={common.educationLine} locale={locale} />
                  </div>
                  {i === 0 && <span ref={shock} aria-hidden className="shock" />}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
        {data && !failed && signals.length === 0 && (
          <div className="glass mt-8 max-w-xl p-6">
            <h3>{copy.empty.title}</h3>
            <p className="mt-1">{copy.empty.text.split(". ")[0].replace(/\.?$/, ".")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
