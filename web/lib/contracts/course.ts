import type { Locale } from "./content";

/** Shape of content/course.json, the Zero to Pro course map. */

export type LessonAccess = "free" | "pro";

export interface CourseLesson {
  /** 1 to 40, across all levels. */
  order: number;
  slug: string;
  access: LessonAccess;
  title: Record<Locale, string>;
  promise: Record<Locale, string>;
}

export interface CourseLevel {
  level: number;
  access: LessonAccess;
  title: Record<Locale, string>;
  /** What the learner can do after it. */
  can: Record<Locale, string>;
  lessons: CourseLesson[];
}

export interface CourseMap {
  levels: CourseLevel[];
}
