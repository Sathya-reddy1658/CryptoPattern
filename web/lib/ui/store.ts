"use client";

import { useSyncExternalStore } from "react";
import type { ProgressResponse } from "@/lib/contracts";
import type { Totals } from "./backend-types";
import { emptyProgress, emptyTotals, indiaDate } from "./progress";

/** A value kept on this phone. Works without sign-in, and in private mode falls back to memory. */
function createStore<T>(key: string, initial: T) {
  let value = initial;
  let loaded = false;
  const listeners = new Set<() => void>();
  const read = () => {
    if (!loaded) {
      loaded = true;
      try {
        const raw = localStorage.getItem(key);
        if (raw) value = { ...initial, ...JSON.parse(raw) };
      } catch {
        // Storage is blocked or damaged: keep going in memory.
      }
    }
    return value;
  };
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };
  return {
    get: read,
    set(next: T) {
      loaded = true;
      value = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Same as above.
      }
      listeners.forEach((fn) => fn());
    },
    use: () => useSyncExternalStore(subscribe, read, () => initial),
  };
}

export interface QuizMemory {
  outcome: string | null;
}

export const progressStore = createStore<ProgressResponse>("cp.progress", emptyProgress);
export const gameStore = createStore<Totals>("cp.game", emptyTotals);
export const quizStore = createStore<QuizMemory>("cp.quiz", { outcome: null });

/** Remembers only whether this phone was signed in, so the header can say "Account". */
export const accountStore = createStore<{ signedIn: boolean }>("cp.account", { signedIn: false });

const never = () => () => {};
/** Today's date in India, or null on the server and during hydration. */
export const useIndiaToday = () => useSyncExternalStore<string | null>(never, () => indiaDate(Date.now()), () => null);
