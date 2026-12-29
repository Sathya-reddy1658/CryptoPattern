"use client";

import type {
  EmailSignInRequest,
  GoogleStartResponse,
  Locale,
  ProgressResponse,
  ProgressUpdateRequest,
  SessionResponse,
  SignalsQuery,
  SignalsResponse,
  TickersResponse,
} from "@/lib/contracts";
import { emptyProgress, indiaDate, recordLearningDay } from "./progress";
import { accountStore, progressStore } from "./store";

/**
 * The only file that talks to the backend.
 * Mock mode is the default. Set NEXT_PUBLIC_API_MODE=live once the backend is merged.
 */
const live = process.env.NEXT_PUBLIC_API_MODE === "live";

/** A refusal from the backend. `code` is one of the contract's ApiErrorCode values. */
export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    /** Seconds to wait, when the backend says so. */
    readonly retryAfter: number | null,
  ) {
    super(`${status} ${code}`);
  }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    throw new ApiFailure(res.status, problem?.error?.code ?? "SERVER_ERROR", Number(res.headers.get("retry-after")) || null);
  }
  return res.json();
}

export async function saveProgress(body: ProgressUpdateRequest): Promise<ProgressResponse> {
  const now = progressStore.get();
  const done = now.lessons.find((l) => l.lessonSlug === body.lessonSlug)?.status === "completed";
  const next: ProgressResponse = {
    lessons: done
      ? now.lessons
      : [
          ...now.lessons.filter((l) => l.lessonSlug !== body.lessonSlug),
          { lessonSlug: body.lessonSlug, status: body.status, updatedAt: new Date().toISOString() },
        ],
    streak: body.status === "completed" ? recordLearningDay(now.streak, indiaDate(Date.now())) : now.streak,
  };
  progressStore.set(next);
  // Signed out, nothing about learning leaves the phone.
  if (live && accountStore.get().signedIn) {
    try {
      const saved = await call<ProgressResponse>("/api/progress", body);
      progressStore.set(saved);
      return saved;
    } catch {
      // Offline or signed out since: the copy on this phone still counts, and syncProgress sends it later.
    }
  }
  return next;
}

/**
 * Joins this phone's progress with the account's. Lessons finished before signing in are
 * sent up first, because the account's copy then replaces the one on the phone.
 */
export async function syncProgress(locale: Locale): Promise<void> {
  if (!live) return;
  try {
    if (!(await getSession()).signedIn) return;
    let saved = await call<ProgressResponse>("/api/progress");
    const known = new Set(saved.lessons.filter((l) => l.status === "completed").map((l) => l.lessonSlug));
    for (const l of progressStore.get().lessons) {
      if (l.status === "completed" && !known.has(l.lessonSlug)) {
        saved = await call<ProgressResponse>("/api/progress", { lessonSlug: l.lessonSlug, locale, status: "completed" });
      }
    }
    progressStore.set(saved);
  } catch {
    // Offline: the phone keeps its own copy, and the next visit tries again.
  }
}

export async function getSignals(query: SignalsQuery = {}): Promise<SignalsResponse> {
  if (!live) return (await import("./mock/signals")).sampleSignals(query);
  const search = new URLSearchParams(Object.entries(query).filter(([, v]) => v));
  try {
    return await call(`/api/signals?${search}`);
  } catch (problem) {
    // 404 means signals are switched off in the admin settings, so there is nothing to show yet.
    if (problem instanceof ApiFailure && problem.status === 404) return { signals: [], nextCursor: null, counts: { waiting: 0, active: 0, closed: 0 }, checkedAt: null };
    throw problem;
  }
}

const TICKER_COINS = ["BTC", "ETH", "SOL", "XRP", "BNB", "ADA", "DOGE", "AVAX", "LINK", "DOT", "LTC", "TRX"];

export async function getTickers(): Promise<TickersResponse> {
  if (live) return call("/api/market/tickers");
  // Without the backend, ask the exchange's public address directly. These are real prices, never made up.
  const symbols = encodeURIComponent(JSON.stringify(TICKER_COINS.map((c) => `${c}USDT`)));
  const res = await fetch(`https://data-api.binance.vision/api/v3/ticker/24hr?type=MINI&symbols=${symbols}`, { signal: AbortSignal.timeout(8_000) });
  if (!res.ok) throw new Error(`The exchange answered ${res.status}`);
  const rows: { symbol: string; openPrice: string; lastPrice: string }[] = await res.json();
  return {
    tickers: TICKER_COINS.flatMap((coin) => {
      const row = rows.find((r) => r.symbol === `${coin}USDT`);
      return row ? [{ symbol: row.symbol, coin, price: +row.lastPrice, change24h: +row.lastPrice / +row.openPrice - 1 }] : [];
    }),
    updatedAt: new Date().toISOString(),
    stale: false,
  };
}

// Accounts. An account is optional and only saves progress.

export async function getSession(): Promise<SessionResponse> {
  if (!live) return { signedIn: false, signInMethods: ["email"] };
  const session = await call<SessionResponse>("/api/auth/session");
  accountStore.set({ signedIn: session.signedIn });
  return session;
}

type Consents = Required<Pick<EmailSignInRequest, "ageConfirmed" | "privacyAccepted">>;

/** False in mock mode, where there is nobody to send the email. */
export const signInIsOn = live;

export const sendCode = (email: string) => call("/api/auth/email/send-code", { email });

export const signInWithCode = (email: string, code: string, consents: Consents) => call("/api/auth/email/sign-in", { email, code, ...consents });

export async function googleUrl(returnTo: string, consents: Consents): Promise<string> {
  return (await call<GoogleStartResponse>("/api/auth/google/start", { returnTo, ...consents })).url;
}

/** Phones are often shared, so leaving also clears this phone's copy. */
function forget() {
  accountStore.set({ signedIn: false });
  progressStore.set(emptyProgress);
}

export async function signOut() {
  await call("/api/auth/sign-out", {});
  forget();
}

export async function deleteAccount() {
  await call("/api/account/delete", { confirm: true });
  forget();
}
