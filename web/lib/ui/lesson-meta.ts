import "server-only";
import type { Metadata } from "next";
import type { Locale } from "@/lib/contracts";
import { contentMetadata, getPage } from "@/lib/seo";
import { canOpen, lessons } from "./course";

export const lessonParams = (locale: Locale) => lessons.filter((l) => canOpen(l, locale)).map((l) => ({ slug: l.slug }));

export function lessonMetadata(locale: Locale, slug: string): Metadata {
  const page = getPage(locale, "lessons", slug);
  const lesson = lessons.find((l) => l.slug === slug);
  if (page && lesson?.access === "free") return contentMetadata(page);
  if (!lesson) return {};
  // A preview is too short to be worth a search result.
  return { title: lesson.title[locale], description: lesson.promise[locale], robots: { index: false, follow: true } };
}
