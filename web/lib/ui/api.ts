"use client";

import type {
  GameAnswerRequest,
  GameAnswerResponse,
  GameRoundResponse,
  ProgressResponse,
  ProgressUpdateRequest,
  QuizResultRequest,
  QuizResultResponse,
  SignalsResponse,
} from "@/lib/contracts";
import { answerFor, roundFrom, type MockRound } from "./mock/rounds";
import { indiaDate, recordLearningDay } from "./progress";
import { progressStore } from "./store";

/**
 * The only file that talks to the backend.
 * Mock mode is the default. Set NEXT_PUBLIC_API_MODE=live once the backend is merged.
 */
const live = process.env.NEXT_PUBLIC_API_MODE === "live";

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return res.json();
}

let mockRounds: Promise<MockRound[]> | null = null;
const seen = new Set<string>();
const loadRounds = () =>
  (mockRounds ??= call<MockRound[]>("/mock/rounds.json").catch((e) => {
    mockRounds = null; // let the next tap try again
    throw e;
  }));

export async function getRound(): Promise<GameRoundResponse> {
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

export async function postAnswer(body: GameAnswerRequest): Promise<GameAnswerResponse> {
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
  if (live) {
    try {
      const saved = await call<ProgressResponse>("/api/progress", body);
      progressStore.set(saved);
      return saved;
    } catch {
      // Signed out or offline: the copy on this phone still counts.
    }
  }
  return next;
}

/** Pulls saved progress for a signed-in learner. Signed out, the phone's own copy is used. */
export async function refreshProgress(): Promise<void> {
  if (!live) return;
  try {
    progressStore.set(await call<ProgressResponse>("/api/progress"));
  } catch {
    // Signed out or offline.
  }
}

export async function saveQuiz(body: QuizResultRequest): Promise<QuizResultResponse> {
  if (!live) return { saved: false };
  try {
    return await call("/api/quiz/result", body);
  } catch {
    return { saved: false };
  }
}

export async function getSignals(): Promise<SignalsResponse> {
  if (live) return call("/api/signals");
  return (await import("./mock/signals")).sampleSignals;
}
