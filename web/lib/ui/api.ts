"use client";

import type {
  GameAnswerRequest,
  Locale,
  ProgressResponse,
  ProgressUpdateRequest,
  QuizResultRequest,
  QuizResultResponse,
} from "@/lib/contracts";
import type { Answer, Consents, LoggedSignal, Round, SessionResponse } from "./backend-types";
import { answerFor, roundFrom, type MockRound } from "./mock/rounds";
import { emptyProgress, emptyTotals, indiaDate, recordLearningDay } from "./progress";
import { accountStore, gameStore, progressStore } from "./store";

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

let mockRounds: Promise<MockRound[]> | null = null;
const seen = new Set<string>();
const loadRounds = () =>
  (mockRounds ??= call<MockRound[]>("/mock/rounds.json").catch((e) => {
    mockRounds = null; // let the next tap try again
    throw e;
  }));

export async function getRound(): Promise<Round> {
  if (live) return call("/api/game/round");
  const all = await loadRounds();
  // The first round is already on the page.
  let left = all.filter((r, i) => i > 0 && !seen.has(r.id));
  if (!left.length) {
    seen.clear();
    left = all;
  }
  const pick = left[Math.floor(Math.random() * left.length)];
  seen.add(pick.id);
  return roundFrom(pick);
}

export async function postAnswer(body: GameAnswerRequest): Promise<Answer> {
  // The homepage's first chart is built into the page, so the backend does not know it.
  if (live && !body.roundId.startsWith("mock-")) return call("/api/game/answer", body);
  const round = (await loadRounds()).find((r) => r.id === body.roundId);
  if (!round) throw new Error("Unknown round");
  return answerFor(round, body.guess);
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

export async function saveQuiz(body: QuizResultRequest): Promise<QuizResultResponse> {
  if (!live || !accountStore.get().signedIn) return { saved: false };
  try {
    return await call("/api/quiz/result", body);
  } catch {
    return { saved: false };
  }
}

export async function getSignals(): Promise<LoggedSignal[]> {
  if (live) return (await call<{ signals: LoggedSignal[] }>("/api/signals")).signals;
  return (await import("./mock/signals")).sampleSignals;
}

// Accounts. An account is optional and only saves progress.

export async function getSession(): Promise<SessionResponse> {
  if (!live) return { signedIn: false, signInMethods: ["email"] };
  const session = await call<SessionResponse>("/api/auth/session");
  accountStore.set({ signedIn: session.signedIn });
  return session;
}

/** False in mock mode, where there is nobody to send the email. */
export const signInIsOn = live;

export const sendCode = (email: string) => call("/api/auth/email/send-code", { email });

export const signInWithCode = (email: string, code: string, consents: Consents) => call("/api/auth/email/sign-in", { email, code, ...consents });

export async function googleUrl(returnTo: string, consents: Consents): Promise<string> {
  return (await call<{ url: string }>("/api/auth/google/start", { returnTo, ...consents })).url;
}

/** Phones are often shared, so leaving also clears this phone's copy. */
function forget() {
  accountStore.set({ signedIn: false });
  progressStore.set(emptyProgress);
  gameStore.set(emptyTotals);
}

export async function signOut() {
  await call("/api/auth/sign-out", {});
  forget();
}

export async function deleteAccount() {
  await call("/api/account/delete", { confirm: true });
  forget();
}
