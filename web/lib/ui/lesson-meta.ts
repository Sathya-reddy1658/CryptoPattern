import "server-only";
import type { Metadata } from "next";
import type { Locale } from "@/lib/contracts";
import { contentMetadata, getPage } from "@/lib/seo";
import type { PageType } from "@/lib/seo/site";
import { listDocs } from "./content";
import { canOpen, lessons } from "./course";

export const lessonParams = (locale: Locale) => lessons.filter((l) => canOpen(l, locale)).map((l) => ({ slug: l.slug }));

export const docParams = (locale: Locale, types: PageType[]) => types.flatMap((t) => listDocs(t, locale)).map((d) => ({ slug: d.meta.slug }));

export function docMetadata(locale: Locale, types: PageType[], slug: string): Metadata {
  const page = types.map((t) => getPage(locale, t, slug)).find(Boolean);
  return page ? contentMetadata(page) : {};
}
