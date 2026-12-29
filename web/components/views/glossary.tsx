import Link from "next/link";
import { notFound } from "next/navigation";
import { BoardHook } from "@/components/academy/board-lesson";
import { Door, Related } from "@/components/academy/door";
import { Drawing } from "@/components/academy/drawing";
import { more } from "@/components/academy/library-words";
import { WordPlay } from "@/components/academy/word-list";
import { Mdx } from "@/components/content/mdx";
import { JsonLd, TrustBox } from "@/components/content/trust-box";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, getPage, hubBreadcrumbData, relatedLinks, toJsonLd } from "@/lib/seo";
import { getDoc, listDocs } from "@/lib/ui/content";
import { academyCopy } from "@/lib/ui/copy";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { wordHook } from "@/lib/ui/library-art";
import { glyphFor } from "@/lib/ui/openings";
import { splitBody, wordName } from "@/lib/ui/sections";
import { skyVars } from "@/lib/ui/sky";
import "@/components/academy/base.css";
import "@/components/academy/lesson.css";
import "@/components/academy/blocks.css";
import "@/components/academy/shelf.css";

/** The words in the order of the page: group by group, then by name. */
function wordGroups(locale: Locale) {
  const words = listDocs("glossary", locale);
  return Object.entries(academyCopy[locale].glossary.groups).map(([id, name]) => ({
    id,
    name,
    words: words
      .filter((w) => w.meta.group === id)
      .map((w) => ({ slug: w.meta.slug, word: wordName(w.meta.title), meaning: w.meta.description, href: href(locale, `/academy/glossary/${w.meta.slug}`) }))
      .sort((a, b) => a.word.localeCompare(b.word)),
  }));
}

export function GlossaryView({ locale }: { locale: Locale }) {
  const g = academyCopy[locale].glossary;
  const m = more[locale];
  const groups = wordGroups(locale);
  const art = Object.fromEntries(groups.flatMap((x) => x.words).map((w) => [w.slug, <Drawing key={w.slug} id={`g-${w.slug}`} g={glyphFor(w.href, locale)} />]));
  return (
    <div data-room="academy" className="academy">
      <JsonLd data={hubBreadcrumbData(locale, "glossary")} />
      <WordPlay groups={groups} art={art} words={{ search: g.search, none: m.noWord, another: m.another, open: m.open }}>
        <h1>{g.hero}</h1>
        <p className="lead mt-4 max-w-[40ch]">{g.sub}</p>
      </WordPlay>
    </div>
  );
}

export function WordView({ slug, locale }: { slug: string; locale: Locale }) {
  const doc = getDoc("glossary", locale, slug);
  if (!doc) notFound();
  const m = more[locale];
  const page = getPage(locale, "glossary", slug);
  const { intro, sections } = splitBody(doc.body);
  const groups = wordGroups(locale);
  const level = Math.max(1, groups.findIndex((g) => g.id === doc.meta.group) + 1);
  const all = groups.flatMap((g, i) => g.words.map((w) => ({ ...w, level: i + 1 })));
  const next = all[(all.findIndex((w) => w.slug === slug) + 1) % all.length];
  const [name, ...rest] = doc.meta.title.split(/(?<=:)\s+/);
  return (
    <article data-room="academy" className="academy lesson" style={skyVars(level)}>
      {page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page)]) }} />}
      <BoardHook
        hook={wordHook(slug, locale)}
        name={wordName(doc.meta.title)}
        className="hook-word"
        lead={intro}
        title={
          <>
            <Link href={href(locale, "/academy/glossary")} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
              {m.glossary}
            </Link>
            <h1 className="lesson-title">
              {name} {rest.length > 0 && <span>{rest.join(" ")}</span>}
            </h1>
          </>
        }
      />
      <div className="word-body shell">
        {sections.map((s) => (
          <section key={s.id} className="part">
            <h2 id={s.id} className="part-title">
              {s.heading}
            </h2>
            <Mdx source={s.md} designed className="mt-6" />
          </section>
        ))}
      </div>
      <Door eyebrow={m.nextWord} title={next.word} to={next.href} art={glyphFor(next.href, locale)} style={skyVars(next.level)}>
        <p className="next-tease">{next.meaning}</p>
      </Door>
      <div className="shell py-16 md:py-20">
        <Related label={m.related} links={page ? relatedLinks(page) : []} locale={locale} />
        <p className="mt-10 text-muted">{homeCopy[locale].common.educationLine}</p>
        <TrustBox type="glossary" locale={locale} slug={slug} className="mt-6" />
      </div>
    </article>
  );
}
