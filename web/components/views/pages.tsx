import { Title } from "@/components/ui/lit";
import { notFound } from "next/navigation";
import { Mdx } from "@/components/content/mdx";
import { Endings } from "@/components/pages/endings";
import { FaqList, type FaqGroup } from "@/components/pages/faq-list";
import type { Locale } from "@/lib/contracts";
import { articleData, breadcrumbData, getPage, toJsonLd } from "@/lib/seo";
import { getDoc } from "@/lib/ui/content";
import { shortDate } from "@/lib/ui/i18n";
import { slugify, splitBody } from "@/lib/ui/sections";

export type PageSlug = "about" | "risk" | "privacy" | "faq" | "how-to-use";

const words = {
  en: { updated: "Updated", draft: "Draft: a lawyer has not reviewed this page yet.", search: "Search the questions", none: "No question matches that. Try one word." },
  hinglish: { updated: "Update hua", draft: "Draft: yeh page abhi lawyer ne review nahi kiya hai.", search: "Sawaal dhoondo", none: "Aisa koi sawaal nahi mila. Ek hi shabd likh kar dekho." },
};

function load(locale: Locale, slug: PageSlug) {
  const doc = getDoc("pages", locale, slug);
  if (!doc) notFound();
  const page = getPage(locale, "pages", slug);
  return { doc, data: page && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd([articleData(page), breadcrumbData(page)]) }} /> };
}

/** About, risk and privacy: a heading on the left, its words on the right. */
export function WrittenPage({ locale, slug }: { locale: Locale; slug: "about" | "risk" | "privacy" }) {
  const { doc, data } = load(locale, slug);
  const { intro, sections } = splitBody(doc.body);
  const t = words[locale];
  return (
    <article data-room={slug === "about" ? "academy" : undefined} className="room-light">
      {data}
      <div className="shell pb-24 pt-28 md:pt-36">
        <h1 className="lesson-title !max-w-[18ch]"><Title>{doc.meta.title}</Title></h1>
        <p className="num mt-5 text-muted">
          {t.updated} {shortDate(doc.meta.updated)}
        </p>
        {slug !== "about" && <p className="mt-5 max-w-[66ch] border-l-4 border-gold bg-gold/10 px-4 py-3 font-semibold">{t.draft}</p>}
        <Mdx source={intro} className="lead-prose mt-8 max-w-[62ch]" />
        <div className="mt-14">
          {sections.map((s) => (
            <section key={s.id} className="grid gap-x-16 gap-y-4 border-t border-rule py-10 lg:grid-cols-[1fr_1.9fr]">
              <h2 id={s.id} className="part-title scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
                {s.heading}
              </h2>
              <Mdx source={s.md} className="min-w-0" />
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}

/** The steps on the left, one example trade on the right that you can end in four ways. */
export function HowToView({ locale }: { locale: Locale }) {
  const { doc, data } = load(locale, "how-to-use");
  const { intro, sections } = splitBody(doc.body);
  return (
    <article data-room="signals" className="room-light">
      {data}
      <div className="shell pb-24 pt-28 md:pt-36">
        <h1 className="lesson-title !max-w-[18ch]"><Title>{doc.meta.title}</Title></h1>
        <Mdx source={intro} className="lead-prose mt-8 max-w-[56ch]" />
        <div className="mt-14 grid gap-x-16 gap-y-14 lg:grid-cols-2">
          <aside className="min-w-0 lg:sticky lg:top-28 lg:order-2 lg:self-start">
            <Endings locale={locale} />
          </aside>
          <div className="min-w-0">
            {sections.map((s) => (
              <section key={s.id} className="mb-14">
                <h2 id={s.id} className="part-title scroll-mt-28">
                  {s.heading}
                </h2>
                <Mdx source={s.md} className="mt-4" />
              </section>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

export function FaqView({ locale }: { locale: Locale }) {
  const { doc, data } = load(locale, "faq");
  const { intro, sections } = splitBody(doc.body);
  const groups: FaqGroup[] = sections.map((s) => ({
    id: s.id,
    name: s.heading,
    items: s.md
      .split(/^### /m)
      .slice(1)
      .map((part) => {
        const cut = part.indexOf("\n");
        const [q, md] = [part.slice(0, cut).trim(), part.slice(cut + 1).trim()];
        return { id: slugify(q), q, text: md, answer: <Mdx source={md} /> };
      })
      // A question only the owner can answer stays off the page until they have.
      .filter((i) => i.text),
  }));
  return (
    <article className="room-light">
      {data}
      <div className="shell pb-24 pt-28 md:pt-36">
        <h1 className="lesson-title !max-w-[18ch]"><Title>{doc.meta.title}</Title></h1>
        <Mdx source={intro} className="lead-prose mt-6 max-w-[56ch]" />
        <div className="mt-10">
          <FaqList groups={groups} label={words[locale].search} none={words[locale].none} />
        </div>
      </div>
    </article>
  );
}
