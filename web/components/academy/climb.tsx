"use client";

import { progressStore } from "@/lib/ui/store";
import type { LevelCardWords } from "./level-card";

export interface ClimbWords {
  level: string;
  can: string;
  done: string;
  start: string;
  continue: string;
  proNote: string;
  free: string;
  soon: string;
  minutes: string;
  lessonDone: string;
  pick: string;
  card: LevelCardWords;
}

export const useDone = () => new Set(progressStore.use().lessons.filter((l) => l.status === "completed").map((l) => l.lessonSlug));
