"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, type CSSProperties } from "react";
import { LABELS, PARTS, stage } from "@/components/stage/stage-state";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { seeded } from "@/lib/ui/random";
import { BEATS, clamp01, HITS, ramp, storyAt } from "@/lib/ui/trade";
import { StoryStill } from "./story-still";
import { useStage } from "./stage-host";

const rand = seeded(31);
const numbers = Array.from({ length: 26 }, () => ({
  text: `${rand() < 0.5 ? "−" : "+"}${(rand() * 9).toFixed(2)}`,
  down: rand() < 0.5,
  style: {
    left: `${rand() * 94}%`,
    top: `${12 + rand() * 78}%`,
    fontSize: `${0.8 + rand() * rand() * 2.6}rem`,
    "--every": `${2.4 + rand() * 3}s`,
    "--wait": `${-rand() * 5}s`,
  } as CSSProperties,
}));
/** The signals section slides over the end of the story by this share of the screen. Matches `.story-live + section` in the CSS. */
const OVERLAP = 0.6;
const toneOf = { entry: "var(--gold)", stop: "var(--down)", tp1: "var(--up)", tp2: "var(--up)", tp3: "var(--up)" } as const;
const fade = (el: HTMLElement | null, value: number) => {
  if (el) el.style.opacity = value.toFixed(3);
};

