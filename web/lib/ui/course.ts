import "server-only";
import map from "@/content/course.json";
import type { CourseLesson, CourseLevel, CourseMap, Locale } from "@/lib/contracts";
import { getDoc } from "./content";
import { href } from "./i18n";

/** `opening` and `inside` exist for PRO lessons: they are the whole public preview. */
type Lesson = CourseLesson & { opening?: Record<Locale, string>; inside?: Record<Locale, string[]> };
export type Level = Omit<CourseLevel, "lessons"> & { lessons: Lesson[] };
export const levels = (map as CourseMap).levels as Level[];
export const lessons: (Lesson & { level: number })[] = levels.flatMap((l) => l.lessons.map((x) => ({ ...x, level: l.level })));

/** A lesson can be opened when its text exists, or when it is a PRO lesson, which always has a preview page. */
export const canOpen = (l: CourseLesson, locale: Locale) => l.access === "pro" || getDoc("lessons", locale, l.slug) !== null;
export const lessonHref = (locale: Locale, slug: string) => href(locale, `/academy/${slug}`);

/** What the browser needs to draw the course: no lesson text. */
export interface LessonCard {
  order: number;
  slug: string;
  pro: boolean;
  title: string;
  promise: string;
  minutes: number;
  /** Null while the lesson is still being written. */
  href: string | null;
}
export interface LevelCardData {
  level: number;
  pro: boolean;
  title: string;
  can: string;
  lessons: LessonCard[];
}
export const courseCards = (locale: Locale): LevelCardData[] =>
  levels.map((l) => ({
    level: l.level,
    pro: l.access === "pro",
    title: l.title[locale],
    can: l.can[locale],
    lessons: l.lessons.map((x) => ({
      order: x.order,
      slug: x.slug,
      pro: x.access === "pro",
      title: x.title[locale],
      promise: x.promise[locale],
      minutes: Math.max(2, Math.round((getDoc("lessons", locale, x.slug)?.body.split(/\s+/).length ?? 1000) / 200)),
      href: canOpen(x, locale) ? lessonHref(locale, x.slug) : null,
    })),
  }));

/** Lesson 1, or the first one that is ready. */
export const startLesson = (locale: Locale) => lessons.find((l) => canOpen(l, locale)) ?? lessons[0];
