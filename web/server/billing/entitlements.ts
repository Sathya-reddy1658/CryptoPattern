import { and, eq, gt, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/db/client";
import { entitlements } from "@/db/schema";

/** Everyone, signed in or not, has the free plan. The rest comes from the entitlements table. */
export async function activePlans(userId: string, now = new Date()): Promise<string[]> {
  const rows = await getDb()
    .select({ planKey: entitlements.planKey })
    .from(entitlements)
    .where(
      and(
        eq(entitlements.userId, userId),
        lte(entitlements.startsAt, now),
        or(isNull(entitlements.endsAt), gt(entitlements.endsAt, now)),
      ),
    );
  return [...new Set(["free", ...rows.map((r) => r.planKey)])];
}