/** Scene 4: one trade, driven by the scroll. The 3D stage draws it; this file moves the words and the full-screen hits. */
export function Story({ copy, example }: { copy: HomeCopy["scene4Story"]; example: string }) {
  const { live } = useStage();
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLLIElement | null)[]>([]);
  const noise = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const shout = useRef<HTMLParagraphElement>(null);
  const tape = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const section = root.current;
    if (!live || !section) return;
    gsap.registerPlugin(ScrollTrigger);
    stage.stopText = { start: copy.lineLabels.stop, moved: copy.stopMovedLabel, hit: copy.stopHitLabel };
    const lines = beats.current;
    const drive = gsap.to(stage, { story: 1, ease: "none", scrollTrigger: { trigger: section, start: "top top", end: () => `+=${section.offsetHeight - window.innerHeight * (1 + OVERLAP)}`, invalidateOnRefresh: true, scrub: 0.5 } });

    const tick = () => {
      if (!stage.inStory) return;
      const p = stage.story;
      const s = storyAt(p);
      const leaving = clamp01((window.innerHeight - section.getBoundingClientRect().bottom + window.innerHeight * OVERLAP) / (window.innerHeight * 0.35));
      fade(pinned.current, 1 - leaving);
      fade(title.current, stage.enter * (1 - ramp(p, 0.03, 0.045)));
      fade(noise.current, stage.enter * (1 - ramp(p, 0.09, 0.14)));
      fade(badge.current, ramp(p, 0.3, 0.33) * (1 - s.collapse));
      if (rail.current) rail.current.style.transform = `scaleY(${p.toFixed(4)})`;

      lines.forEach((el, i) => {
        if (!el) return;
        const [from, to] = [BEATS[i], BEATS[i + 1] ?? 1.2];
        const seen = Math.min(ramp(p, from, from + 0.012), 1 - ramp(p, to - 0.012, to));
        el.style.opacity = seen.toFixed(3);
        // In from below, out through the top, so scrolling back reads backwards too.
        const slide = (1 - ramp(p, from, from + 0.02)) * 60 - ramp(p, to - 0.014, to) * 60;
        el.style.transform = `translate3d(0, ${slide.toFixed(1)}px, 0) skewY(${(slide * 0.06).toFixed(2)}deg)`;
      });

      // Targets: a flash and a giant word rushing at the visitor. The stop: a red slam.
      const near = (["tp1", "tp2", "tp3"] as const).find((k) => s.win > HITS[k] - 0.55 && s.win < HITS[k] + 0.35 && s.lose === 0);
      const since = near ? clamp01((s.win - HITS[near] + 0.45) / (near === "tp3" ? 0.45 : 0.8)) : 0;
      const struck = s.struck > 0 && s.struck < 1 ? s.struck : 0;
      if (flash.current) {
        flash.current.style.background = struck ? "radial-gradient(circle at 50% 55%, transparent 20%, rgb(255 20 60 / 0.75))" : "radial-gradient(circle at 60% 50%, rgb(25 245 140 / 0.55), transparent 65%)";
        fade(flash.current, (struck ? Math.sin(Math.PI * struck) : Math.sin(Math.PI * since)) * 0.7 * (s.rewind > 0.05 ? 0 : 1));
      }
      const t = struck || since;
      if (shout.current) {
        const word = struck ? "STOP" : (near ?? "").toUpperCase();
        if (shout.current.textContent !== word) shout.current.textContent = word;
        fade(shout.current, s.rewind > 0.05 ? 0 : Math.sin(Math.PI * t) * 0.95);
        shout.current.style.setProperty("--tone", struck ? "var(--down)" : near === "tp3" ? "var(--gold)" : "var(--up)");
        shout.current.style.transform = `translate(-50%, -50%) scale(${(0.6 + t * 1.5).toFixed(3)}) rotate(${(struck ? -8 * (1 - t) : 0).toFixed(1)}deg)`;
      }
      if (tape.current) {
        fade(tape.current, s.rewind);
        tape.current.style.backgroundPositionY = `${(-p * 9000).toFixed(0)}px`;
      }
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      drive.scrollTrigger?.kill();
      drive.kill();
      stage.story = 0;
      lines.forEach((el) => el?.removeAttribute("style"));
    };
  }, [live, copy]);

  return (
    <section ref={root} id="story" aria-labelledby="story-title" className={`relative z-10 ${live ? "story-live" : "bg-bg py-24"}`}>
      <div className="story-pin">
        <div ref={pinned} className={live ? "h-full" : "shell grid gap-12"}>
          {live && (
            <>
              <div ref={noise} aria-hidden className="absolute inset-0 opacity-0">
                {numbers.map((n, i) => (
                  <span key={i} className={`noise-number ${n.down ? "text-down" : "text-up"}`} style={n.style}>
                    {n.text}
                  </span>
                ))}
              </div>
              <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#05060a]/75 via-transparent via-35% to-transparent md:bg-gradient-to-r md:from-[#05060a]/95 md:via-[#05060a]/55 md:via-30% md:to-transparent md:to-48%" />
              <div ref={flash} aria-hidden className="absolute inset-0 opacity-0" />
              <p ref={shout} aria-hidden className="shout absolute left-1/2 top-1/2 whitespace-nowrap text-[56vw] md:left-[64%] font-black leading-none opacity-0 md:text-[42vw]" />
              <div ref={tape} aria-hidden className="rewind-tape absolute inset-0 opacity-0">
                <span className="mono absolute right-6 top-44 text-4xl font-black md:right-12 md:top-24 md:text-6xl">◀◀</span>
              </div>
              {LABELS.map((k) => (
                <span key={k} aria-hidden ref={(el) => void (stage.labels[k] = el)} className="price-tag" style={{ "--tone": toneOf[k] } as CSSProperties}>
                  {copy.lineLabels[k]}
                </span>
              ))}
              {PARTS.map((k) => (
                <span key={k} aria-hidden ref={(el) => void (stage.parts[k] = el)} className="part-tag">
                  {copy.partLabels[k]}
                </span>
              ))}
              <p ref={badge} className="tag tag-example absolute bottom-5 right-4 opacity-0 md:right-12">
                {example}
              </p>
              <div aria-hidden className="absolute bottom-16 left-0 top-24 w-1 bg-rule md:left-5">
                <div ref={rail} className="h-full w-full origin-top bg-gradient-to-b from-gold to-ember shadow-[0_0_16px_var(--ember)]" />
              </div>
              <a href="#signals" className="link absolute bottom-3 left-5 z-10 flex min-h-11 items-center text-sm md:left-12">
                {copy.skip}
              </a>
            </>
          )}
          <div ref={title} className={live ? "absolute inset-x-0 top-1/2 -translate-y-1/2 px-5 text-center opacity-0" : ""}>
            <p className="eyebrow">{copy.eyebrow}</p>
            <h2 id="story-title" className="mt-3 text-balance">
              {copy.title}
            </h2>
          </div>
          {!live && <StoryStill labels={copy.lineLabels} alt={copy.altText} />}
          <ol className={live ? "" : "beats md:grid-cols-2"}>
            {copy.beats.map((b, i) => (
              <li key={b.id} ref={(el) => void (beats.current[i] = el)} className={live ? "beat inset-x-5 top-20 md:inset-x-auto md:left-12 md:top-[34%] md:w-[27vw] md:max-w-md" : ""}>
                <h3 className={live ? "text-4xl font-black uppercase leading-[0.92] [font-stretch:72%] md:text-6xl xl:text-7xl" : ""}>{b.line}</h3>
                <p className={`mt-2 max-w-[36ch] text-lg md:mt-4 ${live ? "story-text" : "text-muted"}`}>{b.detail}</p>
                {b.id === "fail" && <p className={`mt-2 max-w-[36ch] text-base text-muted ${live ? "story-text" : ""}`}>{copy.costNote}</p>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
