import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { accounts, consents, entitlements, signalEmails, signalLog, waitlist } from "@/db/schema";
import type { AccountExportResponse } from "@/lib/contracts";
import { getAlerts } from "../alerts/settings";
import { usedToday, userSubject } from "../assistant/usage";
import { allTrades } from "../journal/journal";
import { exportPaper } from "../paper/store";
import { getProgress } from "../progress";
import { getRiskSettings } from "../risk-settings";
import type { CurrentUser } from "../session";

/** The account data of one person. Not in it: the scrambled lines in the security log, and the admin record. */
export async function exportAccount(user: CurrentUser): Promise<AccountExportResponse> {
  const db = getDb();
  const [progress, linked, plans, waiting, given, journal, alerts, emails, risk, questionsToday, paperTrading] = await Promise.all([
    getProgress(user.id),
    db.select({ provider: accounts.providerId }).from(accounts).where(eq(accounts.userId, user.id)),
    db.select().from(entitlements).where(eq(entitlements.userId, user.id)),
    db.select().from(waitlist).where(eq(waitlist.email, user.email)).orderBy(asc(waitlist.createdAt)),
    db.select().from(consents).where(eq(consents.userId, user.id)).orderBy(asc(consents.givenAt)),
    allTrades(user.id),
    getAlerts(user.id),
    db
      .select({ signalId: signalLog.signalId, event: signalLog.kind, sentAt: signalEmails.sentAt })
      .from(signalEmails)
      .innerJoin(signalLog, eq(signalLog.sequence, signalEmails.sequence))
      .where(eq(signalEmails.userId, user.id))
      .orderBy(asc(signalEmails.sequence)),
    getRiskSettings(user.id),
    usedToday(userSubject(user.id)),
    exportPaper(user.id),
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
    journal,
    alerts,
    signalEmails: emails.map((e) => ({ signalId: e.signalId, event: e.event, sentAt: e.sentAt?.toISOString() ?? null })),
    riskSettings: risk,
    paperTrading,
    assistantQuestionsToday: questionsToday,
  };
}
