import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition, type CSSProperties } from "react";
import { LiveChart } from "@/components/chart/live-chart";
import { Mdx } from "@/components/content/mdx";
import { TrustBox } from "@/components/content/trust-box";
import { meaning } from "@/components/patterns/gauge";
import "@/styles/big.css";
import "@/components/patterns/page.css";
import { Stage } from "@/components/patterns/stage";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, datasetData, getPage, toJsonLd } from "@/lib/seo";
import { getShape, hangs, realCase } from "@/lib/ui/cases";
import { getDoc, type PatternDoc } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { patternCopy } from "@/lib/ui/pattern-copy";
import { pictureName, pictureText } from "@/lib/ui/pattern-picture";
import { patternStars } from "@/lib/ui/pattern-space";
import { splitBody } from "@/lib/ui/sections";
import { patternWhat } from "@/lib/ui/pattern-what";
import { partNote } from "@/lib/ui/part-notes";
import type { StageData } from "@/lib/ui/stage-data";
import { more } from "@/components/academy/library-words";
import { Crumb, Next } from "@/components/patterns/page-parts";

/** "Bull flag: how the number gets made" under a "Bull flag" headline only needs the second half. */
const subtitle = (title: string) => {
  const rest = title.split(/:\s+/).slice(1).join(": ") || title;
  return rest[0].toUpperCase() + rest.slice(1);
};

const Direction = ({ direction, words }: { direction: string; words: { bullish: string; bearish: string; neutral: string } }) => (
  <p className="flex items-center gap-2.5 text-lg font-semibold">
    <span aria-hidden className={direction === "bullish" ? "text-up" : direction === "bearish" ? "text-[var(--down-text)]" : "text-room-2"}>
      {direction === "bullish" ? "▲" : direction === "bearish" ? "▼" : "◆"}
    </span>
    {words[direction as "bullish"]}
  </p>
);

