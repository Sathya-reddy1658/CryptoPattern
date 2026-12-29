import type { Candle, PaperResponse, ReplayResponse } from "@/lib/contracts";
import { PaperFailure, type PaperClient } from "./client";
import { openDay, type DayProgress } from "./day";
import { fillsOf, type Moment } from "./session";

/** What the replay screen shows right now. */
export interface RunState {
  view: PaperResponse;
  shown: Candle[];
  price: number;
  over: boolean;
  playing: boolean;
  /** Things that just happened, oldest first. */
  moments: Moment[];
  problem: string | null;
}

const SAVED = "cp.paper.replay";
/** The day in progress lives as long as this tab, so a reload does not end it. */
export const savedDay = {
  get(): DayProgress | null {
    try {
      return JSON.parse(sessionStorage.getItem(SAVED) ?? "null") as DayProgress | null;
    } catch {
      return null;
    }
  },
  set(progress: DayProgress | null) {
    try {
      if (progress) sessionStorage.setItem(SAVED, JSON.stringify(progress));
      else sessionStorage.removeItem(SAVED);
    } catch {
      // Then a reload starts the day again.
    }
  },
};

/** Candles of a past day before `until`, or only those from `after` on. Throws a PaperFailure with the server's reason. */
export async function askReplay(symbol: string, day: string, until?: number, after?: number): Promise<ReplayResponse> {
  const query = new URLSearchParams({ symbol, day });
  if (until !== undefined) query.set("until", String(until));
  if (after !== undefined) query.set("after", String(after));
  let response: Response;
  try {
    response = await fetch(`/api/paper/replay?${query}`, { signal: AbortSignal.timeout(40_000) });
  } catch {
    throw new PaperFailure("offline");
  }
  if (response.ok) return (await response.json()) as ReplayResponse;
  throw new PaperFailure((await response.json().catch(() => null))?.error?.code ?? "SERVER_ERROR");
}

/** One day being played. It lives outside React, like the live account in session.ts. */
export function createRun(data: ReplayResponse) {
  const game = openDay(data, savedDay.get());
  const watchers = new Set<() => void>();
  const look = () => ({ view: game.view(), shown: game.shown(), price: game.price(), over: game.over() });
  // What happened before a reload is not news.
  let seen = new Set(fillsOf(game.view()).map((m) => m.key));
  let state: RunState = { ...look(), playing: false, moments: [], problem: null };
  const set = (next: Partial<RunState>) => {
    state = { ...state, ...next };
    watchers.forEach((fn) => fn());
  };

  function take() {
    const now = look();
    const fresh = fillsOf(now.view).filter((m) => !seen.has(m.key));
    fresh.forEach((m) => seen.add(m.key));
    savedDay.set(game.progress());
    // Playing stops when something happens, so there is time to look at it.
    set({ ...now, moments: [...state.moments, ...fresh].slice(-6), playing: state.playing && fresh.length === 0 && !now.over });
  }

  /** The name is only there to match the live account: nothing here takes long enough to wait for. */
  async function act(_name: string, change: (c: PaperClient) => Promise<PaperResponse>): Promise<boolean> {
    set({ problem: null });
    try {
      await change(game.client);
      take();
      return true;
    } catch (error) {
      set({ problem: error instanceof PaperFailure ? error.problem : "SERVER_ERROR" });
      return false;
    }
  }
  savedDay.set(game.progress());
  let asking = false;

  return {
    get: () => state,
    subscribe(fn: () => void) {
      watchers.add(fn);
      return () => void watchers.delete(fn);
    },
    act,
    /** The same day again, from the morning. */
    reset() {
      seen = new Set();
      set({ moments: [], playing: false });
      return act("reset", (c) => c.reset());
    },
    /** Asks for the next candle. Does nothing while one is on its way, so playing goes as fast as the connection. */
    async next(step: number) {
      if (asking || state.over) return;
      asking = true;
      const { at } = game.progress();
      const until = game.end(step);
      try {
        const { candles } = await askReplay(data.symbol, data.day, until, at);
        // The day was started again meanwhile.
        if (game.progress().at !== at) return;
        // Old news would hide the new candle.
        state = { ...state, moments: [], problem: null };
        game.add(candles, until);
        take();
      } catch (error) {
        set({ playing: false, problem: error instanceof PaperFailure ? error.problem : "SERVER_ERROR" });
      } finally {
        asking = false;
      }
    },
    play: (playing: boolean) => set({ playing: playing && !state.over }),
    dismissMoment: (key: string) => set({ moments: state.moments.filter((m) => m.key !== key) }),
    dismissProblem: () => set({ problem: null }),
  };
}
