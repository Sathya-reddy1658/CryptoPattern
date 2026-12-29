import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { LessonList, type ClimbWords } from "@/components/academy/climb";
import { Drawing } from "@/components/academy/drawing";
import { Film } from "@/components/academy/film";
import { Journey } from "@/components/academy/journey";
import { Rail } from "@/components/academy/rail";
import { SceneView } from "@/components/academy/scenes";
import { MatchingSignal, TaskDone } from "@/components/academy/task";
import { Mdx } from "@/components/content/mdx";
import { LessonVideo } from "@/components/content/video";
import { Shape } from "@/components/patterns/library";
import type { Locale } from "@/lib/contracts";
import { JsonLd, TrustBox } from "@/components/content/trust-box";
import { articleData, breadcrumbData, getPage, hubBreadcrumbData, toJsonLd } from "@/lib/seo";
import { getDoc, listDocs } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { courseCards, lessonHref, lessons, levels } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { glyphOf } from "@/lib/ui/glyph";
import { lessonGlyph, openingScene, patternScene, proScene } from "@/lib/ui/openings";
import { patternCards } from "@/lib/ui/pattern-cards";
import type { Scene } from "@/lib/ui/scene-types";
import { lessonScenes } from "@/lib/ui/scenes";
import { splitBody, withoutTeaser, wordName, type Section } from "@/lib/ui/sections";
import { skyOf, skyVars } from "@/lib/ui/sky";
import { wordScene } from "@/lib/ui/word-scenes";
import "@/components/academy/academy.css";

const extra = {
  en: { free: "Free", soon: "Being written", minutes: "{n} min", pick: "Pick a level", all: "All 40", pro: "PRO", todo: "Not done yet", none: "You have done them all.", listTitle: "In a hurry? The whole course on one page.", inside: "In this lesson", saved: "Saved as a picture.", paper: "Try it in paper trading", rest: "The rest of this lesson is part of PRO", restText: "You have read how it starts. The full lesson opens for PRO members.", see: "See what PRO includes", missing: "You have PRO. This lesson is being added to your account.", back: "All lessons", words: "Words from this lesson" },
  hinglish: { free: "Free", soon: "Likha ja raha hai", minutes: "{n} min", pick: "Level chuno", all: "Saare 40", pro: "PRO", todo: "Baaki hain", none: "Sab ho gaye.", listTitle: "Jaldi mein ho? Poora course ek page par.", inside: "Is lesson mein", saved: "Photo save ho gayi.", paper: "Paper trading mein try karo", rest: "Is lesson ka baaki hissa PRO mein hai", restText: "Shuruaat aapne padh li. Poora lesson PRO members ke liye khulta hai.", see: "Dekho PRO mein kya hai", missing: "Aapke paas PRO hai. Yeh lesson aapke account mein joda ja raha hai.", back: "Saare lessons", words: "Is lesson ke shabd" },
} as const;

const cardWords = (locale: Locale) => {
  const c = academyCopy[locale].hub.levelCard;
  return { title: c.title, share: c.share, note: c.note, saved: extra[locale].saved };
};

export function climbWords(locale: Locale): ClimbWords {
  const c = academyCopy[locale];
  const x = extra[locale];
  return { level: c.hub.level, can: c.hub.can, done: c.hub.done, start: c.hub.start, continue: c.hub.continue, proNote: c.hub.proNote, free: x.free, soon: x.soon, minutes: x.minutes, lessonDone: c.lesson.done, pick: x.pick, card: cardWords(locale) };
}

export function AcademyView({ locale }: { locale: Locale }) {
  const c = academyCopy[locale].hub;
  const x = extra[locale];
  const cards = courseCards(locale);
  const art = Object.fromEntries(lessons.map((l) => [l.slug, lessonGlyph(l.slug, locale)]));
  return (
    <div data-room="academy" className="academy">
      <JsonLd data={hubBreadcrumbData(locale, "lessons")} />
      <Journey levels={cards} art={art} words={{ ...climbWords(locale), levels: x.pick }} note={{ text: c.proNote, href: href(locale, c.proButton.href), label: c.proButton.label }}>
        <p className="eyebrow">{c.title}</p>
        <h1 className="mt-3 max-w-[12ch]">{c.hero}</h1>
        <p className="lead mt-6 max-w-[34ch]">{c.sub}</p>
      </Journey>
      <SideDoors locale={locale} />
      <section className="shell pb-24 pt-20 md:pb-32 md:pt-28">
        <h2 className="max-w-[16ch]">{x.listTitle}</h2>
        <div className="mt-9">
          <LessonList levels={cards} words={{ ...climbWords(locale), filters: { all: x.all, free: x.free, pro: x.pro, todo: x.todo }, none: x.none }} />
        </div>
        <Link href={href(locale, "/sign-in")} className="link mt-12 inline-flex min-h-11 items-center">
          {c.signInNote}
        </Link>
      </section>
    </div>
  );
}

