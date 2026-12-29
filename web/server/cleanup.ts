import { and, isNull, lt, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { adminSessions, deletionTokens, gameRounds, rateLimits, sessions, verifications } from "@/db/schema";

/** Daily job: removes data that is no longer needed. */
export async function cleanUp() {
  const db = getDb();
  const now = sql`now()`;
  const removed = await Promise.all([
    db.delete(sessions).where(lt(sessions.expiresAt, now)),
    db.delete(adminSessions).where(lt(adminSessions.expiresAt, now)),
    db.delete(verifications).where(lt(verifications.expiresAt, now)),
    db.delete(deletionTokens).where(lt(deletionTokens.expiresAt, now)),
    db.delete(rateLimits).where(lt(rateLimits.expiresAt, now)),
    db.delete(gameRounds).where(and(isNull(gameRounds.userId), lt(gameRounds.createdAt, sql`now() - interval '7 days'`))),
    // A saved round that was never answered holds nothing useful.
    db.delete(gameRounds).where(and(isNull(gameRounds.answeredAt), lt(gameRounds.createdAt, sql`now() - interval '7 days'`))),
  ]);
  return { removed: removed.reduce((sum, r) => sum + (r.rowCount ?? 0), 0) };
}
