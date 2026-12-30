import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { getStory } from "@/components/academy/story";
import type { StoryProps } from "@/components/academy/story/parts";
import { getDoc } from "@/lib/ui/content";
import { lessons } from "@/lib/ui/course";
import { isTask, splitBody, withoutTeaser } from "@/lib/ui/sections";

const free = lessons.filter((l) => l.access !== "pro").map((l) => l.slug);

describe("lessons as stories", () => {
  it.each(free)("%s: is told in both languages, with one scene for each part", (slug) => {
    for (const locale of ["en", "hinglish"] as const) {
      const parts = splitBody(withoutTeaser(getDoc("lessons", locale, slug)!.body.trim())).sections.filter((s) => !isTask(s));
      const story = getStory(slug, locale, { name: "x", title: null, intro: "", parts } as unknown as StoryProps);
      expect(story).toBeTruthy();
      const { scenes } = (story!.body as ReactElement<{ scenes?: unknown[] }>).props;
      if (scenes) expect(scenes).toHaveLength(parts.length);
    }
  });
});