export function PatternView({ slug, locale }: { slug: string; locale: Locale }) {
  const doc = getDoc("patterns", locale, slug) as PatternDoc | null;
  const shape = getShape(slug);
  const stars = patternStars(locale);
  const at = stars.findIndex((p) => p.slug === slug);
  const star = stars[at];
  if (!doc || !shape || !star) notFound();
  const p = academyCopy[locale].patterns.page;
  const m = more[locale];
  const w = patternCopy[locale];
  const next = stars[(at + 1) % stars.length];
  const page = getPage(locale, "patterns", slug);
  const { intro, sections } = splitBody(doc.body);
  const real = [
    { c: realCase(slug, "failed", locale), title: p.realFail, bad: true, count: Math.round(star.cases * star.failed), of: w.oneOf },
    { c: realCase(slug, "worked", locale), title: p.realWork, bad: false, count: Math.round(star.cases * star.worked), of: w.oneOfWorked },
  ];

  // A little road before the pattern, then the pattern up to the candle that completes it.
  const from = Math.max(0, shape.patternCandles[0] - 7);
  // Two labels on the same candle are one chapter.
  // A name that comes back says so, on the drawing and in its heading.
  const steps = new Map<number, { labels: { text: string; below: boolean }[]; notes: string[] }>();
  const seen = new Map<string, number>();
  for (const x of [...shape.parts].sort((a, b) => a.candle - b.candle)) {
    const nth = seen.get(x.label.en) ?? 0;
    seen.set(x.label.en, nth + 1);
    const step = steps.get(x.candle - from) ?? { labels: [], notes: [] };
    step.labels.push({ text: nth ? fill(w.again[Math.min(nth, 2) - 1], { x: x.label[locale] }) : x.label[locale], below: hangs(shape, x) });
    const note = partNote(x.label.en, nth);
    if (note) step.notes.push(note[locale]);
    steps.set(x.candle - from, step);
  }
  const data: StageData = {
    slug,
    name: star.name,
    packed: shape.candles.slice(from, shape.signalCandle + 1).flatMap((c) => [c.open, c.high, c.low, c.close]),
    start: shape.patternCandles[0] - from,
    lines: shape.lines.map((l) => [l.from[0] - from, l.from[1], l.to[0] - from, l.to[1]]),
    levels: { entry: shape.levels.entry, stop: shape.levels.stop, target: shape.levels.target },
    parts: [...steps].map(([i, x]) => ({ at: i, labels: x.labels })),
    cases: star.cases,
    worked: Math.round(star.cases * star.worked),
    failed: Math.round(star.cases * star.failed),
    chance: star.chance,
  };
  // What price did on its way into the pattern, from the drawing itself.
  const before = shape.candles.slice(from, shape.patternCandles[0]);
  const moved = before.length ? before[before.length - 1].close - before[0].open : 0;
  const usual = before.reduce((sum, c) => sum + c.high - c.low, 0) / Math.max(1, before.length);
  const road = moved > usual * 1.5 ? "climb" : moved < -usual * 1.5 ? "fall" : "quiet";
  const rest = data.cases - data.worked - data.failed;
  const other = Math.max(0, 1 - star.worked - star.failed);
  const apart = star.low > star.chance || star.high < star.chance;
  const cases = star.cases.toLocaleString("en-IN");

  return (
    <article data-room="patterns" className="pattern-page">
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page), datasetData(page)].filter((x) => x)) }} />}
      <Stage
        data={data}
        words={{
          buyers: w.buyers,
          sellers: w.sellers,
          entry: p.entry,
          stop: p.stop,
          target: p.target,
          worked: `${p.worked} ${percent(star.worked, 1)}`,
          failed: `${p.failed} ${percent(star.failed, 1)}`,
          chance: `${w.chance} ${percent(star.chance, 1)}`,
          model: w.model,
          copy: { both: w.both, modelWorks: w.modelWorks, modelFails: w.modelFails, drag: w.drag, flat: w.flat, solid: w.solid },
        }}
        hero={
          <>
            <Crumb to={href(locale, "/academy/patterns")}>{w.back}</Crumb>
            <ViewTransition name={`pattern-${slug}`} share="morph" default="none">
              <h1 className="stage-title big" style={{ "--letters": Math.max(9, ...star.name.split(/[\s-]/).map((x) => x.length)) } as CSSProperties}>{star.name}</h1>
            </ViewTransition>
            <div className="stage-facts">
              <h2 className="ask-small">{w.ask.look}</h2>
              <p className="text-xl font-semibold">{patternWhat[slug][locale]}</p>
              <Direction direction={star.direction} words={m} />
              <p className="font-semibold text-gold">{meaning(star, w)}</p>
              <p className="num">{fill(w.rate, { worked: percent(star.worked, 1), cases, chance: percent(star.chance, 1) })}</p>
            </div>
            <p className="stage-hint">
              <span aria-hidden>↓</span> {w.scroll}
            </p>
          </>
        }
        chapters={[
          <div key="road">
            <h2 className="chapter-name">{w.ask.who}</h2>
            <h3 className="step-name mt-5">{w.road[road][0]}</h3>
            <p className="mt-2 text-lg">{w.road[road][1]}</p>
            <p className="stage-flow mt-3 text-muted">{w.flow}</p>
          </div>,
          ...[...steps].map(([i, x]) => (
            <div key={i}>
              <h3 className="chapter-name">{x.labels.map((l) => l.text).join(" + ")}</h3>
              {x.notes.map((note) => (
                <p key={note} className="mt-3 text-lg">
                  {note}
                </p>
              ))}
            </div>
          )),
          <div key="levels">
            <h3 className="chapter-name">{w.complete}</h3>
            <p className="mt-3 text-lg">{w.completeText}</p>
            <dl className="mt-5 grid gap-4 max-md:mt-3 max-md:gap-2.5">
              {[
                [p.target, w.targetText, "var(--up)"],
                [p.entry, w.entryText, "var(--gold)"],
                [p.stop, w.stopText, "var(--down-text)"],
              ].map(([name, text, tone]) => (
                <div key={name} className="border-l-4 pl-4" style={{ borderColor: tone }}>
                  <dt className="text-xl font-bold" style={{ color: tone }}>
                    {name}
                  </dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </div>,
        ]}
        fork={
          <>
            <h2 className="chapter-name">{w.ask.fail}</h2>
            <p className="mt-4 text-lg">{w.fails[star.direction]}</p>
            <p className="num mt-3 text-lg font-semibold text-[var(--down-text)]">{fill(w.failRate, { failed: data.failed.toLocaleString("en-IN"), cases })}</p>
            {rest > 0 && <p className="num mt-1 text-muted">{rest === 1 ? w.restOne : fill(w.rest, { n: rest })}</p>}
            <h3 className="step-name fork-name mt-5">{w.forkTitle}</h3>
          </>
        }
        cases={
          <>
            <h2 className="chapter-name">{fill(w.castTitle, { n: cases, name: star.name.toLowerCase() })}</h2>
            <p className="mt-3">{w.castText}</p>
            <p className="num mt-5 flex items-baseline gap-3">
              <strong className="display text-6xl">{cases}</strong> {p.cases.toLowerCase()}
            </p>
            <div aria-hidden className="split">
              <span style={{ width: `${star.worked * 100}%`, background: "var(--up)" }} />
              <span style={{ width: `${other * 100}%`, background: "#8b8a98" }} />
              <span style={{ width: `${star.failed * 100}%`, background: "var(--down)" }} />
              <i style={{ left: `${star.chance * 100}%` }} />
            </div>
            <dl className="num mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5">
              {[
                [p.worked, star.worked, "text-up"],
                [p.chance, star.chance, "text-gold"],
                [p.failed, star.failed, "text-[var(--down-text)]"],
                [p.unclear, other, "text-muted"],
              ].map(([name, v, tone]) => (
                <div key={name as string} className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <dt>{name}</dt>
                  <dd className={`text-xl font-bold ${tone}`}>{percent(v as number, 1)}</dd>
                </div>
              ))}
            </dl>
            <p className="num mt-3 flex items-baseline justify-between gap-4 border-t border-rule pt-3">
              {p.average}
              <strong className="text-xl">
                {star.average > 0 ? "+" : "−"}
                {percent(Math.abs(star.average), 2)}
              </strong>
            </p>
            <p className="mt-3 text-lg font-bold">{meaning(star, w)}</p>
            {apart && !star.few && <p className="mt-1 text-base">{w.luck}</p>}
            <p className="mt-2 text-base text-muted">{p.period}</p>
          </>
        }
      />

      {real.map(
        (x) =>
          x.c && (
            <section key={x.title} className={`proof ${x.bad ? "proof-bad" : "proof-good"}`}>
              <div className="shell proof-grid">
                <div>
                  <p className="num text-lg font-semibold">{fill(x.of, { n: x.count.toLocaleString("en-IN") })}</p>
                  <h2 className="big-3 mt-2">{x.title}</h2>
                  <p className="mt-6">{m.onTrade}</p>
                  <p className={`display num mt-1 text-5xl md:text-6xl ${x.c.moveAfterCosts < 0 ? "text-[var(--down-text)]" : "text-up"}`}>
                    {x.c.moveAfterCosts > 0 ? "+" : ""}
                    {rupees(20_000 * x.c.moveAfterCosts)}
                  </p>
                </div>
                <LiveChart {...x.c.chart} replay={academyCopy[locale].lesson.replay} size="h-80 md:h-[30rem]" className="min-w-0" />
              </div>
            </section>
          ),
      )}

      <div className="shell pb-8 pt-20 md:pt-28">
        <div className="read-part">
          <p className="part-title display">{w.picture}</p>
          <figure>
            <Image src={`/pictures/patterns/${pictureName(slug, locale)}`} alt={pictureText(slug, star.name, locale)} width={1200} height={800} loading="lazy" unoptimized className="h-auto w-full" />
            <figcaption className="mt-3">{pictureText(slug, star.name, locale)} {w.model}.</figcaption>
          </figure>
        </div>
        <div className="read-part">
          <p className="part-title display">{subtitle(doc.meta.title)}</p>
          <Mdx source={intro} />
        </div>
        {sections.map((s) => (
          <section key={s.id} className="read-part">
            <h2 id={s.id} className="part-title">
              {s.heading}
            </h2>
            <Mdx source={s.md} />
          </section>
        ))}
        <div className="read-part !border-gold">
          <p className="part-title display">{w.practiceTitle}</p>
          <p>
            <Link href={href(locale, "/paper-trading")} className="btn btn-solid">
              {m.paper}
            </Link>
          </p>
        </div>
        <Next locale={locale} type="patterns" slug={slug} />
        <TrustBox type="patterns" locale={locale} slug={slug} className="mt-14" />
      </div>

      <Link href={next.href} className="onward">
        <span className="shell onward-in">
          <span className="text-lg font-semibold text-room-2">{w.nextUp}</span>
          <ViewTransition name={`pattern-${next.slug}`} share="morph" default="none">
            <span className="display big onward-name">{next.name}</span>
          </ViewTransition>
          <svg aria-hidden className="onward-shape">
            <use href={`/pattern-shapes.svg#${next.slug}`} />
          </svg>
          <span aria-hidden className="onward-arrow">
            →
          </span>
        </span>
      </Link>
    </article>
  );
}
