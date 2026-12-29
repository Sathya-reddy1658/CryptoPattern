import { desc } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { auditLog } from "@/db/schema";

/** Pass the transaction that makes the change, so an action and its record are saved together or not at all. */
export async function audit(
  db: Db,
  actor: string,
  action: string,
  detail: Record<string, string | number | boolean | null> = {},
) {
  await db.insert(auditLog).values({ actor, action, detail });
}

export function recentAudit(limit = 200) {
  return getDb().select().from(auditLog).orderBy(desc(auditLog.id)).limit(limit);
}
