import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { accounts, consents, entitlements, waitlist } from "@/db/schema";
import type { AccountExportResponse } from "@/lib/contracts";
import { getProgress } from "../progress";
import type { CurrentUser } from "../session";

/** Everything we hold about one person. */
export async function exportAccount(user: CurrentUser): Promise<AccountExportResponse> {
  const db = getDb();
  const [progress, linked, plans, waiting, given] = await Promise.all([
    getProgress(user.id),
    db.select({ provider: accounts.providerId }).from(accounts).where(eq(accounts.userId, user.id)),
    db.select().from(entitlements).where(eq(entitlements.userId, user.id)),
    db.select().from(waitlist).where(eq(waitlist.email, user.email)).orderBy(asc(waitlist.createdAt)),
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
    plans: plans.map((p) => ({
      plan: p.planKey,
      startsAt: p.startsAt.toISOString(),
      endsAt: p.endsAt?.toISOString() ?? null,
    })),
    waitlists: waiting.map((w) => ({ list: w.list, joinedAt: w.createdAt.toISOString() })),
    consents: given.map((c) => ({ kind: c.kind, version: c.version, givenAt: c.givenAt.toISOString() })),
    // Filled in by the next commit, together with the tables.
    journal: [],
    alerts: null,
    signalEmails: [],
    riskSettings: null,
  };
}
