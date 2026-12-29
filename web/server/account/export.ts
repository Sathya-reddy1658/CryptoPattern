import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { accounts, consents, entitlements, gameRounds, quizResults } from "@/db/schema";
import type { AccountExportResponse } from "@/lib/contracts";
import { getTotals } from "../game";
import { getProgress } from "../progress";
import type { CurrentUser } from "../session";

/** Everything we hold about one person. */
export async function exportAccount(user: CurrentUser): Promise<AccountExportResponse> {
  const db = getDb();
  const [progress, quizzes, gameTotals, rounds, linked, plans, given] = await Promise.all([
    getProgress(user.id),
    db.select().from(quizResults).where(eq(quizResults.userId, user.id)).orderBy(asc(quizResults.createdAt)),
    getTotals(user.id),
    db.select().from(gameRounds).where(eq(gameRounds.userId, user.id)).orderBy(asc(gameRounds.createdAt)),
    db.select({ provider: accounts.providerId }).from(accounts).where(eq(accounts.userId, user.id)),
    db.select().from(entitlements).where(eq(entitlements.userId, user.id)),
    db.select().from(consents).where(eq(consents.userId, user.id)).orderBy(asc(consents.givenAt)),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    account: {
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      signInMethods: ["email", ...linked.map((l) => l.provider)],
    },
    progress,
    quizResults: quizzes.map((q) => ({
      quizId: q.quizId,
      outcome: q.outcome,
      answers: q.answers,
      createdAt: q.createdAt.toISOString(),
    })),
    gameTotals,
    gameRounds: rounds.map((r) => ({
      // The coin stays hidden while the round can still be played.
      symbol: r.answeredAt ? r.symbol : null,
      interval: r.interval,
      guess: r.guess,
      correct: r.correct,
      createdAt: r.createdAt.toISOString(),
    })),
    plans: plans.map((p) => ({
      plan: p.planKey,
      startsAt: p.startsAt.toISOString(),
      endsAt: p.endsAt?.toISOString() ?? null,
    })),
    consents: given.map((c) => ({ kind: c.kind, version: c.version, givenAt: c.givenAt.toISOString() })),
  };
}
