import { lt, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { adminSessions, assistantUsage, deletionTokens, rateLimits, securityEvents, sessions, signalEmails, verifications } from "@/db/schema";
import { indiaDate } from "./streak";

/** Daily job: removes data that is no longer needed. */
export async function cleanUp() {
  const db = getDb();
  const now = sql`now()`;
  const removed = await Promise.all([
    db.delete(sessions).where(lt(sessions.expiresAt, now)),
    db.delete(adminSessions).where(lt(adminSessions.expiresAt, now)),
    db.delete(verifications).where(lt(verifications.expiresAt, now)),
    db.delete(deletionTokens).where(lt(deletionTokens.expiresAt, now)),
    db.delete(assistantUsage).where(lt(assistantUsage.day, indiaDate(new Date()))),
    db.delete(rateLimits).where(lt(rateLimits.expiresAt, now)),
    db.delete(signalEmails).where(lt(signalEmails.claimedAt, sql`now() - interval '30 days'`)),
    // CERT-In asks for 180 days and the privacy rules for a year.
    db.delete(securityEvents).where(lt(securityEvents.at, sql`now() - interval '365 days'`)),
  ]);
  return { removed: removed.reduce((sum, r) => sum + (r.rowCount ?? 0), 0) };
}
