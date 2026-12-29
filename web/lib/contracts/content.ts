import type { LessonAccess } from "./course";

/** Frontmatter for content/<locale>/<type>/<slug>.mdx */

/** English is served at `/...`, Hinglish at `/hinglish/...`. */
export type Locale = "en" | "hinglish";

export type ContentType =
  | "lessons"
  | "patterns"
  | "guides"
  | "glossary"
  | "safety";

export type ContentLevel = "beginner" | "intermediate" | "advanced";

export type ContentStatus = "draft" | "reviewed";

export type PatternDirection = "bullish" | "bearish" | "neutral";

export type PatternKind = "candlestick" | "chart";

interface BaseFrontmatter {
  title: string;
  description: string;
  slug: string;
  locale: Locale;
  level: ContentLevel;
  order: number;
  /** ISO date, YYYY-MM-DD. Quote it in the frontmatter so YAML keeps it a string. */
  updated: string;
  status: ContentStatus;
  videoUrl?: string;
  /** Related pages in the same locale, each written as `<type>/<slug>`. */
  related: `${ContentType}/${string}`[];
}

export interface PatternFrontmatter extends BaseFrontmatter {
  type: "patterns";
  direction: PatternDirection;
  kind: PatternKind;
  /** Matches study/results/<studyId>.json */
  studyId?: string;
}

export interface ArticleFrontmatter extends BaseFrontmatter {
  type: Exclude<ContentType, "patterns">;
  /** Lessons only: the course level, 1 to 8. */
  module?: number;
  /** Lessons only. A "pro" file holds the preview, never the whole lesson. */
  access?: LessonAccess;
}

export type ContentFrontmatter = PatternFrontmatter | ArticleFrontmatter;
