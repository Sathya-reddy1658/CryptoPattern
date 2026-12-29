import type { Feed, FeedEvent, Topic } from "./types";

/*
 * One connection for the whole page, whoever asks for prices. It
 * - follows only what is on screen right now,
 * - connects again by itself, waiting a little longer each time,
 * - moves to the next address or exchange when one keeps failing, and back when the first works again,
 * - closes when the tab has been hidden for a minute.
 *
 * Status is about the connection, never a guess about the price:
 *   connecting    nothing received yet
 *   live          something arrived in the last few seconds
 *   reconnecting  the line is down or silent. Prices shown are from before
 *   paused        closed on purpose, because the tab is hidden
 *   off           switched off, or nobody needs prices
 */
export type LiveStatus = "off" | "connecting" | "live" | "reconnecting" | "paused";

export interface LiveState {
  status: LiveStatus;
  /** Where prices come from now. Null before the first one. */
  feed: Feed | null;
  /** True when the first choice is not the one in use. */
  backup: boolean;
  /** When the last message arrived, by this device's clock. */
  lastAt: number | null;
}

export type Listener = (event: FeedEvent, feed: Feed) => void;

const CONNECT_MS = 7_000;
/** The busiest coin is always followed, so this much silence means the line is dead, not that nobody trades. */
const SILENCE_MS = 8_000;
const HIDDEN_MS = 60_000;
const RETURN_MS = 45_000;
const FAILS_BEFORE_NEXT = 2;
const PULSE: Topic = "ticker:BTCUSDT";

interface Options {
  Socket?: typeof WebSocket;
  hiddenMs?: number;
}

