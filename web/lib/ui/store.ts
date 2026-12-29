"use client";

import { useSyncExternalStore } from "react";
import type { ProgressResponse } from "@/lib/contracts";
import { emptyProgress, indiaDate } from "./progress";

/** A value kept on this phone. Works without sign-in, and in private mode falls back to memory. */
export function createStore<T>(key: string, initial: T) {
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

export const progressStore = createStore<ProgressResponse>("cp.progress", emptyProgress);

/**
 * What the header needs before the server has answered: signed in or not, one letter and PRO or not.
 * `tag` is a short number made from the email, so progress is never mixed between two people on one phone.
 * It only decides what is drawn. The server decides what is open.
 */
export interface AccountHint {
  signedIn: boolean;
  letter: string;
  pro: boolean;
  tag: number;
}
export const noAccount: AccountHint = { signedIn: false, letter: "", pro: false, tag: 0 };
export const accountStore = createStore<AccountHint>("cp.account", noAccount);

/** Whether the last change reached the account. Only shown to signed-in people. */
export type SyncState = "idle" | "saving" | "saved" | "failed";
let sync: SyncState = "idle";
const syncListeners = new Set<() => void>();
export const syncState = {
  set(next: SyncState) {
    sync = next;
    syncListeners.forEach((fn) => fn());
  },
  use: () =>
    useSyncExternalStore(
      (fn) => {
        syncListeners.add(fn);
        return () => syncListeners.delete(fn);
      },
      () => sync,
      () => "idle" as SyncState,
    ),
};

/** Asks everything that came from the account to load again. */
export const REFRESH = "cp:refresh";

/** Opens the assistant from a page where its own button has no room. */
export const OPEN_ASSISTANT = "cp:ask";

const never = () => () => {};
/** Today's date in India, or null on the server and during hydration. */
export const useIndiaToday = () => useSyncExternalStore<string | null>(never, () => indiaDate(Date.now()), () => null);
