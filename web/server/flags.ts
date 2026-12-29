import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { featureFlags } from "@/db/schema";
import { audit } from "./audit";

/** Every flag the code knows. All are off unless switched on in the admin panel. */
export const FLAGS = {
  public_signals: "Shares the signal log publicly. Keep off until a lawyer has cleared it. This is one of two switches: it opens the data at /api/signals, and the public page also needs FEATURE_PUBLIC_SIGNALS=true in the hosting settings, followed by a new build. Turning this one off hides the calls straight away.",
} as const;
export type Flag = keyof typeof FLAGS;

export async function isEnabled(key: Flag): Promise<boolean> {
  const [flag] = await getDb().select({ enabled: featureFlags.enabled }).from(featureFlags).where(eq(featureFlags.key, key));
  return flag?.enabled === true;
}

export async function listFlags() {
  const rows = await getDb().select().from(featureFlags).orderBy(asc(featureFlags.key));
  return (Object.keys(FLAGS) as Flag[]).map((key) => {
    const row = rows.find((r) => r.key === key);
    return { key, description: FLAGS[key], enabled: row?.enabled === true, updatedAt: row?.updatedAt ?? null };
  });
}

export async function setFlag(actor: string, key: Flag, enabled: boolean) {
  await getDb().transaction(async (tx) => {
    const updatedAt = new Date();
    await tx
      .insert(featureFlags)
      .values({ key, enabled, updatedAt })
      .onConflictDoUpdate({ target: featureFlags.key, set: { enabled, updatedAt } });
    await audit(tx, actor, "flag.set", { key, enabled });
  });
}
