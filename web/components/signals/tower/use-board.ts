"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Signal, SignalResponse, SignalsQuery, SignalsResponse, SignalTab } from "@/lib/contracts";
import { getSignals } from "@/lib/ui/api";
import { inOrder, matches } from "@/lib/ui/lift";
import { accountStore, REFRESH } from "@/lib/ui/store";

const TABS = ["active", "waiting", "closed"] as const;

export interface BoardData {
  signals: Signal[];
  /** Where the next page of each tab begins. Null when all of it is here. */
  next: Record<SignalTab, string | null>;
  counts: SignalsResponse["counts"];
  checkedAt: string | null;
}

/** Signals already read on this page view, so opening one shows it at once. Emptied whenever the account changes. */
const seen = new Map<string, SignalResponse>();
export const seenSignal = (id: string) => seen.get(id) ?? null;
if (typeof window !== "undefined") {
  window.addEventListener("cp:signed-out", () => seen.clear());
  window.addEventListener(REFRESH, () => seen.clear());
}

/** Open signals first: a free visitor's open ones are the oldest, so they could be missing from "the newest 20". */
async function read(filter: SignalsQuery): Promise<BoardData> {
  const { symbol, direction } = filter;
  const parts = await Promise.all(TABS.map((status) => getSignals({ status, symbol, direction })));
  return { signals: parts.flatMap((p) => p.signals), next: { active: parts[0].nextCursor, waiting: parts[1].nextCursor, closed: parts[2].nextCursor }, counts: parts[2].counts, checkedAt: parts[2].checkedAt };
}

/**
 * Everything on the board. The filter is applied here at once, so lifts and rows move without waiting. The server is
 * asked in the background, for the counts and for matching signals that are not here yet.
 */
export function useBoard(first: BoardData | null) {
  const { pro, signedIn } = accountStore.use();
  const [filter, setFilter] = useState<SignalsQuery>({});
  const [all, setAll] = useState<Signal[]>(first?.signals ?? []);
  const [meta, setMeta] = useState(first && { next: first.next, counts: first.counts, checkedAt: first.checkedAt });
  const [failed, setFailed] = useState(false);
  const wanted = useRef(0);
  const { symbol, direction, status } = filter;

  const load = useCallback(async () => {
    const mine = ++wanted.current;
    try {
      const r = await read({ symbol, direction });
      // A slower, older answer must not replace the one for the filter chosen last.
      if (mine !== wanted.current) return;
      r.signals.forEach((signal) => seen.set(signal.id, { signal, checkedAt: r.checkedAt }));
      setAll((old) => {
        const now = new Map(r.signals.map((s) => [s.id, s]));
        // Closed signals from other filters or pages stay. Open ones must be in this answer or they are out of date.
        for (const s of old) if (!now.has(s.id) && (!matches(s, { symbol, direction }) || (!s.locked && s.closedAt))) now.set(s.id, s);
        return [...now.values()];
      });
      setMeta({ next: r.next, counts: r.counts, checkedAt: r.checkedAt });
      setFailed(false);
    } catch {
      if (mine === wanted.current) setFailed(true);
    }
  }, [symbol, direction]);

  // Signing in, signing out or getting PRO changes what may be seen: start again from nothing that was read before.
  const who = `${signedIn}${pro}`;
  const [seenAs, setSeenAs] = useState(who);
  if (who !== seenAs) {
    setSeenAs(who);
    if (!signedIn || !pro) setAll(first?.signals ?? []);
  }

  useEffect(() => {
    const go = () => void load();
    const start = setTimeout(go, 0);
    const every = setInterval(() => !document.hidden && go(), 60_000);
    window.addEventListener(REFRESH, go);
    return () => {
      clearTimeout(start);
      clearInterval(every);
      window.removeEventListener(REFRESH, go);
    };
  }, [load, who]);

  const more = useCallback(async () => {
    const tabs = TABS.filter((t) => meta?.next[t] && (!status || status === t));
    const mine = wanted.current;
    try {
      const parts = await Promise.all(tabs.map((t) => getSignals({ status: t, symbol, direction, cursor: meta!.next[t]! })));
      if (mine !== wanted.current) return;
      setAll((old) => [...new Map([...old, ...parts.flatMap((p) => p.signals)].map((s) => [s.id, s])).values()]);
      setMeta((m) => m && { ...m, next: { ...m.next, ...Object.fromEntries(tabs.map((t, i) => [t, parts[i].nextCursor])) } });
    } catch {
      setFailed(true);
    }
  }, [meta, status, symbol, direction]);

  const signals = useMemo(() => inOrder(all), [all]);
  const shown = useMemo(() => signals.filter((s) => matches(s, { status, symbol, direction })), [signals, status, symbol, direction]);
  const hasMore = Boolean(meta && TABS.some((t) => meta.next[t] && (!status || status === t)));
  return { signals, shown, meta, failed, filter, setFilter, load, more, hasMore };
}
