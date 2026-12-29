import { and, desc, eq, gt, isNull, lte, or } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { entitlements, users } from "@/db/schema";
import { audit } from "../audit";
import { HttpError } from "../http";

export const PRO = "pro";

const isActive = (now: Date) =>
  and(lte(entitlements.startsAt, now), or(isNull(entitlements.endsAt), gt(entitlements.endsAt, now)));

/** Everyone, signed in or not, has the free plan. The rest comes from the entitlements table. */
export async function activePlans(userId: string, now = new Date()): Promise<string[]> {
  const rows = await getDb()
    .select({ planKey: entitlements.planKey })
    .from(entitlements)
    .where(and(eq(entitlements.userId, userId), isActive(now)));
  return [...new Set(["free", ...rows.map((r) => r.planKey)])];
}

export const hasPro = async (userId: string) => (await activePlans(userId)).includes(PRO);

/** Ends whatever PRO time the person has left. Returns false if there was none. */
async function endCurrent(tx: Db, userId: string, now: Date): Promise<boolean> {
  const ended = await tx
    .update(entitlements)
    .set({ endsAt: now })
    .where(and(eq(entitlements.userId, userId), eq(entitlements.planKey, PRO), isActive(now)))
    .returning({ id: entitlements.id });
  return ended.length > 0;
}

/** Gives PRO by hand, from now. `days` null means no end date. Replaces any PRO time the person already has. */
export async function grantPro(actor: string, email: string, days: number | null) {
  await getDb().transaction(async (tx) => {
    const [user] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email)).for("update");
    if (!user) throw new HttpError(404, "NOT_FOUND", "No account has that email. The person must sign in on the website once first.");
    const now = new Date();
    const replaced = await endCurrent(tx, user.id, now);
    const endsAt = days === null ? null : new Date(now.getTime() + days * 86_400_000);
    await tx.insert(entitlements).values({ userId: user.id, planKey: PRO, source: "manual", startsAt: now, endsAt });
    await audit(tx, actor, "pro.grant", { userId: user.id, endsAt: endsAt?.toISOString() ?? null, replaced });
  });
}

export async function endPro(actor: string, userId: string) {
  await getDb().transaction(async (tx) => {
    if (!(await endCurrent(tx, userId, new Date())))
      throw new HttpError(409, "BAD_REQUEST", "This person does not have PRO right now.");
    await audit(tx, actor, "pro.end", { userId });
  });
}

/** Everyone who has PRO now, newest first. */
export function listPro() {
  return getDb()
    .select({ userId: users.id, email: users.email, startsAt: entitlements.startsAt, endsAt: entitlements.endsAt })
    .from(entitlements)
    .innerJoin(users, eq(users.id, entitlements.userId))
    .where(and(eq(entitlements.planKey, PRO), isActive(new Date())))
    .orderBy(desc(entitlements.startsAt));
}
