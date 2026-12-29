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
    const [home, box] = [slot.current, section.current];
    const card = home?.firstElementChild as HTMLElement | null;
    if (!home || !card || !box) return;
    const top = box.getBoundingClientRect().top;
    const h = window.innerHeight;
    const appear = smooth(ramp(stage.story, 0.945, 0.985));
    if (top > h * 1.02 && appear === 0) {
      card.style.opacity = "0";
      return;
    }
    const e = smooth(clamp01((h - top) / (h * 0.82)));
    if (e === 1) {
      card.style.transform = "";
      card.style.opacity = "";
      home.style.zIndex = "";
      return;
    }
    const at = home.getBoundingClientRect();
    const wide = window.innerWidth >= 900;
    const dx = (window.innerWidth * (wide ? 0.62 : 0.5) - at.left - at.width / 2) * (1 - e);
    const dy = (h * (wide ? 0.5 : 0.58) - at.top - at.height / 2) * (1 - e);
    const size = mix(wide ? 1.18 : 0.86, 1, e) * mix(0.15, 1, appear);
    home.style.zIndex = "30";
    card.style.opacity = appear.toFixed(3);
    card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) perspective(1200px) rotateY(${((1 - appear) * -140 + (1 - e) * -10).toFixed(1)}deg) rotateZ(${(Math.sin(e * Math.PI) * 5).toFixed(2)}deg) scale(${size.toFixed(3)})`;
  }, []);

  useEffect(() => {
    if (!live || filter !== "all") return;
    const home = slot.current;
    gsap.ticker.add(land);
    return () => {
      gsap.ticker.remove(land);
      home?.firstElementChild?.removeAttribute("style");
    };
  }, [live, filter, land]);

  const signals = data?.signals ?? [];
  const onlyExamples = signals.length > 0 && signals.every((s) => s.example);
  return (
    <section ref={section} id="signals" aria-labelledby="signals-title" className="relative z-20 pb-28 pt-16 md:pt-24">
      <div className="shell">
        <Scramble text={copy.eyebrow} />
        <h2 id="signals-title" className="mt-3 max-w-[14ch]">
          {copy.title}
        </h2>
        <p className="mt-4 max-w-[52ch] text-lg text-muted">{copy.sub}</p>
        {onlyExamples && (
          <div className="mt-8 max-w-3xl border-l-4 border-gold bg-gold/10 px-5 py-4">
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
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
        {data && !failed && signals.length === 0 && (
          <div className="glass mt-8 max-w-xl p-6">
            <h3>{copy.empty.title}</h3>
          </div>
        )}
      </div>
    </section>
  );
}
