import Link from "next/link";
import { FailureRate } from "@/components/content/failure-rate";
import { FinishLesson, LessonDone } from "@/components/content/lesson-progress";
import { Mdx } from "@/components/content/mdx";
import { PatternBoard } from "@/components/content/pattern-board";
import { PatternGrid } from "@/components/content/pattern-grid";
import { LessonVideo } from "@/components/content/video";
import { PageHead } from "@/components/shell/page-head";
import type { ContentLevel, Locale, PatternDirection } from "@/lib/contracts";
import { getDoc, listDocs, listPatterns, type Doc, type PatternDoc } from "@/lib/ui/content";
import { href, shortDate, type Text } from "@/lib/ui/i18n";
import { patternShape } from "@/lib/ui/pattern-shapes";
import { getStudy } from "@/lib/ui/study";

type P = { locale: Locale };

const levels: Record<ContentLevel, Text> = {
  beginner: { en: "Beginner", hinglish: "Beginner" },
  intermediate: { en: "Intermediate", hinglish: "Thoda aage" },
  advanced: { en: "Advanced", hinglish: "Advanced" },
};
const directions: Record<PatternDirection, Text> = {
  bullish: { en: "People read it as a sign of rising price", hinglish: "Log ise price badhne ka ishara maante hain" },
  bearish: { en: "People read it as a sign of falling price", hinglish: "Log ise price girne ka ishara maante hain" },
  neutral: { en: "People read it as a pause, not a direction", hinglish: "Log ise pause maante hain, direction nahi" },
};

function DocNotes({ doc, locale }: { doc: Doc; locale: Locale }) {
  const en = locale === "en";
  return (
    <>
      {doc.fallback && (
        <p className="mb-5 max-w-[66ch] rounded-md bg-raise px-4 py-3 font-semibold">
          {en ? "This page is not in English yet, so here is the Hinglish one." : "Yeh page abhi Hinglish mein nahi hai, isliye English wala dikha rahe hain."}
        </p>
      )}
      {doc.meta.status === "draft" && (
        <p className="mb-5 max-w-[66ch] rounded-md bg-raise px-4 py-3 font-semibold">{en ? "Draft: this page has not been reviewed yet." : "Draft: yeh page abhi review nahi hua hai."}</p>
      )}
    </>
  );
}

function Updated({ doc, locale }: { doc: Doc; locale: Locale }) {
  return (
    <p className="mt-10 border-t border-rule pt-4 text-base text-muted">
      {locale === "en" ? "Updated" : "Update hua"} {shortDate(doc.meta.updated)}.{" "}
      <Link className="link" href={href(locale, "/corrections")}>
        {locale === "en" ? "Found a mistake?" : "Galti dikhi?"}
      </Link>
    </p>
  );
}

