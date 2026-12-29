import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView, PatternView } from "@/components/views/academy";
import type { ContentType, Locale } from "@/lib/contracts";
import { getDoc, listDocs } from "./content";

type Props = { params: Promise<{ slug: string }> };

/** The three exports every content page needs, for one type in one language. */
export function contentRoute(type: ContentType, locale: Locale) {
  return {
    params: () => listDocs(type, locale).map((d) => ({ slug: d.meta.slug })),
    async metadata({ params }: Props): Promise<Metadata> {
      const doc = getDoc(type, locale, (await params).slug);
      return doc ? { title: doc.meta.title, description: doc.meta.description } : {};
    },
    async Page({ params }: Props) {
      const doc = getDoc(type, locale, (await params).slug);
      if (!doc) notFound();
      return type === "patterns" ? <PatternView locale={locale} doc={doc} /> : <ArticleView locale={locale} doc={doc} />;
    },
  };
}
