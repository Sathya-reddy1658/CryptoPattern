import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { LiveChart } from "@/components/chart/live-chart";
import { Mdx } from "@/components/content/mdx";
import { JsonLd, TrustBox } from "@/components/content/trust-box";
import { pointsText } from "@/components/patterns/gauge";
import { Sky } from "@/components/patterns/sky";
import "@/components/patterns/patterns.css";
import { Stage } from "@/components/patterns/stage";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, datasetData, getPage, hubBreadcrumbData, toJsonLd } from "@/lib/seo";
import { getShape, realCase } from "@/lib/ui/cases";
import { getDoc, type PatternDoc } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { fill } from "@/lib/ui/fill";
import { href, percent, rupees } from "@/lib/ui/i18n";
import { patternCopy } from "@/lib/ui/pattern-copy";
import { patternStars } from "@/lib/ui/pattern-space";
import { splitBody } from "@/lib/ui/sections";
import { partNote } from "@/lib/ui/part-notes";
import type { StageData } from "@/lib/ui/stage-data";
import { Crumb, more, Next } from "./library";

export function PatternsView({ locale }: { locale: Locale }) {
  const p = academyCopy[locale].patterns;
  const w = patternCopy[locale];
  const m = more[locale];
  const stars = patternStars(locale);
  const clear = stars.filter((s) => s.verdict === "better-than-chance").length;
  const above = stars.filter((s) => s.worked > s.chance).length;
  return (
    <div data-room="patterns">
      <JsonLd data={hubBreadcrumbData(locale, "patterns")} />
      <Sky
        stars={stars}
        words={{ ...m, ...w, search: p.search, few: p.page.tooFew, casesLabel: p.page.cases, workedLabel: p.page.worked, failedLabel: p.page.failed, average: p.page.average }}
        head={
          <>
            <h1>{p.hero}</h1>
            <p className="lead mt-5 max-w-[36ch]">{w.lineHelp}</p>
          </>
        }
      />
      <div className="shell pb-24 pt-10">
        <section className="tally">
          <p className="display tally-big">{fill(w.noneBig, { n: clear, all: stars.length })}</p>
          <div>
            <p className="lead max-w-[42ch]">{fill(w.noneText, { above, below: stars.length - above })}</p>
            <Link href={href(locale, "/academy/guides/we-tested-45-patterns")} className="link mt-4 inline-flex min-h-11 items-center text-lg">
              {m.survived}
            </Link>
            <p className="mt-3 text-muted">
              {p.page.period} {w.faint} {w.rangeHelp}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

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
  const steps = new Map<number, { labels: { text: string; below: boolean }[]; notes: string[] }>();
  const seen = new Map<string, number>();
  for (const x of [...shape.parts].sort((a, b) => a.candle - b.candle)) {
    const nth = seen.get(x.label.en) ?? 0;
    seen.set(x.label.en, nth + 1);
    const step = steps.get(x.candle - from) ?? { labels: [], notes: [] };
    // A label hangs under a low and stands over a high. Two on one candle take a side each, the wick keeping its own.
    const twin = shape.parts.some((o) => o !== x && o.candle === x.candle);
    const upper = shape.parts.some((o) => o.candle === x.candle && o.label.en.includes("upper"));
    const around = shape.candles.slice(Math.max(0, x.candle - 3), x.candle + 4);
    const middle = around.reduce((sum, c) => sum + c.high + c.low, 0) / around.length;
    const { high, low } = shape.candles[x.candle];
    step.labels.push({ text: x.label[locale], below: twin ? /wick/.test(x.label.en) !== upper : high + low < middle });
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
          model: p.model,
          copy: { both: w.both, modelWorks: w.modelWorks, modelFails: w.modelFails, drag: w.drag, flat: w.flat, solid: w.solid },
        }}
        hero={
          <>
            <Crumb to={href(locale, "/academy/patterns")}>{w.back}</Crumb>
            <ViewTransition name={`pattern-${slug}`} share="morph" default="none">
              <h1 className="stage-title">{star.name}</h1>
            </ViewTransition>
            <div className="stage-facts">
              <Direction direction={star.direction} words={m} />
              <p className="num font-semibold">
                <span className="text-gold">{pointsText(star, w)}</span>. {star.few ? p.tooFew : m.verdict[star.verdict as keyof typeof m.verdict]}
              </p>
            </div>
            <p className="stage-hint">
              <span aria-hidden>↓</span> {w.scroll}
            </p>
          </>
        }
        chapters={[
          <div key="road">
            <p className="display text-3xl md:text-4xl">{subtitle(doc.meta.title)}</p>
            <Mdx source={intro} className="mt-4" />
          </div>,
          ...[...steps].map(([i, x]) => (
            <div key={i}>
              <h2 className="chapter-name">{x.labels.map((l) => l.text).join(" + ")}</h2>
              {x.notes.map((n) => (
                <p key={n} className="mt-3 text-lg">
                  {n}
                </p>
              ))}
            </div>
          )),
          <div key="levels">
            <h2 className="chapter-name">{w.complete}</h2>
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
            <h2 className="chapter-name">{w.forkTitle}</h2>
            <p className="mt-3 text-lg">{w.forkText}</p>
          </>
        }
        cases={
          <>
            <h2 className="chapter-name">{w.castTitle}</h2>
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
            <p className="mt-3 text-lg font-bold">{star.few ? m.verdict["too-few"] : m.verdict[star.verdict as keyof typeof m.verdict]}</p>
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
                  <h2 className="mt-1">{x.title}</h2>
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
            <span className="display onward-name">{next.name}</span>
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