function Related({ doc, locale }: { doc: Doc; locale: Locale }) {
  const docs = doc.meta.related.flatMap((r) => {
    const [type, slug] = r.split("/") as [Doc["meta"]["type"], string];
    const found = getDoc(type, locale, slug);
    return found ? [{ path: `/${type}/${slug}`, title: found.meta.title }] : [];
  });
  if (!docs.length) return null;
  return (
    <nav aria-labelledby="related" className="mt-10">
      <h2 id="related" className="text-2xl">
        {locale === "en" ? "Read next" : "Iske baad padho"}
      </h2>
      <ul className="mt-2">
        {docs.map((d) => (
          <li key={d.path}>
            <Link className="link inline-flex min-h-11 items-center" href={href(locale, d.path)}>
              {d.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function LearnView({ locale }: P) {
  const en = locale === "en";
  const lessons = listDocs("lessons", locale);
  const guides = listDocs("guides", locale);
  return (
    <>
      <PageHead title={en ? "Learn it, then test it" : "Seekho, phir test karo"} seed={9}>
        {en ? "Short lessons, video first. Every one is free and open without sign-in." : "Chhote lessons, pehle video. Sab free, bina sign-in ke."}
      </PageHead>
      <div className="shell grid gap-14 py-10 md:py-16 lg:grid-cols-[7fr_4fr] lg:gap-20">
        <section>
          <h2>{en ? "Start here" : "Yahan se shuru karo"}</h2>
          <ol className="mt-4">
            {lessons.map((d, i) => (
              <li key={d.meta.slug} className="border-b-2 border-rule last:border-0">
                <Link href={href(locale, `/lessons/${d.meta.slug}`)} className="group grid grid-cols-[2.5rem_1fr_auto] items-start gap-3 py-5">
                  <span className="num text-3xl font-extrabold leading-none text-accent">{i + 1}</span>
                  <span>
                    <span className="block text-2xl font-bold leading-tight decoration-accent decoration-[3px] underline-offset-4 group-hover:underline">{d.meta.title}</span>
                    <span className="mt-1 block text-muted">{d.meta.description}</span>
                    <span className="mt-1 block text-base text-muted">{levels[d.meta.level][locale]}</span>
                  </span>
                  <LessonDone slug={d.meta.slug} locale={locale} />
                </Link>
              </li>
            ))}
          </ol>
        </section>
        <div className="grid content-start gap-10">
          <section>
            <h2 className="text-3xl">{en ? "Patterns" : "Patterns"}</h2>
            <p className="mt-2">{en ? "What each shape means, and how often it fails." : "Har shape ka matlab, aur kitni baar fail hota hai."}</p>
            <Link className="btn btn-solid mt-4" href={href(locale, "/patterns")}>
              {en ? "Open patterns" : "Patterns kholo"}
            </Link>
          </section>
          {guides.length > 0 && (
            <section>
              <h2 className="text-3xl">{en ? "Guides" : "Guides"}</h2>
              <ul className="mt-2">
                {guides.map((d) => (
                  <li key={d.meta.slug}>
                    <Link className="link inline-flex min-h-11 items-center" href={href(locale, `/guides/${d.meta.slug}`)}>
                      {d.meta.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2 className="text-3xl">{en ? "Glossary" : "Shabdkosh"}</h2>
            <p className="mt-2">{en ? "Every trading word in one line." : "Har trading word, ek line mein."}</p>
            <Link className="btn btn-line mt-4" href={href(locale, "/glossary")}>
              {en ? "Open A to Z" : "A se Z kholo"}
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}

export function PatternsView({ locale }: P) {
  const en = locale === "en";
  const docs = listPatterns(locale);
  const groups = [
    [en ? "Candle patterns" : "Candle patterns", docs.filter((d) => d.meta.kind === "candlestick")],
    [en ? "Chart patterns" : "Chart patterns", docs.filter((d) => d.meta.kind === "chart")],
  ] as const;
  return (
    <div className="floor">
      <div className="shell pb-14 pt-6 lg:pt-12">
        <h1 className="max-w-[14ch]">{en ? "Patterns, failures included" : "Patterns, fail hone ke saath"}</h1>
        <p className="mt-4 max-w-[52ch]">{en ? "Tap a tile to watch it form, see it fail and draw it yourself." : "Tile dabao: bante dekho, fail hote dekho, aur khud banao."}</p>
        {groups.map(([name, list]) =>
          list.length ? (
            <section key={name} className="mt-10">
              <h2 className="mb-4 text-3xl">{name}</h2>
              <PatternGrid docs={list} locale={locale} />
            </section>
          ) : null,
        )}
        <p className="mt-6">
          <Link className="link" href={href(locale, "/method")}>
            {en ? "How we test patterns" : "Hum patterns test kaise karte hain"}
          </Link>
        </p>
      </div>
    </div>
  );
}

export function PatternView({ locale, doc }: P & { doc: Doc }) {
  const en = locale === "en";
  const { meta } = doc as PatternDoc;
  const shape = patternShape(meta.slug);
  return (
    <>
      <div className="floor">
        <div className="shell grid gap-6 pb-10 pt-6 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14 lg:pb-16 lg:pt-12">
          <div>
            <Link className="link inline-flex min-h-11 items-center text-base" href={href(locale, "/patterns")}>
              {en ? "All patterns" : "Saare patterns"}
            </Link>
            <h1 className="mt-2">{meta.title}</h1>
            <p className="mt-4 max-w-[38ch] text-xl">{meta.description}</p>
            <p className="mt-3 max-w-[38ch] text-muted">{directions[meta.direction][locale]}.</p>
          </div>
          {shape && <PatternBoard locale={locale} name={meta.title} shape={shape} />}
        </div>
      </div>
      <div className="shell grid gap-12 py-10 md:py-16 lg:grid-cols-[7fr_5fr] lg:gap-20">
        <aside className="lg:order-2">
          <FailureRate study={getStudy(meta.studyId)} locale={locale} />
          <p className="mt-4">
            <Link className="link" href={href(locale, "/method")}>
              {en ? "How we test" : "Hum test kaise karte hain"}
            </Link>
          </p>
        </aside>
        <article lang={doc.fallback ? (en ? "hi-Latn" : "en-IN") : undefined}>
          {meta.videoUrl && (
            <div className="mb-8">
              <LessonVideo url={meta.videoUrl} title={meta.title} locale={locale} />
            </div>
          )}
          <DocNotes doc={doc} locale={locale} />
          <Mdx source={doc.body} />
          <Related doc={doc} locale={locale} />
          <Updated doc={doc} locale={locale} />
        </article>
      </div>
    </>
  );
}

/** Lessons, guides, glossary and safety pages. */
export function ArticleView({ locale, doc }: P & { doc: Doc }) {
  const en = locale === "en";
  const { meta } = doc;
  const lesson = meta.type === "lessons";
  const all = lesson ? listDocs("lessons", locale) : [];
  const next = all[all.findIndex((d) => d.meta.slug === meta.slug) + 1];
  const back = { lessons: ["/learn", "All lessons", "Saare lessons"], guides: ["/learn", "Learn", "Seekho"], glossary: ["/glossary", "Glossary", "Shabdkosh"], safety: ["/scam-check", "Scam checker", "Scam checker"], patterns: ["/patterns", "Patterns", "Patterns"] }[meta.type];
  return (
    <article className="shell py-6 md:py-12">
      <div className="mx-auto max-w-3xl">
        <Link className="link inline-flex min-h-11 items-center text-base" href={href(locale, back[0])}>
          {back[en ? 1 : 2]}
        </Link>
        <div lang={doc.fallback ? (en ? "hi-Latn" : "en-IN") : undefined}>
          <h1 className="mt-2 md:text-6xl">{meta.title}</h1>
          <p className="mt-4 text-xl text-muted">{meta.description}</p>
        </div>
        {(lesson || meta.videoUrl) && (
          <div className="mt-6">
            <LessonVideo url={meta.videoUrl} title={meta.title} locale={locale} />
          </div>
        )}
        <div className="mt-8">
          <DocNotes doc={doc} locale={locale} />
          <div lang={doc.fallback ? (en ? "hi-Latn" : "en-IN") : undefined}>
            <Mdx source={doc.body} />
          </div>
        </div>
        {lesson && <FinishLesson slug={meta.slug} locale={locale} nextHref={next && href(locale, `/lessons/${next.meta.slug}`)} nextTitle={next?.meta.title} />}
        <Related doc={doc} locale={locale} />
        <Updated doc={doc} locale={locale} />
      </div>
    </article>
  );
}

export function GlossaryView({ locale }: P) {
  const en = locale === "en";
  const docs = [...listDocs("glossary", locale)].sort((a, b) => a.meta.title.localeCompare(b.meta.title));
  const letters = new Map<string, Doc[]>();
  for (const d of docs) {
    const k = d.meta.title[0].toUpperCase();
    letters.set(k, [...(letters.get(k) ?? []), d]);
  }
  return (
    <>
      <PageHead title={en ? "Glossary, A to Z" : "Shabdkosh, A se Z"} seed={14}>
        {en ? "One line for each word. Tap a word for the longer version." : "Har word ek line mein. Poora samajhne ke liye word dabao."}
      </PageHead>
      <div className="shell py-8 md:py-14">
        <nav aria-label={en ? "Letters" : "Akshar"}>
          <ul className="flex flex-wrap gap-2">
            {[...letters.keys()].map((k) => (
              <li key={k}>
                <a href={`#${k}`} className="grid size-11 place-items-center rounded-md border-2 border-rule text-lg font-bold hover:border-current">
                  {k}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {[...letters].map(([k, list]) => (
          <section key={k} id={k} aria-label={k} className="mt-10 grid gap-3 md:grid-cols-[6rem_1fr]">
            <h2 className="text-5xl text-accent">{k}</h2>
            <dl className="grid gap-5">
              {list.map((d) => (
                <div key={d.meta.slug}>
                  <dt>
                    <Link className="link inline-flex min-h-11 items-center text-xl" href={href(locale, `/glossary/${d.meta.slug}`)}>
                      {d.meta.title}
                    </Link>
                  </dt>
                  <dd className="mt-1 max-w-[62ch]">{d.meta.description}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}