export function createLiveClient(feeds: Feed[], { Socket, hiddenMs = HIDDEN_MS }: Options = {}) {
  const lines = feeds.flatMap((feed) => feed.urls.map((url) => ({ feed, url })));
  const listeners = new Map<Topic, Set<Listener>>();
  const watchers = new Set<() => void>();
  /** Told each time the connection comes back, to fetch what was missed. */
  const returns = new Set<(feed: Feed) => void>();

  let state: LiveState = { status: "off", feed: null, backup: false, lastAt: null };
  let socket: WebSocket | null = null;
  let line = 0;
  let fails = 0;
  /** How often every address has failed in turn. */
  let rounds = 0;
  let sent = new Set<Topic>();
  let retry: ReturnType<typeof setTimeout> | undefined;
  let tick: ReturnType<typeof setInterval> | undefined;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let flush: ReturnType<typeof setTimeout> | undefined;
  let hide: ReturnType<typeof setTimeout> | undefined;
  let openedAt = 0;
  let probe: WebSocket | null = null;
  let probedAt = 0;

  const set = (next: Partial<LiveState>) => {
    const changed = (Object.keys(next) as (keyof LiveState)[]).some((k) => k !== "lastAt" && next[k] !== state[k]);
    state = { ...state, ...next };
    if (changed) watchers.forEach((fn) => fn());
  };
  const wanted = () => (listeners.size === 0 ? new Set<Topic>() : new Set<Topic>([PULSE, ...listeners.keys()]));
  const make = (url: string) => new (Socket ?? WebSocket)(url);

  function drop() {
    clearTimeout(retry);
    clearTimeout(flush);
    flush = undefined;
    clearInterval(tick);
    const old = socket;
    socket = null;
    sent = new Set();
    if (old) {
      old.onopen = old.onmessage = old.onclose = old.onerror = null;
      old.close();
    }
    stopProbe();
  }
  function stopProbe() {
    if (!probe) return;
    probe.onopen = probe.onmessage = probe.onclose = null;
    probe.close();
    probe = null;
  }

  function sync() {
    flush = undefined;
    if (!socket || socket.readyState !== 1) return;
    const want = wanted();
    const { feed } = lines[line];
    for (const m of feed.request([...sent].filter((t) => !want.has(t)), false)) socket.send(m);
    for (const m of feed.request([...want].filter((t) => !sent.has(t)), true)) socket.send(m);
    sent = want;
  }

  function connect() {
    drop();
    if (lines.length === 0 || listeners.size === 0) return set({ status: "off" });
    const { feed, url } = lines[line];
    set({ status: state.lastAt === null ? "connecting" : "reconnecting" });
    const ws = make(url);
    socket = ws;
    openedAt = Date.now();
    let first = true;
    let pinged = Date.now();
    ws.onopen = () => sync();
    ws.onmessage = ({ data }) => {
      let events: ReturnType<Feed["read"]>;
      try {
        events = feed.read(String(data));
      } catch {
        return;
      }
      if (events === "restart") return failed(true);
      if (!events) return;
      if (first) {
        first = false;
        fails = rounds = 0;
        set({ status: "live", feed, backup: feed !== feeds[0], lastAt: Date.now() });
        returns.forEach((fn) => fn(feed));
      }
      set({ status: "live", lastAt: Date.now() });
      for (const event of events) {
        const topic: Topic = event.kind === "candle" ? `candle:${event.symbol}:${event.interval}` : `${event.kind}:${event.symbol}`;
        listeners.get(topic)?.forEach((fn) => fn(event, feed));
      }
    };
    ws.onclose = () => failed(false);
    ws.onerror = () => failed(false);
    tick = setInterval(() => {
      const now = Date.now();
      if (first ? now - openedAt > CONNECT_MS : now - state.lastAt! > SILENCE_MS) return failed(false);
      if (feed.ping && ws.readyState === 1 && now - pinged > 20_000) {
        pinged = now;
        ws.send(feed.ping);
      }
      if (line > 0 && now - Math.max(openedAt, probedAt) > RETURN_MS) tryFirst();
    }, 1_000);
  }

  /** The line broke. Try again soon, on the next address after two failures in a row. */
  function failed(asked: boolean) {
    if (!socket) return;
    drop();
    if (!asked) fails++;
    if (fails >= FAILS_BEFORE_NEXT) {
      line = (line + 1) % lines.length;
      fails = 0;
      rounds += line === 0 ? 1 : 0;
    }
    set({ status: state.lastAt === null ? "connecting" : "reconnecting" });
    const wait = asked ? 100 : Math.min(15_000, 400 * 2 ** (fails + rounds)) * (0.75 + Math.random() * 0.5);
    retry = setTimeout(connect, wait);
  }

  /** While on a backup, checks quietly whether the first choice works again. Switches only once it has sent a price. */
  function tryFirst() {
    stopProbe();
    probedAt = Date.now();
    const { feed, url } = lines[0];
    const ws = make(url);
    probe = ws;
    ws.onopen = () => feed.request([PULSE], true).forEach((m) => ws.send(m));
    ws.onclose = () => (probe = probe === ws ? null : probe);
    ws.onmessage = ({ data }) => {
      try {
        if (!Array.isArray(feed.read(String(data)))) return;
      } catch {
        return;
      }
      line = 0;
      fails = rounds = 0;
      connect();
    };
  }

  function onVisible() {
    clearTimeout(hide);
    if (document.hidden) {
      hide = setTimeout(() => {
        if (listeners.size === 0) return;
        drop();
        set({ status: "paused" });
      }, hiddenMs);
    } else if (state.status === "paused") connect();
  }
  const onOnline = () => {
    if (listeners.size > 0 && state.status !== "live" && !document.hidden) {
      fails = 0;
      connect();
    }
  };
  const browser = typeof document !== "undefined";

  return {
    /** Starts following a topic. Call the result to stop. */
    watch(topic: Topic, listener: Listener): () => void {
      clearTimeout(quiet);
      if (listeners.size === 0 && browser) {
        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("online", onOnline);
      }
      const group = listeners.get(topic) ?? new Set();
      group.add(listener);
      listeners.set(topic, group);
      if (!socket && state.status !== "paused" && state.status !== "reconnecting") connect();
      else flush ??= setTimeout(sync, 60);
      return () => {
        group.delete(listener);
        if (group.size > 0 || listeners.get(topic) !== group) return;
        listeners.delete(topic);
        flush ??= setTimeout(sync, 60);
        if (listeners.size > 0) return;
        // A moment, so moving between two pages keeps the connection.
        clearTimeout(quiet);
        quiet = setTimeout(() => {
          if (listeners.size > 0) return;
          drop();
          clearTimeout(hide);
          if (browser) {
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("online", onOnline);
          }
          set({ status: "off" });
        }, 2_000);
      };
    },
    onReturn(fn: (feed: Feed) => void): () => void {
      returns.add(fn);
      return () => void returns.delete(fn);
    },
    subscribe(fn: () => void): () => void {
      watchers.add(fn);
      return () => void watchers.delete(fn);
    },
    state: () => state,
  };
}

export type LiveClient = ReturnType<typeof createLiveClient>;
