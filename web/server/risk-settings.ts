import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { riskSettings } from "@/db/schema";
import type { RiskSettings } from "@/lib/contracts";

export async function getRiskSettings(userId: string): Promise<RiskSettings | null> {
  const [row] = await getDb().select().from(riskSettings).where(eq(riskSettings.userId, userId));
  if (!row) return null;
  const { accountSize, riskPerTrade, feesRate, leverage } = row;
  return { accountSize, riskPerTrade, feesRate, leverage };
}

export async function saveRiskSettings(userId: string, settings: RiskSettings | null) {
  if (settings === null) return void (await getDb().delete(riskSettings).where(eq(riskSettings.userId, userId)));
  await getDb().insert(riskSettings).values({ userId, ...settings }).onConflictDoUpdate({ target: riskSettings.userId, set: settings });
}
