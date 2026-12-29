"use client";

import { useCallback, useEffect, useState } from "react";
import { accountStore, REFRESH } from "./store";

export type Remote<T> = { data: T | null; failed: boolean; reload: () => Promise<void>; set: (value: T) => void };

/** Reads something from the account, and again whenever the page comes back into view or online. */
export function useRemote<T>(load: () => Promise<T>): Remote<T> {
  const { signedIn, tag } = accountStore.use();
  const [data, set] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const reload = useCallback(async () => {
    try {
      set(await load());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [load]);
  useEffect(() => {
    if (!signedIn) return;
    const go = () => void reload();
    const start = setTimeout(go, 0);
    window.addEventListener(REFRESH, go);
    return () => {
      clearTimeout(start);
      window.removeEventListener(REFRESH, go);
    };
  }, [signedIn, tag, reload]);
  return { data: signedIn ? data : null, failed, reload, set };
}