/** Three ways out of the course, each showing a real piece of what is behind it. */
function SideDoors({ locale }: { locale: Locale }) {
  const c = academyCopy[locale].hub.side;
  const shapes = patternCards(locale).filter((p) => ["head-and-shoulders", "bull-flag", "double-bottom"].includes(p.slug));
  const words = listDocs("glossary", locale).map((d) => wordName(d.meta.title));
  const checks = listDocs("safety", locale).map((d) => d.meta.title);
  return (
    <section className="ways">
      <Link href={href(locale, c.patterns.href)} data-room="patterns" className="way way-patterns">
        <span aria-hidden className="way-solids">
          {shapes.map((p, i) => (
            <span key={p.slug} style={{ "--i": i } as CSSProperties}>
              <Shape p={p} />
            </span>
          ))}
        </span>
        <span className="way-name display">{c.patterns.title}</span>
      </Link>
      <Link href={href(locale, c.glossary.href)} className="way way-words" style={skyVars(2)}>
        <span aria-hidden className="way-stream">
          {[0, 1, 2].map((r) => (
            <span key={r} style={{ "--i": r } as CSSProperties}>
              {[0, 1].map((copy) => (
                <span key={copy}>{words.filter((_, i) => i % 3 === r).slice(0, 9).join("  ·  ")}  ·  </span>
              ))}
            </span>
          ))}
        </span>
        <span className="way-name display">{c.glossary.title}</span>
      </Link>
      <Link href={href(locale, c.guides.href)} className="way way-guides" style={skyVars(4)}>
        <span aria-hidden className="way-notes">
          {checks.map((t, i) => (
            <span key={t} style={{ "--i": i } as CSSProperties}>
              {t}
            </span>
          ))}
        </span>
        <span className="way-name display">{c.guides.title}</span>
      </Link>
    </section>
  );
}

const isTask = (s: Section) => /^(do this now|abhi karo)$/i.test(s.heading);

