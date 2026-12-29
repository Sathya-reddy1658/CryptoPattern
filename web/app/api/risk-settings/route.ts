import { z } from "zod";
import type { RiskSettingsRequest, RiskSettingsResponse } from "@/lib/contracts";
import { hasProAccess, proRequired } from "@/server/billing/access";
import { enforceLimit, json, readJson, route } from "@/server/http";
import { getRiskSettings, saveRiskSettings } from "@/server/risk-settings";
import { requireUser } from "@/server/session";

const body: z.ZodType<RiskSettingsRequest> = z.object({
  settings: z
    .object({
      accountSize: z.number().positive().max(1e12),
      riskPerTrade: z.number().positive().max(1),
      feesRate: z.number().nonnegative().max(0.1),
      leverage: z.int().min(1).max(200),
    })
    .nullable(),
});

const answer = async (userId: string, available: boolean) =>
  json<RiskSettingsResponse>({ available, settings: available ? await getRiskSettings(userId) : null });

export const GET = route({ name: "risk-read", max: 600, windowSeconds: 60 }, async (req) => {
  const user = await requireUser(req.headers);
  return answer(user.id, await hasProAccess(user));
});

export const POST = route({ name: "risk-write-ip", max: 300, windowSeconds: 60 }, async (req) => {
  const user = await requireUser(req.headers);
  await enforceLimit({ name: "risk-write", max: 30, windowSeconds: 60 }, `user:${user.id}`);
  const { settings } = await readJson(req, body);
  const available = await hasProAccess(user);
  if (settings && !available) throw proRequired();
  await saveRiskSettings(user.id, settings);
  return answer(user.id, available);
});
