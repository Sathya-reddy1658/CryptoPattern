"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import type { Locale } from "@/lib/contracts";
import type { LevelCardData } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import type { HomeCopy } from "@/lib/ui/home-copy";
import type { HomeWords } from "@/lib/ui/home-words";
import { href } from "@/lib/ui/i18n";
import { BigTitle } from "./big-title";
import { goTo, useMoving, useScrub } from "./scrub";

/** Eight levels as a staircase of solid candles. Scrolling climbs it, one step and one level at a time. */
export function Ascent({ copy, words: w, levels, locale }: { copy: HomeCopy["scene7Academy"]; words: HomeWords["climb"]; levels: LevelCardData[]; locale: Locale }) {
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const stairs = useRef<HTMLDivElement>(null);
  const moving = useMoving();
  const last = levels.length - 1;
  useScrub(root, moving, ({ pin }) => {
    const step = pin * last;
    // Most of the way it stands still on a step; the hop between two is quick.
    const base = Math.floor(step);
    const hop = Math.min(1, Math.max(0, (step - base - 0.3) / 0.4));
    const eased = base + hop * hop * (3 - 2 * hop);
    stairs.current?.style.setProperty("--at", eased.toFixed(3));
    stairs.current?.style.setProperty("--hop", (Math.sin(hop * Math.PI) * 0.9).toFixed(3));
    setAt(Math.round(eased));
  });
  const pick = (i: number) => {
    if (moving) return goTo(root.current, i / last);
    stairs.current?.style.setProperty("--at", String(i));
    setAt(i);
  };
  const level = levels[at];
  return (
    <section data-room="academy" aria-labelledby="climb-title" className="relative z-10 bg-[linear-gradient(transparent,#140a06_12rem)]">
      <div className="shell grid items-end gap-x-12 gap-y-5 pt-24 lg:grid-cols-[1.6fr_1fr]">
        <BigTitle id="climb-title" text={copy.title} />
        <div className="lg:pb-3">
          <p className="lead max-w-[40ch]">{copy.sub}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link href={href(locale, copy.button.href)} className="btn btn-solid">
              {copy.button.label}
            </Link>
            <Link href={href(locale, copy.allButton.href)} className="link inline-flex min-h-11 items-center">
              {copy.allButton.label}
            </Link>
          </div>
        </div>
      </div>
      <div ref={root} data-moving={moving} className="ascent">
        <div className={`ascent-screen ${level.pro ? "ascent-gold" : ""}`}>
          <div aria-hidden className="ascent-sky" />
          <div className="ascent-view" aria-hidden>
            <div ref={stairs} className="stairs" style={{ "--at": 0, "--hop": 0 } as CSSProperties}>
              {levels.map((l, i) => (
                <div key={l.level} className={`stair ${l.pro ? "stair-pro" : ""} ${i <= at ? "stair-lit" : ""}`} style={{ "--i": i } as CSSProperties}>
                  <i className="stair-top" />
                  <i className="stair-front">
                    <b>{l.level}</b>
                  </i>
                  <i className="stair-side" />
                </div>
              ))}
              <div className="climber">
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
          <div className="shell ascent-words">
            <div key={level.level} className="ascent-in" aria-live="polite">
              <p className={`text-lg font-semibold ${level.pro ? "text-gold" : "text-room-2"}`}>
                {fill(w.level, { n: level.level })} · {level.pro ? "PRO" : w.free}
              </p>
              <h3 className="big-3 mt-1">{level.title}</h3>
              <p className="mt-3 max-w-[40ch] text-lg">
                <span className="text-muted">{w.can}:</span> {level.can}
              </p>
              <ol aria-label={w.lessons} className="mt-4 max-w-[34rem]">
                {level.lessons.map((l) => (
                  <li key={l.slug}>
                    {l.href ? (
                      <Link href={l.href} className="ascent-lesson">
                        <span className="num text-muted">{l.order}</span>
                        <span>{l.title}</span>
                      </Link>
                    ) : (
                      <span className="ascent-lesson text-muted">
                        <span className="num">{l.order}</span>
                        <span>{l.title}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <div role="group" aria-label={copy.hint} className="ascent-dots">
              {levels.map((l, i) => (
                <button key={l.level} type="button" aria-pressed={i === at} aria-label={`${fill(w.level, { n: l.level })}: ${l.title}`} onClick={() => pick(i)} className={l.pro ? "ascent-dot-pro" : ""}>
                  {l.level}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
