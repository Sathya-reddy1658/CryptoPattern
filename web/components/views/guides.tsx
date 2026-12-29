import Link from "next/link";
import { notFound } from "next/navigation";
import { BoardHook, boardWords } from "@/components/academy/board-lesson";
import { Related } from "@/components/academy/door";
import { Drawing } from "@/components/academy/drawing";
import { Track } from "@/components/academy/kit/track";
import { more } from "@/components/academy/library-words";
import { Mdx } from "@/components/content/mdx";
import { JsonLd, TrustBox } from "@/components/content/trust-box";
import { StudyTable } from "@/components/academy/study-table";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, getPage, hubBreadcrumbData, relatedLinks, toJsonLd } from "@/lib/seo";
import type { PageType } from "@/lib/seo/site";
import { getDoc, listDocs } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { homeCopy } from "@/lib/ui/home-copy";
import { href, shortDate } from "@/lib/ui/i18n";
import { guideHook } from "@/lib/ui/library-art";
import { glyphFor } from "@/lib/ui/openings";
import { studyRows } from "@/lib/ui/study-rows";
import { splitBody } from "@/lib/ui/sections";
import { skyVars } from "@/lib/ui/sky";
import "@/components/academy/base.css";
import "@/components/academy/lesson.css";
import "@/components/academy/blocks.css";
import "@/components/academy/shelf.css";

const studyWords = (locale: Locale) => {
  const p = academyCopy[locale].patterns.page;
  return { few: p.tooFew, cases: p.cases, worked: p.worked, failed: p.failed, chance: p.chance, average: p.average, sort: more[locale].sort };
};
const STUDY = "we-tested-45-patterns";
/** Each guide has the light of one of the eight skies. */
const skyFor = (i: number) => ((i * 3) % 8) + 1;
const SAFETY_SKY = 5;

export function GuidesView({ locale }: { locale: Locale }) {
  const g = academyCopy[locale].guides;
  const guides = listDocs("guides", locale);
  const lead = guides.find((d) => d.meta.slug === STUDY);
  const to = (slug: string) => href(locale, `/academy/guides/${slug}`);
  return (
    <div data-room="academy" className="academy" style={skyVars(6)}>
      <JsonLd data={hubBreadcrumbData(locale, "guides")} />
      <BoardHook
        hook={guideHook(STUDY, locale)}
        name={lead?.meta.title ?? g.hero}
        className="hook-shelf"
        title={
          <>
            <h1 className="lesson-title">{g.hero}</h1>
            <p className="film-promise">{g.sub}</p>
          </>
        }
      >
        {lead && (
          <p className="hook-lead">
            <Link href={to(STUDY)} className="link font-semibold">
              {lead.meta.title}
            </Link>
          </p>
        )}
      </BoardHook>
      <section className="notices" style={skyVars(SAFETY_SKY)}>
        <div className="shell">
          <h2>{g.safetyTitle}</h2>
          <ul>
            {listDocs("safety", locale).map((d) => (
              <li key={d.meta.slug}>
                <Link href={to(d.meta.slug)}>
                  <span className="display">{d.meta.title}</span>
                  <span>{d.meta.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <ul className="shelf">
        {guides
          .filter((d) => d !== lead)
          .map((d, i) => (
            <li key={d.meta.slug} style={skyVars(skyFor(i))}>
              <Link href={to(d.meta.slug)}>
                <Drawing g={glyphFor(to(d.meta.slug), locale)} />
                <span className="display">{d.meta.title}</span>
                <span>{d.meta.description}</span>
              </Link>
            </li>
          ))}
      </ul>
    </div>
  );
}

/** The long candle and shape tables of the study become a board that works on a phone. */
const isStudyTable = (md: string) => (md.match(/\/academy\/patterns\//g)?.length ?? 0) >= 12;

export function GuideView({ slug, locale }: { slug: string; locale: Locale }) {
  const type: PageType = getDoc("guides", locale, slug) ? "guides" : "safety";
  const doc = getDoc(type, locale, slug);
  if (!doc) notFound();
  const page = getPage(locale, type, slug);
  const { intro, sections } = splitBody(doc.body);
  const m = more[locale];
  const isStudy = slug === STUDY;
  let tables = 0;
  const order = listDocs("guides", locale).filter((d) => d.meta.slug !== STUDY).findIndex((d) => d.meta.slug === slug);
  const level = type === "safety" ? SAFETY_SKY : isStudy ? 6 : skyFor(Math.max(0, order));
  const [first, ...others] = intro.split(/\n\s*\n/);
  const plain = !/^(\||[-*>#]\s|\d+\.)/.test(first);
  const rest = plain ? others.join("\n\n") : intro;
  return (
    <article data-room="academy" className="academy lesson" style={skyVars(level)}>
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page)]) }} />}
      <Track label={m.inside} next={boardWords[locale].next} stops={[{ id: "top", name: boardWords[locale].start }, ...sections.map((x) => ({ id: x.id, name: x.heading }))]} />
      <BoardHook
        hook={guideHook(slug, locale)}
        name={doc.meta.title}
        className="hook-guide"
        lead={plain ? first : ""}
        title={
          <>
            <Link href={href(locale, "/academy/guides")} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
              {m.guides}
            </Link>
            <h1 className="lesson-title">{doc.meta.title}</h1>
            <p className="num film-promise">
              {m.updated} {shortDate(doc.meta.updated)}
            </p>
          </>
        }
      />
      <div className="lesson-body">
        {rest && <Mdx source={rest} designed className="lead-prose first-part" />}
        <div className="guide-parts">
          {sections.map((s) => {
            const board = isStudy && isStudyTable(s.md);
            const kind = board && tables++ === 0 ? "candlestick" : "chart";
            // Lines after the table, such as the footnote, stay as text.
            const text = board ? s.md.split("\n").filter((l) => !l.startsWith("|")).join("\n").trim() : s.md;
            return (
              <section key={s.id} className="part">
                <h2 id={s.id} className="part-title">
                  {s.heading}
                </h2>
                <div className="min-w-0">
                  {board && <StudyTable rows={studyRows(locale).filter((p) => p.kind === kind)} words={{ ...studyWords(locale), sort: m.sort }} />}
                  {text && <Mdx source={text} designed className={board ? "mt-6" : ""} />}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      <div data-read-end />
      <div className="shell pb-20">
        <Related label={m.related} links={page ? relatedLinks(page) : []} locale={locale} />
        <p className="mt-10 text-muted">{homeCopy[locale].common.educationLine}</p>
        <TrustBox type={type} locale={locale} slug={slug} className="mt-6" />
      </div>
    </article>
  );
}
