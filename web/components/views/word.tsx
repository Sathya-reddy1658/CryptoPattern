import { Title } from "@/components/ui/lit";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoardHook } from "@/components/academy/board-lesson";
import { Door, Related } from "@/components/academy/door";
import { more } from "@/components/academy/library-words";
import { Mdx } from "@/components/content/mdx";
import { TrustBox } from "@/components/content/trust-box";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, getPage, relatedLinks, toJsonLd } from "@/lib/seo";
import { getDoc } from "@/lib/ui/content";
import { homeCopy } from "@/lib/ui/home-copy";
import { href } from "@/lib/ui/i18n";
import { wordHook } from "@/lib/ui/library-art";
import { glyphFor } from "@/lib/ui/openings";
import { splitBody, wordName } from "@/lib/ui/sections";
import { skyVars } from "@/lib/ui/sky";
import { wordGroups } from "@/lib/ui/word-groups";
import "@/components/academy/base.css";
import "@/components/academy/lesson.css";
import "@/components/academy/blocks.css";
import "@/components/academy/shelf.css";

export function WordView({ slug, locale }: { slug: string; locale: Locale }) {
  const doc = getDoc("glossary", locale, slug);
  if (!doc) notFound();
  const m = more[locale];
  const page = getPage(locale, "glossary", slug);
  const { intro, sections } = splitBody(doc.body);
  // The meaning stands right under the title, before the picture. It moves up alone only when it makes sense alone.
  const lines = intro.split(/\n{2,}/);
  const at = lines.findIndex((l) => l.includes("**"));
  const alone = lines[at]?.startsWith("**");
  const above = lines.filter((_, i) => (alone ? i === at : i <= at));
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
        lead={lines.filter((l) => !above.includes(l)).join("\n\n")}
        title={
          <>
            <Link href={href(locale, "/academy/glossary")} className="eyebrow inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
              {m.glossary}
            </Link>
            <h1 className="lesson-title">
              {name} {rest.length > 0 && <span>{rest.join(" ")}</span>}
            </h1>
            {above.length > 0 && <Mdx source={above.join("\n\n")} className="hook-lead" />}
          </>
        }
      />
      <div className="word-body shell">
        {sections.map((s) => (
          <section key={s.id} className="part">
            <h2 id={s.id} className="part-title">
              <Title>{s.heading}</Title>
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
