import { Title } from "@/components/ui/lit";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { BoardHook, BoardParts, boardWords, Keepsake } from "@/components/academy/board-lesson";
import { Door, Related } from "@/components/academy/door";
import { getStory } from "@/components/academy/story";
import { Cliff, KeepOne } from "@/components/academy/story/parts";
import { ProOpening } from "@/components/academy/story/pro";
import { Track } from "@/components/academy/kit/track";
import { MatchingSignal, TaskDone } from "@/components/academy/task";
import { cardWords, extra } from "@/components/academy/words";
import { Mdx } from "@/components/content/mdx";
import { TrustBox } from "@/components/content/trust-box";
import { LessonVideo } from "@/components/content/video";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, getPage, toJsonLd } from "@/lib/seo";
import { getBoard } from "@/lib/ui/boards";
import { getDoc } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { lessonHref, lessons, levels } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { lessonGlyph } from "@/lib/ui/openings";
import { isTask, splitBody, withoutTeaser } from "@/lib/ui/sections";
import { skyOf, skyVars } from "@/lib/ui/sky";
import "@/components/academy/base.css";
import "@/components/academy/lesson.css";
import "@/components/academy/blocks.css";

/** The last line of a task often teases the next lesson. It belongs on the door to that lesson. */
function splitTeaser(md: string, next?: string): { body: string; teaser: string } {
  const parts = md.split(/\n\s*\n/);
  const last = parts[parts.length - 1];
  return next && parts.length > 1 && last.includes(`/academy/${next})`) && /^(next|agla|agle)\b/i.test(last) ? { body: parts.slice(0, -1).join("\n\n"), teaser: last } : { body: md, teaser: "" };
}

/** One lesson as a line of pictures: a hook, the idea step by step, a turn for your hand, the mistake, what to keep. */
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
  const task = sections.find(isTask);
  const parts = sections.filter((s) => !isTask(s));
  const next = lessons.slice(at + 1).find((l) => l.access === "pro" || getDoc("lessons", locale, l.slug));
  const end = task && splitTeaser(task.md, next?.slug);
  const patterns = (doc.meta.related ?? []).filter((r) => r.startsWith("patterns/")).map((r) => r.slice(9));
  const related = [...patterns.map((p) => ["patterns", p] as const), ...(doc.meta.related ?? []).filter((r) => r.startsWith("glossary/")).map((r) => ["glossary", r.slice(9)] as const)];
  const board = getBoard(slug, locale)!;
  const titleBlock = <LessonTitle locale={locale} level={level} order={lesson.order} title={lesson.title[locale]} promise={lesson.promise[locale]} />;
  const w = boardWords[locale];
  const story = getStory(slug, locale, { name: lesson.title[locale], title: titleBlock, intro, parts });

  const keep = { slug, title: lesson.title[locale], lines: doc.meta.summary ?? [], note: homeCopy[locale].common.educationLine, glow: skyOf(lesson.level).room };

  return (
    <article data-room="academy" className="academy lesson film-lesson" style={skyVars(lesson.level)}>
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page)]) }} />}
      <Track label={w.track} next={w.next} stops={[{ id: "top", name: story ? fill(academyCopy[locale].lesson.number, { n: lesson.order }) : w.start }, ...parts.map((s) => ({ id: s.id, name: s.heading })), { id: "keep", name: w.keep }, ...(task ? [{ id: task.id, name: task.heading }] : [])]} />
      {story ? story.body : <BoardHook hook={board.hook} name={lesson.title[locale]} title={titleBlock} lead={intro} />}
      {doc.meta.videoUrl && (
        <div className="shell max-w-4xl py-16">
          <LessonVideo url={doc.meta.videoUrl} title={lesson.title[locale]} locale={locale} />
        </div>
      )}
      {!story && <BoardParts board={board} parts={parts} locale={locale} />}
      {story ? <KeepOne head={story.keep} save={w} {...keep} /> : <Keepsake {...keep} locale={locale} />}
      {task && end && (
        <section id={task.id} className={story ? "task task-story" : "task"}>
          <div className="shell">
            <h2>
              <Title>{task.heading}</Title>
            </h2>
            <Mdx source={end.body} designed className="lead-prose mt-7" />
            {story?.task}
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
      {next && story && (
        <Cliff w={story.next} eyebrow={academyCopy[locale].lesson.next} title={next.title[locale]} to={lessonHref(locale, next.slug)}>
          {end?.teaser && <Mdx source={end.teaser} className="next-tease" />}
        </Cliff>
      )}
      {next && !story && <NextDoor locale={locale} slug={next.slug} teaser={end?.teaser ?? ""} />}
      <div className="shell py-16 md:py-20">
        <Related label={x.words} links={related.flatMap(([type, name]) => {
          const d = getDoc(type, locale, name);
          return d ? [{ href: href(locale, `/academy/${type}/${name}`), title: d.meta.title.split(":")[0] }] : [];
        })} locale={locale} />
        <p className="mt-10 text-muted">{homeCopy[locale].common.educationLine}</p>
        <TrustBox type="lessons" locale={locale} slug={slug} className="mt-6" />
      </div>
    </article>
  );
}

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
      <h1 className="lesson-title mt-1">
        <Title>{title}</Title>
      </h1>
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
    <Door eyebrow={`${academyCopy[locale].lesson.next}${next.access === "pro" ? " · PRO" : ""}`} title={next.title[locale]} to={lessonHref(locale, slug)} art={lessonGlyph(slug, locale)} style={skyVars(next.level)}>
      {teaser ? <Mdx source={teaser} className="next-tease" /> : <p className="next-tease">{next.promise[locale]}</p>}
    </Door>
  );
}

/** PRO lessons show the title, the promise and how they start. The rest is read from the server for members only. */
function ProLesson({ slug, locale }: { slug: string; locale: Locale }) {
  const at = lessons.findIndex((l) => l.slug === slug);
  const lesson = lessons[at];
  const next = lessons[at + 1];
  return (
    <article data-room="pro" className="academy lesson lesson-gold film-lesson" style={skyVars(lesson.level)}>
      <ProOpening slug={slug} locale={locale} name={`PRO · ${lesson.title[locale]}`} title={<LessonTitle locale={locale} level={levels[lesson.level - 1]} order={lesson.order} title={lesson.title[locale]} promise={lesson.promise[locale]} pro />} lead={lesson.opening?.[locale] ?? ""} />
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
          <h2 className="part-title">
            <Title>{x.inside}</Title>
          </h2>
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
        <h2 className="part-title">
          <Title>{x.rest}</Title>
        </h2>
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
