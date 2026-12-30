import { Title } from "@/components/ui/lit";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition, type CSSProperties } from "react";
import { LiveChart } from "@/components/chart/live-chart";
import { Mdx } from "@/components/content/mdx";
import { TrustBox } from "@/components/content/trust-box";
import { Gauge, meaning, pointsText } from "@/components/patterns/gauge";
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
import { patternSays } from "@/lib/ui/pattern-says";
import { patternWhat } from "@/lib/ui/pattern-what";
import { partNote, partPlain } from "@/lib/ui/part-notes";
import type { StageData } from "@/lib/ui/stage-data";
import { more } from "@/components/academy/library-words";
import { Crumb, Next } from "@/components/patterns/page-parts";

/** "Bull flag: how the number gets made" under a "Bull flag" headline only needs the second half. */
const subtitle = (title: string) => {
  const rest = title.split(/:\s+/).slice(1).join(": ") || title;
  return rest[0].toUpperCase() + rest.slice(1);
};

const Direction = ({ direction, text }: { direction: string; text: string }) => (
  <p className="flex items-baseline gap-2.5 text-lg font-semibold">
    <span aria-hidden className={direction === "bullish" ? "text-up" : direction === "bearish" ? "text-[var(--down-text)]" : "text-room-2"}>
      {direction === "bullish" ? "▲" : direction === "bearish" ? "▼" : "◆"}
    </span>
    {text}
  </p>
);
/** The word traders use, small, under the everyday words that came first. */
const Term = ({ text }: { text: string }) => <p className="mt-3 text-base text-muted">{text}</p>;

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
  // A name that comes back says so, on the drawing and in its heading.
  const seen = new Map<string, number>();
  const steps = [...shape.parts]
    // What the thin line did comes before what it left of the thick part.
    .sort((a, b) => a.candle - b.candle || Number(b.label.en.includes("wick")) - Number(a.label.en.includes("wick")))
    // The line is told once it can be seen: right before price breaks it.
    .sort((a, b) => Number(a.label.en === "Neckline" && b.label.en !== "Breakout" && b.label.en !== "Breakdown") - Number(b.label.en === "Neckline" && a.label.en !== "Breakout" && a.label.en !== "Breakdown"))
    .map((x, i, all) => {
      const line = x.label.en === "Neckline" ? shape.lines[0] : null;
      const candle = line ? all[i - 1].candle : x.candle;
      const nth = seen.get(x.label.en) ?? 0;
      seen.set(x.label.en, nth + 1);
      const again = (text: string) => (nth ? fill(w.again[Math.min(nth, 2) - 1], { x: text }) : text);
      const plain = partPlain(x.label.en)?.[locale];
      return { at: candle - from, price: line ? line.from[1] + ((line.to[1] - line.from[1]) * (candle - line.from[0])) / (line.to[0] - line.from[0]) : undefined, text: x.label[locale], below: hangs(shape, x), title: again(plain ?? x.label[locale]), term: plain && !nth ? x.label[locale] : null, note: partNote(x.label.en, nth)?.[locale] };
    });
  const data: StageData = {
    slug,
    name: star.name,
    packed: shape.candles.slice(from, shape.signalCandle + 1).flatMap((c) => [c.open, c.high, c.low, c.close]),
    start: shape.patternCandles[0] - from,
    lines: shape.lines.map((l) => [l.from[0] - from, l.from[1], l.to[0] - from, l.to[1]]),
    levels: { entry: shape.levels.entry, stop: shape.levels.stop, target: shape.levels.target },
    parts: steps.map(({ at, text, below, price }) => ({ at, text, below, price })),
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
  const random = Math.round(star.chance * star.cases).toLocaleString("en-IN");
  const lines = [
    { name: p.entry, title: w.waitTitle, text: w.wait[star.direction], tone: "var(--gold)" },
    { name: p.target, title: w.hopeTitle, text: w.hopeText, tone: "var(--up)" },
    { name: p.stop, title: w.wrongTitle, text: w.wrongText, tone: "var(--down-text)" },
  ];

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
          worked: `${p.worked} ${data.worked.toLocaleString("en-IN")}`,
          failed: `${p.failed} ${data.failed.toLocaleString("en-IN")}`,
          chance: `${w.random} ${percent(star.chance, 1)}`,
          model: w.model,
          copy: { drag: w.drag, flat: w.flat, solid: w.solid },
        }}
        hero={
          <>
            <Crumb to={href(locale, "/academy/patterns")}>{w.back}</Crumb>
            <ViewTransition name={`pattern-${slug}`} share="morph" default="none">
              <h1 className="stage-title big" style={{ "--letters": Math.max(9, ...star.name.split(/[\s-]/).map((x) => x.length)) } as CSSProperties}><Title>{star.name}</Title></h1>
            </ViewTransition>
            <div className="stage-facts">
              <h2 className="ask-small">{w.meansTitle}</h2>
              <p className="says">{patternSays[slug][locale]}</p>
              <p className="text-muted">{patternWhat[slug][locale]}</p>
              <Direction direction={star.direction} text={w.way[star.direction]} />
              <p className="num">{fill(w.test, { worked: data.worked.toLocaleString("en-IN"), cases, random })}</p>
            </div>
            <p className="stage-hint">
              <span aria-hidden>↓</span> {w.scroll}
            </p>
          </>
        }
        chapters={[
          <div key="road">
            <h2 className="chapter-name"><Title>{w.formTitle}</Title></h2>
            <h3 className="step-name mt-5">{w.road[road][0]}</h3>
            <p className="mt-2 text-lg">{w.road[road][1]}</p>
            <p className="mt-3 text-base">
              {w.candleNote[0]} <b className="text-up">{w.candleNote[1]}</b> {w.candleNote[2]} <b className="text-[var(--down-text)]">{w.candleNote[3]}</b> {w.candleNote[4]} <b>{w.candleNote[5]}</b> {w.candleNote[6]}
            </p>
          </div>,
          <div key="volume" className="stage-flow">
            <h3 className="chapter-name">{w.volume[0]}</h3>
            <p className="mt-3 text-lg">{w.volume[1]}</p>
            <Term text={fill(w.term, { x: w.volume[2] })} />
          </div>,
          ...steps.map((x, i) => (
            <div key={i}>
              <h3 className="chapter-name">{x.title}</h3>
              {x.note && <p className="mt-3 text-lg">{x.note}</p>}
              {x.term && <Term text={fill(w.term, { x: x.term.toLowerCase() })} />}
            </div>
          )),
          ...lines.map((x) => (
            <div key={x.name}>
              <h2 className="chapter-name"><Title>{x.title}</Title></h2>
              <p className="mt-3 border-l-4 pl-4 text-lg" style={{ borderColor: x.tone }}>
                {x.text}
              </p>
              <Term text={fill(w.term, { x: x.name.toLowerCase() })} />
            </div>
          )),
        ]}
        cases={
          <>
            <h2 className="ask-small">{fill(w.countTitle, { name: star.name })}</h2>
            <p className="chapter-name num mt-2">
              {w.countBig.map((x) => (
                <span key={x} className="block">
                  {fill(x, { n: data.worked.toLocaleString("en-IN"), all: cases })}
                </span>
              ))}
            </p>
            <p className="mt-3 text-lg font-bold text-gold">{meaning(star, w)}</p>
            <p className="num mt-1">{fill(w.countRandom, { n: random })}</p>
            <p className="num mt-2 text-base">
              {w.countText} {fill(w.countFailed, { n: data.failed.toLocaleString("en-IN") })} {rest > 0 && (rest === 1 ? w.restOne : fill(w.rest, { n: rest.toLocaleString("en-IN") }))}
            </p>
            {apart && !star.few && <p className="mt-2 text-base text-muted">{w.luck}</p>}
            <p className="mt-3 font-semibold">{w.so}</p>
            <p className="mt-3">
              <Link href={href(locale, "/paper-trading")} className="btn btn-solid">
                {w.practice}
              </Link>
            </p>
            <details data-numbers className="numbers">
              <summary>{w.numbers}</summary>
              <p className="mt-1 text-base">{w.numbersText}</p>
              <Gauge p={star} className="mt-3" />
              <p className="num mt-1 text-base font-semibold">{pointsText(star, w)}</p>
              <dl className="num mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5">
                {[
                  [p.worked, star.worked, "text-up"],
                  [w.random, star.chance, "text-gold"],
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
              <p className="mt-2 text-base text-muted">{p.period}</p>
            </details>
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
                  <h2 className="big-3 mt-2"><Title>{x.title}</Title></h2>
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
        <Next locale={locale} type="patterns" slug={slug} />
        <TrustBox type="patterns" locale={locale} slug={slug} className="mt-14" />
      </div>

      <Link href={href(locale, "/paper-trading")} className="onward">
        <span className="shell onward-in">
          <span className="text-lg font-semibold text-room-2">{w.practiceKicker}</span>
          <span className="display big onward-name">{w.practice}</span>
          <span className="mt-4 block text-lg">{w.practiceText}</span>
          <svg aria-hidden className="onward-shape">
            <use href={`/pattern-shapes.svg#${slug}`} />
          </svg>
          <span aria-hidden className="onward-arrow">
            →
          </span>
        </span>
      </Link>
      <p className="shell py-4">
        <Link href={next.href} className="link inline-flex min-h-11 items-center text-lg">
          {w.nextUp}: {next.name}
        </Link>
      </p>
    </article>
  );
}
