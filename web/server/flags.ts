import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { featureFlags } from "@/db/schema";
import { audit } from "./audit";
import { isLocal } from "./local";

/** Every switch the code knows. */
export const FLAGS = {
  assistant:
    "The AI assistant on public pages. Until you change it, it is on for local work and off on the live site. Without a key, or after the daily spending stop, it only searches the lessons.",
  public_signals: "Shows signals and results to visitors. Until you change it, it is on for local work and off on the live site.",
} as const;
export type Flag = keyof typeof FLAGS;

/** A switch nobody has touched follows the default: on for local work only. */
export async function isEnabled(key: Flag): Promise<boolean> {
  const [flag] = await getDb().select({ enabled: featureFlags.enabled }).from(featureFlags).where(eq(featureFlags.key, key));
  return flag?.enabled ?? isLocal();
}

export async function listFlags() {
  const rows = await getDb().select().from(featureFlags).orderBy(asc(featureFlags.key));
  return (Object.keys(FLAGS) as Flag[]).map((key) => {
    const row = rows.find((r) => r.key === key);
    return { key, description: FLAGS[key], enabled: row?.enabled ?? isLocal(), updatedAt: row?.updatedAt ?? null };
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
