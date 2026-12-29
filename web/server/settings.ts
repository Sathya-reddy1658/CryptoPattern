import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { settings } from "@/db/schema";
import { audit } from "./audit";

const DEFAULTS = {
  /** Open signals (waiting or running) that visitors without PRO see in full. */
  free_active_signals: 2,
};
export type Setting = keyof typeof DEFAULTS;

export async function getSetting(key: Setting): Promise<number> {
  const [row] = await getDb().select({ value: settings.value }).from(settings).where(eq(settings.key, key));
  return row?.value ?? DEFAULTS[key];
}

export async function setSetting(actor: string, key: Setting, value: number) {
  await getDb().transaction(async (tx) => {
    await tx.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
    await audit(tx, actor, "setting.set", { key, value });
  });
}
