import { createHmac } from "node:crypto";
import { constantTimeEqual } from "better-auth/crypto";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { alertSettings } from "@/db/schema";
import type { AlertSettings } from "@/lib/contracts";
import { env } from "../env";

const tokenFor = (userId: string) => createHmac("sha256", env().AUTH_SECRET).update(`alerts-off|${userId}`).digest("base64url");

/** Works without signing in, for as long as the account exists. It can only turn emails off. */
export const offPath = (userId: string) => `/api/alerts/off?id=${encodeURIComponent(userId)}&token=${tokenFor(userId)}`;
export const isOffToken = (userId: string, token: string) => constantTimeEqual(tokenFor(userId), token);

/** Null when the person never chose. */
export async function getAlerts(userId: string): Promise<AlertSettings | null> {
  const [row] = await getDb().select().from(alertSettings).where(eq(alertSettings.userId, userId));
  return row ? { signalEmails: row.signalEmails, locale: row.locale } : null;
}

export async function saveAlerts(userId: string, { signalEmails, locale }: AlertSettings) {
  const now = new Date();
  await getDb()
    .insert(alertSettings)
    .values({ userId, signalEmails, locale, enabledAt: signalEmails ? now : null })
    .onConflictDoUpdate({
      target: alertSettings.userId,
      set: {
        signalEmails,
        locale,
        // Saving again while on keeps the first moment, so an event just before is still sent.
        enabledAt: sql`case when ${signalEmails} and not ${alertSettings.signalEmails} then ${now.toISOString()}::timestamptz else ${alertSettings.enabledAt} end`,
      },
    });
}

export async function turnOffAlerts(userId: string) {
  await getDb().update(alertSettings).set({ signalEmails: false }).where(eq(alertSettings.userId, userId));
}
