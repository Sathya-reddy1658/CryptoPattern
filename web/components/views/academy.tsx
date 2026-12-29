import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { Climb, LessonList, type ClimbWords } from "@/components/academy/climb";
import { MiniChart } from "@/components/academy/mini-chart";
import { SceneView } from "@/components/academy/scenes";
import { MatchingSignal, TaskDone } from "@/components/academy/task";
import { Mdx } from "@/components/content/mdx";
import { LessonVideo } from "@/components/content/video";
import type { Locale } from "@/lib/contracts";
import { JsonLd, TrustBox } from "@/components/content/trust-box";
import { articleData, breadcrumbData, getPage, hubBreadcrumbData, toJsonLd } from "@/lib/seo";
import { getDoc } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { courseCards, lessonHref, lessons, levels } from "@/lib/ui/course";
import { fill } from "@/lib/ui/fill";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { lessonScenes } from "@/lib/ui/scenes";
import { splitBody, withoutTeaser, type Section } from "@/lib/ui/sections";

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
  return (
    <div data-room="academy">
      <JsonLd data={hubBreadcrumbData(locale, "lessons")} />
      <div className="room-light">
        <div className="shell pb-20 pt-28 md:pt-36">
          <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <div>
              <p className="eyebrow">{c.title}</p>
              <h1 className="mt-3">{c.hero}</h1>
            </div>
            <p className="lead max-w-[40ch]">{c.sub}</p>
          </div>
          <div className="mt-10">
            <Climb levels={cards} words={climbWords(locale)} />
          </div>
        </div>
      </div>
      <section className="border-y border-rule bg-[var(--night-2)]">
        <ul className="shell grid sm:grid-cols-3">
          {Object.values(c.side).map((s) => (
            <li key={s.href} className="border-rule max-sm:border-b max-sm:last:border-0 sm:border-r sm:px-8 sm:first:pl-0 sm:last:border-0">
              <Link href={href(locale, s.href)} className="display flex min-h-24 items-center justify-between gap-4 text-2xl hover:text-room-2">
                {s.title}
                <span aria-hidden>→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="shell py-20 md:py-28">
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

const isTask = (s: Section) => /^(do this now|abhi karo)$/i.test(s.heading);

/** One lesson. The picture stays beside the text and changes with each part. */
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
  const scenes = lessonScenes(slug, locale);
  const after = new Map((doc.meta.animations ?? []).map((a, i) => [a.after, scenes[i] ?? null]));
  const task = sections.find(isTask);
  // A picture holds until the next one, so each group is one picture and the parts it covers.
  const groups: { scene: (typeof scenes)[number]; parts: Section[] }[] = [];
  for (const s of sections.filter((s) => !isTask(s))) {
    const scene = after.get(s.heading) ?? null;
    if (scene || !groups.length) groups.push({ scene, parts: [s] });
    else groups[groups.length - 1].parts.push(s);
  }
  const next = lessons.slice(at + 1).find((l) => l.access === "pro" || getDoc("lessons", locale, l.slug));
  const patterns = (doc.meta.related ?? []).filter((r) => r.startsWith("patterns/")).map((r) => r.slice(9));
  const related = [...patterns.map((p) => ["patterns", p] as const), ...(doc.meta.related ?? []).filter((r) => r.startsWith("glossary/")).map((r) => ["glossary", r.slice(9)] as const)];

  return (
    <article data-room="academy">
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page)]) }} />}
      <div aria-hidden className="read-line" />
      <header className="room-light">
        <div className="shell grid gap-x-16 gap-y-10 pb-14 pt-28 md:pt-36 lg:grid-cols-[1.6fr_1fr] lg:items-end">
          <div>
            <p className="flex flex-wrap items-center gap-x-3 font-semibold">
              <Link href={href(locale, "/academy")} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
                {level.title[locale]}
              </Link>
              <span className="num text-muted">{fill(c.number, { n: lesson.order })}</span>
            </p>
            <h1 className="lesson-title mt-2">{lesson.title[locale]}</h1>
            <p className="lead mt-6 max-w-[48ch]">
              <span className="text-muted">{c.promise}: </span>
              {lesson.promise[locale]}
            </p>
          </div>
          <nav aria-label={x.inside} className="border-t-2 border-room pt-4 max-lg:hidden">
            <p className="font-semibold text-muted">{x.inside}</p>
            <ol className="mt-1">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="flex min-h-9 items-center hover:text-room-2">
                    {s.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>
      <div className="shell">
        {doc.meta.videoUrl && (
          <div className="mb-14 max-w-4xl">
            <LessonVideo url={doc.meta.videoUrl} title={lesson.title[locale]} locale={locale} />
          </div>
        )}
        <Mdx source={intro} className="lead-prose" />
        {groups.map((g) => (
          <div key={g.parts[0].id} className={`mt-14 grid gap-x-16 gap-y-8 ${g.scene ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
            {g.scene ? (
              <>
                <div className="min-w-0">
                  <Part s={g.parts[0]} />
                  {/* On a phone the picture comes right after the part it explains. */}
                  <div className="mt-8 lg:hidden">
                    <SceneView scene={g.scene} replay={c.replay} />
                  </div>
                  {g.parts.slice(1).map((s) => (
                    <div key={s.id} className="mt-14">
                      <Part s={s} />
                    </div>
                  ))}
                </div>
                <div className="hidden min-w-0 lg:block">
                  <div className="sticky top-28">
                    <SceneView scene={g.scene} replay={c.replay} />
                  </div>
                </div>
              </>
            ) : (
              g.parts.map((s) => <Part key={s.id} s={s} />)
            )}
          </div>
        ))}
      </div>
      {(doc.meta.summary?.length ?? 0) > 0 && (
        <section aria-labelledby="keep" className="shell mt-24">
          <h2 id="keep" className="part-title">
            {c.summary}
          </h2>
          <ol className="mt-6 border-t-2 border-room">
            {doc.meta.summary!.map((line, i) => (
              <li key={line} className="grid grid-cols-[2.5rem_1fr] items-baseline border-b border-rule py-5 md:grid-cols-[5rem_1fr]">
                <span aria-hidden className="display num text-2xl text-room-2 md:text-4xl">
                  {i + 1}
                </span>
                <span className="display max-w-[34ch] text-2xl leading-snug md:text-4xl">{line}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {task && (
        <section id={task.id} className="mt-24 bg-[linear-gradient(110deg,color-mix(in_oklab,var(--room)_34%,var(--night)),var(--night-2)_70%)] py-16 md:py-24">
          <div className="shell">
            <h2>{task.heading}</h2>
            <Mdx source={task.md} className="mt-5" />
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
      <div className="shell grid gap-14 py-16 md:py-24 lg:grid-cols-[1.3fr_1fr]">
        {next && (
          <Link href={lessonHref(locale, next.slug)} className={`lesson-card ${next.access === "pro" ? "lesson-pro" : ""} !p-7 md:!p-10`}>
            <MiniChart seed={next.order} gold={next.access === "pro"} className="h-32 w-full" />
            <span className="mt-6 block font-semibold text-room-2">{c.next}</span>
            <span className="display mt-2 block text-3xl md:text-4xl">{next.title[locale]}</span>
            <span className="mt-3 block">{next.promise[locale]}</span>
          </Link>
        )}
        <div>
          {related.length > 0 && (
            <>
              <p className="text-lg font-semibold">{x.words}</p>
              <ul className="mt-2">
                {related.map(([type, s]) => {
                  const d = getDoc(type, locale, s);
                  return (
                    d && (
                      <li key={s} className="border-b border-rule">
                        <Link href={href(locale, `/academy/${type}/${s}`)} className="flex min-h-13 items-center py-2 font-semibold hover:text-room-2">
                          {d.meta.title.split(":")[0]}
                        </Link>
                      </li>
                    )
                  );
                })}
              </ul>
            </>
          )}
          <p className="mt-6 text-muted">{homeCopy[locale].common.educationLine}</p>
        </div>
        <TrustBox type="lessons" locale={locale} slug={slug} className="lg:col-span-2" />
      </div>
    </article>
  );
}

function Part({ s }: { s: Section }) {
  return (
    <section>
      <h2 id={s.id} className="part-title">
        {s.heading}
      </h2>
      <Mdx source={s.md} className="mt-5" />
    </section>
  );
}

/** PRO lessons show the title, the promise and how they start. The rest is read from the server for members only. */
function ProLesson({ slug, locale }: { slug: string; locale: Locale }) {
  const lesson = lessons.find((l) => l.slug === slug)!;
  const c = academyCopy[locale].lesson;
  const level = levels[lesson.level - 1];
  return (
    <article data-room="pro" className="room-light">
      <div className="shell grid gap-x-16 gap-y-10 pb-24 pt-28 md:pt-36 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="flex flex-wrap items-center gap-x-3 font-semibold">
            <Link href={href(locale, "/academy")} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
              {level.title[locale]}
            </Link>
            <span className="num text-muted">{fill(c.number, { n: lesson.order })}</span>
            <span className="tag tag-example">PRO</span>
          </p>
          <h1 className="lesson-title mt-2">{lesson.title[locale]}</h1>
          <p className="lead mt-6 max-w-[48ch]">
            <span className="text-muted">{c.promise}: </span>
            {lesson.promise[locale]}
          </p>
          <p className="mt-10 max-w-[56ch] text-xl leading-relaxed md:text-2xl">{lesson.opening?.[locale]}</p>
          <Suspense fallback={<ProGate slug={slug} locale={locale} />}>
            <ProBody slug={slug} locale={locale} />
          </Suspense>
        </div>
        <div aria-hidden className="max-lg:hidden">
          <MiniChart seed={lesson.order} gold className="sticky top-32 h-80 w-full" />
        </div>
      </div>
    </article>
  );
}

function ProGate({ slug, locale }: { slug: string; locale: Locale }) {
  const x = extra[locale];
  const inside = lessons.find((l) => l.slug === slug)?.inside?.[locale] ?? [];
  return (
    <div className="gold-edge mt-10 max-w-[60ch] p-7">
      {inside.length > 0 && (
        <>
          <h2 className="part-title">{x.inside}</h2>
          <ul className="mb-8 mt-4 grid gap-2.5 text-lg">
            {inside.map((line) => (
              <li key={line} className="border-l-2 border-gold pl-4">
                {line}
              </li>
            ))}
          </ul>
        </>
      )}
      <h2 className="part-title">{x.rest}</h2>
      <p className="mt-3">{x.restText}</p>
      <Link href={href(locale, "/pro")} className="btn btn-solid mt-6">
        {x.see}
      </Link>
    </div>
  );
}

async function ProBody({ slug, locale }: { slug: string; locale: Locale }) {
  if (process.env.NEXT_PUBLIC_API_MODE !== "live") return <ProGate slug={slug} locale={locale} />;
  const { readProLesson } = await import("@/server/lessons/pro");
  const answer = await readProLesson(await headers(), slug, locale);
  if (answer.access === "missing") return <p className="gold-edge mt-10 max-w-[60ch] p-7 text-lg">{extra[locale].missing}</p>;
  if (answer.access !== "open") return <ProGate slug={slug} locale={locale} />;
  const { MemberText } = await import("@/components/content/member-text");
  // The full text begins with the opening, which is on the page already.
  const opening = lessons.find((l) => l.slug === slug)?.opening?.[locale] ?? "";
  const body = answer.lesson.body.trimStart();
  return <MemberText source={opening && body.startsWith(opening) ? body.slice(opening.length) : body} />;
}