/** "Open: ..." under the first heading: the first paragraph is the hook of the film, the rest is the first part. */
function splitHook(intro: string): { hook: string; rest: string } {
  const [first, ...others] = intro.split(/\n\s*\n/);
  return /^(\||[-*>#]|\d+\.)/.test(first) ? { hook: "", rest: intro } : { hook: first, rest: others.join("\n\n") };
}
/** The last line of a task often teases the next lesson. It belongs on the door to that lesson. */
function splitTeaser(md: string, next?: string): { body: string; teaser: string } {
  const parts = md.split(/\n\s*\n/);
  const last = parts[parts.length - 1];
  return next && parts.length > 1 && last.includes(`/academy/${next})`) && /^(next|agla|agle)\b/i.test(last) ? { body: parts.slice(0, -1).join("\n\n"), teaser: last } : { body: md, teaser: "" };
}

/** One lesson as a film: an opening scene, then words and a large picture that move together. */
export function LessonView({ slug, locale }: { slug: string; locale: Locale }) {
  const at = lessons.findIndex((l) => l.slug === slug);
  const lesson = lessons[at];
  if (!lesson) notFound();
  if (lesson.access === "pro") return <ProLesson slug={slug} locale={locale} />;
  const doc = getDoc("lessons", locale, slug);
  if (!doc) notFound();
  const page = getPage(locale, "lessons", slug);
  const c = academyCopy[locale].lesson;
  const x = extra[locale];
  const level = levels[lesson.level - 1];
  const { intro, sections } = splitBody(withoutTeaser(doc.body.trim()));
  const { hook, rest } = splitHook(intro);
  const scenes = lessonScenes(slug, locale);
  const after = new Map((doc.meta.animations ?? []).map((a, i) => [a.after, scenes[i] ?? null]));
  const task = sections.find(isTask);
  const parts = sections.filter((s) => !isTask(s));
  // A picture holds until the next one, so each group is one picture and the parts it covers.
  const groups: { scene: (typeof scenes)[number]; parts: Section[] }[] = [];
  for (const s of parts) {
    const scene = after.get(s.heading) ?? null;
    if (scene || !groups.length) groups.push({ scene, parts: [s] });
    else groups[groups.length - 1].parts.push(s);
  }
  const next = lessons.slice(at + 1).find((l) => l.access === "pro" || getDoc("lessons", locale, l.slug));
  const end = task && splitTeaser(task.md, next?.slug);
  const patterns = (doc.meta.related ?? []).filter((r) => r.startsWith("patterns/")).map((r) => r.slice(9));
  const related = [...patterns.map((p) => ["patterns", p] as const), ...(doc.meta.related ?? []).filter((r) => r.startsWith("glossary/")).map((r) => ["glossary", r.slice(9)] as const)];
  const opening = openingScene(slug, locale);
  const longest = Math.max(...parts.map((s) => s.md.length), 1);

  return (
    <article data-room="academy" className="academy lesson" style={skyVars(lesson.level)}>
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page)]) }} />}
      <div aria-hidden className="read-line" />
      <Film scene={opening} sky={skyOf(lesson.level)} art={lessonGlyph(slug, locale)} tag={sceneTag(opening)}>
        <LessonTitle locale={locale} level={level} order={lesson.order} title={lesson.title[locale]} promise={lesson.promise[locale]} />
        {hook && <Mdx source={hook} className="film-hook" />}
      </Film>
      <div className="lesson-body">
        <Rail label={x.inside} stops={[...parts, ...(task ? [task] : [])].map((s) => ({ id: s.id, name: s.heading, size: Math.min(1, s.md.length / longest) }))} />
        {doc.meta.videoUrl && (
          <div className="mb-20 max-w-4xl">
            <LessonVideo url={doc.meta.videoUrl} title={lesson.title[locale]} locale={locale} />
          </div>
        )}
        {rest && <Mdx source={rest} designed className="lead-prose first-part" />}
        {groups.map((g, i) =>
          g.scene ? (
            <div key={g.parts[0].id} data-reel className="reel" data-flip={i % 2 === 1}>
              <div data-track className="reel-words">
                <Part s={g.parts[0]} />
              </div>
              <div className="reel-stage">
                <div className="screen">
                  <SceneView scene={g.scene} replay={c.replay} size="h-64 sm:h-80 lg:h-[min(27rem,50svh)]" />
                </div>
              </div>
              {g.parts.length > 1 && (
                <div className="reel-words reel-more">
                  {g.parts.slice(1).map((s) => (
                    <Part key={s.id} s={s} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div key={g.parts[0].id} className="reel-open">
              {g.parts.map((s) => (
                <Part key={s.id} s={s} />
              ))}
            </div>
          ),
        )}
      </div>
      <div data-read-end />
      {(doc.meta.summary?.length ?? 0) > 0 && (
        <section aria-labelledby="keep" className="keep">
          <h2 id="keep" className="part-title">
            {c.summary}
          </h2>
          <ol>
            {doc.meta.summary!.map((line, i) => (
              <li key={line} style={{ "--i": i } as CSSProperties}>
                <span aria-hidden className="display num">
                  {i + 1}
                </span>
                <p className="display">{line}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
      {task && end && (
        <section id={task.id} className="task">
          <div className="shell">
            <h2>{task.heading}</h2>
            <Mdx source={end.body} designed className="lead-prose mt-7" />
            <TaskDone
              slug={slug}
              locale={locale}
              words={{ mark: c.markDone, done: c.done, card: cardWords(locale) }}
              level={{ n: level.level, title: level.title[locale], slugs: level.lessons.map((l) => l.slug) }}
            />
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
              <Link href={href(locale, "/paper-trading")} className="link inline-flex min-h-11 items-center">
                {x.paper}
              </Link>
              <MatchingSignal patterns={patterns} locale={locale} label={c.signal} />
            </div>
          </div>
        </section>
      )}
      {next && <NextDoor locale={locale} slug={next.slug} teaser={end?.teaser ?? ""} />}
      <div className="shell py-16 md:py-20">
        {related.length > 0 && (
          <>
            <p className="text-lg font-semibold">{x.words}</p>
            <ul className="word-row">
              {related.map(([type, s]) => {
                const d = getDoc(type, locale, s);
                const g = type === "patterns" ? glyphOf(patternScene(s), 1) : glyphOf(wordScene(s, locale), 1);
                return (
                  d && (
                    <li key={s}>
                      <Link href={href(locale, `/academy/${type}/${s}`)} className="word-chip">
                        <Drawing g={g} />
                        <span>{d.meta.title.split(":")[0]}</span>
                      </Link>
                    </li>
                  )
                );
              })}
            </ul>
          </>
        )}
        <p className="mt-10 text-muted">{homeCopy[locale].common.educationLine}</p>
        <TrustBox type="lessons" locale={locale} slug={slug} className="mt-6" />
      </div>
    </article>
  );
}

/** What the opening picture shows: "Example", or where its real prices come from. */
const sceneTag = (s: Scene | null) => (s?.kind === "chart" || s?.kind === "hide" ? s.chart.tag : s?.kind === "pair" ? s.charts[0].chart.tag : s?.kind === "bars" ? s.note : undefined);

function LessonTitle({ locale, level, order, title, promise, pro = false }: { locale: Locale; level: (typeof levels)[number]; order: number; title: string; promise: string; pro?: boolean }) {
  const c = academyCopy[locale];
  return (
    <div className="film-title">
      <p className="flex flex-wrap items-center gap-x-3 font-semibold">
        <Link href={`${href(locale, "/academy")}#level-${level.level}`} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
          {level.title[locale]}
        </Link>
        <span className="num">{fill(c.lesson.number, { n: order })}</span>
        {pro && <span className="tag tag-example">PRO</span>}
      </p>
      <h1 className="lesson-title mt-1">{title}</h1>
      <p className="film-promise">
        <span>{c.lesson.promise}: </span>
        {promise}
      </p>
    </div>
  );
}

/** The end of a lesson is a door that is already opening, with the light of the next one behind it. */
function NextDoor({ locale, slug, teaser }: { locale: Locale; slug: string; teaser: string }) {
  const next = lessons.find((l) => l.slug === slug)!;
  return (
    <section className="next" style={skyVars(next.level)}>
      <div className="next-door">
        <Drawing g={lessonGlyph(slug, locale)} />
        <div className="shell">
          <p className="eyebrow">
            {academyCopy[locale].lesson.next}
            {next.access === "pro" && " · PRO"}
          </p>
          <h2>
            <Link href={lessonHref(locale, slug)}>{next.title[locale]}</Link>
          </h2>
          {teaser ? <Mdx source={teaser} className="next-tease" /> : <p className="next-tease">{next.promise[locale]}</p>}
          <span aria-hidden className="next-arrow">
            →
          </span>
        </div>
      </div>
    </section>
  );
}

function Part({ s }: { s: Section }) {
  return (
    <section className="part">
      <h2 id={s.id} className="part-title">
        {s.heading}
      </h2>
      <Mdx source={s.md} designed className="mt-6" />
    </section>
  );
}

/** PRO lessons show the title, the promise and how they start. The rest is read from the server for members only. */
function ProLesson({ slug, locale }: { slug: string; locale: Locale }) {
  const at = lessons.findIndex((l) => l.slug === slug);
  const lesson = lessons[at];
  const next = lessons[at + 1];
  return (
    <article data-room="pro" className="academy lesson lesson-gold" style={skyVars(lesson.level)}>
      <Film scene={proScene(slug)} sky={skyOf(lesson.level)} art={lessonGlyph(slug, locale)}>
        <LessonTitle locale={locale} level={levels[lesson.level - 1]} order={lesson.order} title={lesson.title[locale]} promise={lesson.promise[locale]} pro />
        <p className="film-hook">{lesson.opening?.[locale]}</p>
      </Film>
      <div className="pro-body shell">
        <Suspense fallback={<ProGate slug={slug} locale={locale} />}>
          <ProBody slug={slug} locale={locale} />
        </Suspense>
      </div>
      {next && <NextDoor locale={locale} slug={next.slug} teaser="" />}
    </article>
  );
}

function ProGate({ slug, locale }: { slug: string; locale: Locale }) {
  const x = extra[locale];
  const inside = lessons.find((l) => l.slug === slug)?.inside?.[locale] ?? [];
  return (
    <div className="pro-gate">
      {inside.length > 0 && (
        <div>
          <h2 className="part-title">{x.inside}</h2>
          <ol className="pro-inside">
            {inside.map((line, i) => (
              <li key={line} style={{ "--i": i } as CSSProperties}>
                {line}
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="pro-pass">
        <h2 className="part-title">{x.rest}</h2>
        <p className="mt-3">{x.restText}</p>
        <Link href={href(locale, "/pro")} className="btn btn-solid mt-6">
          {x.see}
        </Link>
      </div>
    </div>
  );
}

async function ProBody({ slug, locale }: { slug: string; locale: Locale }) {
  if (process.env.NEXT_PUBLIC_API_MODE !== "live") return <ProGate slug={slug} locale={locale} />;
  const { readProLesson } = await import("@/server/lessons/pro");
  const answer = await readProLesson(await headers(), slug, locale);
  if (answer.access === "missing") return <p className="pro-pass text-lg">{extra[locale].missing}</p>;
  if (answer.access !== "open") return <ProGate slug={slug} locale={locale} />;
  const { MemberText } = await import("@/components/content/member-text");
  // The full text begins with the opening, which is on the page already.
  const opening = lessons.find((l) => l.slug === slug)?.opening?.[locale] ?? "";
  const body = answer.lesson.body.trimStart();
  return <MemberText source={opening && body.startsWith(opening) ? body.slice(opening.length) : body} />;
}
