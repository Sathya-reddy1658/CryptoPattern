"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, type CSSProperties } from "react";
import { LABELS, PARTS, stage } from "@/components/stage/stage-state";
import type { HomeCopy } from "@/lib/ui/home-copy";
import { seeded } from "@/lib/ui/random";
import { BEATS, clamp01, HITS, mix, ramp, smooth, storyAt } from "@/lib/ui/trade";
import { follow, placeOf } from "@/lib/ui/place";
import { isWide } from "@/lib/ui/wide";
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
const OVERLAP = 0.85;
const toneOf = { entry: "var(--gold)", stop: "var(--down)", tp1: "var(--up)", tp2: "var(--up)", tp3: "var(--up)" } as const;
const fade = (el: HTMLElement | null, value: number) => {
  if (el) el.style.opacity = value.toFixed(3);
};

/** Scene 4: one trade, driven by the scroll. The 3D stage draws it; this file moves the words and the full-screen hits. */
export function Story({ copy, last, example }: { copy: HomeCopy["scene4Story"]; last: string; example: string }) {
  const { live } = useStage();
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLLIElement | null)[]>([]);
  const noise = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const shout = useRef<HTMLParagraphElement>(null);
  const tape = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLAnchorElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const section = root.current;
    if (!live || !section) return;
    gsap.registerPlugin(ScrollTrigger);
    stage.stopText = { start: copy.lineLabels.stop, moved: copy.stopMovedLabel, hit: copy.stopHitLabel };
    const lines = beats.current;
    const drive = gsap.to(stage, {
      story: 1,
      ease: "none",
      scrollTrigger: { trigger: section, start: "top top", end: () => `+=${section.offsetHeight - window.innerHeight * (1 + OVERLAP)}`, invalidateOnRefresh: true, scrub: 0.5 },
    });

    const tick = () => {
      if (!stage.inStory) return fade(pinned.current, 0);
      const p = stage.story;
      const s = storyAt(p);
      // The last caption stays until the signals heading rises to meet it.
      const next = (placeOf(section).bottom - window.innerHeight * OVERLAP) / window.innerHeight;
      const wide = isWide();
      const leaving = 1 - ramp(next, wide ? 0.5 : 0.2, wide ? 0.66 : 0.32);
      fade(pinned.current, Math.min(clamp01(stage.enter * 1.6), 1 - leaving));
      fade(skip.current, ramp(next, 0.96, 1.05));
      if (skip.current) skip.current.style.visibility = next < 0.96 ? "hidden" : "";
      fade(title.current, stage.enter * (1 - ramp(p, 0.03, 0.045)));
      fade(noise.current, stage.enter * (1 - ramp(p, 0.09, 0.14)));
      fade(badge.current, ramp(p, 0.3, 0.33));
      if (rail.current) rail.current.style.transform = `scaleY(${p.toFixed(4)})`;

      const small = wide ? 0.42 : 0.52;
      const heights = lines.map((el) => (el?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0);
      lines.forEach((el, i) => {
        if (!el) return;
        const [from, to, gone] = [BEATS[i], BEATS[i + 1] ?? 1.2, BEATS[i + 2] ?? 1.3];
        // In from below. When the next line comes, this one shrinks and stays above it, so there are always words on screen.
        const old = smooth(ramp(p, to - 0.014, to + 0.002));
        const seen = ramp(p, i ? from : from - 0.004, from + 0.012) * mix(1, 0.72, old) * (1 - ramp(p, gone - 0.006, gone + 0.006));
        el.style.opacity = seen.toFixed(3);
        const slide = (1 - ramp(p, from, from + 0.02)) * 60;
        el.style.transform = `translate3d(0, ${(slide - old * (heights[i] * small + 14)).toFixed(1)}px, 0) scale(${mix(1, small, old).toFixed(3)})`;
        const note = el.children[1] as HTMLElement | undefined;
        if (note) note.style.opacity = (1 - old).toFixed(3);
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
    const leave = follow(section);
    gsap.ticker.add(tick);
    return () => {
      leave();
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
        <div ref={pinned} className={live ? "h-full opacity-0" : "shell grid gap-12"}>
          {live && (
            <>
              <div ref={noise} aria-hidden className="absolute inset-0 opacity-0">
                {numbers.map((n, i) => (
                  <span key={i} className={`noise-number ${i % 2 ? "max-md:hidden" : ""} ${n.down ? "text-down" : "text-up"}`} style={n.style}>
                    {n.text}
                  </span>
                ))}
              </div>
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-b from-[#05060a]/75 via-transparent via-35% to-transparent wide:bg-gradient-to-r wide:from-[#05060a]/95 wide:via-[#05060a]/55 wide:via-30% wide:to-transparent wide:to-48%"
              />
              <div ref={flash} aria-hidden className="absolute inset-0 opacity-0" />
              <p ref={shout} aria-hidden className="shout absolute left-1/2 top-1/2 whitespace-nowrap text-[56vw] wide:left-[64%] font-black leading-none opacity-0 wide:text-[42vw]" />
              <div ref={tape} aria-hidden className="rewind-tape absolute inset-0 opacity-0">
                <span className="num absolute right-6 top-44 text-4xl font-black wide:right-12 wide:top-24 wide:text-6xl">◀◀</span>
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
              <p ref={badge} className="tag tag-example absolute bottom-20 right-4 opacity-0 wide:bottom-5 wide:right-12">
                {example}
              </p>
              <div aria-hidden className="absolute bottom-32 left-0 top-24 w-1 bg-rule wide:bottom-16 wide:left-5">
                <div ref={rail} className="h-full w-full origin-top bg-gradient-to-b from-gold to-ember shadow-[0_0_16px_var(--ember)]" />
              </div>
              <a ref={skip} data-keep-clear href="#signals" className="link absolute bottom-16 left-5 z-10 flex min-h-11 items-center text-sm wide:bottom-3 wide:left-12">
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
            {copy.beatsShort.map((b, i) => (
              <li key={b.id} ref={(el) => void (beats.current[i] = el)} className={live ? "beat inset-x-5 top-[8.25rem] origin-top-left wide:inset-x-auto wide:left-12 wide:top-[32%] wide:w-[27vw] wide:max-w-md" : ""}>
                <h3 className={live ? "story-text text-[1.75rem] font-black leading-[0.98] md:text-5xl xl:text-6xl" : ""}>{b.id === "card" ? last : b.line}</h3>
                {b.id === "fail" && <p className={`mt-2 max-w-[36ch] text-base text-fg/85 ${live ? "story-text" : ""}`}>{copy.costNote}</p>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
