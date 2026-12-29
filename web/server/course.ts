import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const map = z.object({
  levels: z.array(z.object({ level: z.int().positive(), lessons: z.array(z.object({ slug: z.string() })).min(1) })),
});

export interface LevelLessons {
  level: number;
  lessons: string[];
}

let cached: LevelLessons[] | undefined;

/** Which lessons each level has, from content/course.json. Empty while that file does not exist. */
export async function courseLevels(): Promise<LevelLessons[]> {
  if (cached) return cached;
  const file = path.join(/* turbopackIgnore: true */ process.cwd(), "content", "course.json");
  const text = await readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (text === null) return [];
  const { levels } = map.parse(JSON.parse(text));
  return (cached = levels.map((l) => ({ level: l.level, lessons: l.lessons.map((x) => x.slug) })));
}
