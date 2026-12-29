"use client";

import type {
  WaitlistName,
  CandlesQuery,
  CandlesResponse,
  ResultsRange,
  ResultsResponse,
  SignalResponse,
  AlertSettings,
  AlertSettingsResponse,
  JournalDeleteResponse,
  JournalResponse,
  JournalStatsResponse,
  WeeklyReviewResponse,
  JournalTradeInput,
  JournalTradeResponse,
  PaperResponse,
  PlanResponse,
  RiskSettings,
  RiskSettingsResponse,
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
import { accountStore, noAccount, progressStore, syncState } from "./store";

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

async function call<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const res = await fetch(path, {
    method,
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
    syncState.set("saving");
    try {
      const saved = await call<ProgressResponse>("/api/progress", body);
      progressStore.set(saved);
      syncState.set("saved");
      return saved;
    } catch {
      // The copy on this phone still counts. syncProgress sends it when the connection is back.
      syncState.set("failed");
    }
  }
  return next;
}

let running: Promise<void> | null = null;
/**
 * Joins this phone's progress with the account's. Lessons finished here but not known there are
 * sent up first, because the account's copy then replaces the one on the phone.
 */
export function syncProgress(locale: Locale): Promise<void> {
  if (!live || !accountStore.get().signedIn) return Promise.resolve();
  // Two callers at once share one run.
  return (running ??= join(locale).finally(() => (running = null)));
}

async function join(locale: Locale) {
  try {
    let saved = await call<ProgressResponse>("/api/progress");
    const known = new Set(saved.lessons.filter((l) => l.status === "completed").map((l) => l.lessonSlug));
    const missing = progressStore.get().lessons.filter((l) => l.status === "completed" && !known.has(l.lessonSlug));
    if (missing.length) syncState.set("saving");
    for (const l of missing) saved = await call<ProgressResponse>("/api/progress", { lessonSlug: l.lessonSlug, locale, status: "completed" });
    // A lesson finished while this ran must not be lost: the next run sends it.
    if (progressStore.get().lessons.filter((l) => l.status === "completed").every((l) => saved.lessons.some((x) => x.lessonSlug === l.lessonSlug))) progressStore.set(saved);
    syncState.set("saved");
  } catch {
    syncState.set("failed");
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

export const joinWaitlist = (email: string, list: WaitlistName, locale: Locale) => call("/api/waitlist", { email, list, locale, consent: true });

/** Null when the signal does not exist, or signals are switched off. */
export async function getSignal(id: string): Promise<SignalResponse | null> {
  try {
    return await call(`/api/signals/${encodeURIComponent(id)}`);
  } catch (problem) {
    if (problem instanceof ApiFailure && (problem.status === 404 || problem.status === 400)) return null;
    throw problem;
  }
}

/** Null when signals are switched off. */
export async function getResults(range: ResultsRange): Promise<ResultsResponse | null> {
  try {
    return await call(`/api/results?range=${range}`);
  } catch (problem) {
    if (problem instanceof ApiFailure && problem.status === 404) return null;
    throw problem;
  }
}

export const getCandles = (q: CandlesQuery) => call<CandlesResponse>(`/api/market/candles?symbol=${q.symbol}&interval=${q.interval}&from=${q.from}&to=${q.to}`);

/** Real prices from our own server in both modes. The page never talks to an exchange itself. */
export const getTickers = () => call<TickersResponse>("/api/market/tickers");

// Accounts. An account is optional and only saves progress.

const tagOf = (email: string) => [...email.toLowerCase()].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

export async function getSession(): Promise<SessionResponse> {
  if (!live) return { signedIn: false, signInMethods: ["email"] };
  const session = await call<SessionResponse>("/api/auth/session");
  if (session.signedIn) {
    const tag = tagOf(session.email);
    const before = accountStore.get().tag;
    // Somebody else used this phone and never signed out: their lessons are not this person's.
    if (before && before !== tag) progressStore.set(emptyProgress);
    accountStore.set({ signedIn: true, letter: session.email[0].toUpperCase(), pro: session.pro, tag });
  } else {
    // A session that ran out keeps the tag, so the right person can carry on.
    accountStore.set({ ...noAccount, tag: accountStore.get().tag });
  }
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

/** What signed-in pages read from the account. Nothing here is kept on the phone. */
export const readAccount = {
  plan: () => call<PlanResponse>("/api/plan"),
  risk: () => call<RiskSettingsResponse>("/api/risk-settings"),
  alerts: () => call<AlertSettingsResponse>("/api/alerts"),
  journal: (cursor?: string | null) => call<JournalResponse>(`/api/journal${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`),
  paper: () => call<PaperResponse>("/api/paper"),
  /** Any day of the week wanted. Left out means the last finished week. */
  weeklyReview: (week?: string) => call<WeeklyReviewResponse>(`/api/journal/weekly-review${week ? `?week=${week}` : ""}`),
  /** Real trades, or only practice trades. Never both together. */
  journalStats: (paper = false) => call<JournalStatsResponse>(`/api/journal/stats${paper ? "?paper=true" : ""}`),
};
export const saveRisk = (settings: RiskSettings | null) => call<RiskSettingsResponse>("/api/risk-settings", { settings });
export const saveAlerts = (alerts: AlertSettings) => call<AlertSettingsResponse>("/api/alerts", alerts);
export const saveTrade = (id: string, trade: JournalTradeInput) => call<JournalTradeResponse>(`/api/journal/${id}`, trade, "PUT");
export const deleteTrade = (id: string) => call<JournalDeleteResponse>(`/api/journal/${id}`, undefined, "DELETE");

/** Phones are often shared, so leaving also clears this phone's copy. */
function forget() {
  accountStore.set(noAccount);
  progressStore.set(emptyProgress);
  syncState.set("idle");
  // The assistant may not be loaded on this page, so its chat is cleared here too.
  sessionStorage.removeItem("cp.chat");
  window.dispatchEvent(new Event("cp:signed-out"));
}

export async function signOut() {
  await call("/api/auth/sign-out", {});
  forget();
}

/** Ends every session of this account, on this phone and all others. */
export async function signOutEverywhere() {
  await call("/api/account/sign-out-all", {});
  forget();
}

export async function deleteAccount() {
  await call("/api/account/delete", { confirm: true });
  forget();
}
