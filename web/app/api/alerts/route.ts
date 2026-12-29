import { z } from "zod";
import type { AlertSettings, AlertSettingsResponse } from "@/lib/contracts";
import { getAlerts, saveAlerts } from "@/server/alerts/settings";
import { proRequired } from "@/server/billing/access";
import { hasPro } from "@/server/billing/entitlements";
import { enforceLimit, json, readJson, route } from "@/server/http";
import { requireUser } from "@/server/session";

const body: z.ZodType<AlertSettings> = z.object({ signalEmails: z.boolean(), locale: z.enum(["en", "hinglish"]) });

async function answer(userId: string, available: boolean) {
  const saved = await getAlerts(userId);
  return json<AlertSettingsResponse>({ ...(saved ?? { signalEmails: false, locale: "en" }), available });
}

export const GET = route({ name: "alerts-read", max: 600, windowSeconds: 60 }, async (req) => {
  const user = await requireUser(req.headers);
  return answer(user.id, await hasPro(user.id));
});

/** Admins need PRO too: emails go only to accounts with PRO. */
export const POST = route({ name: "alerts-write-ip", max: 300, windowSeconds: 60 }, async (req) => {
  const user = await requireUser(req.headers);
  await enforceLimit({ name: "alerts-write", max: 30, windowSeconds: 60 }, `user:${user.id}`);
  const wanted = await readJson(req, body);
  const available = await hasPro(user.id);
  if (wanted.signalEmails && !available) throw proRequired();
  await saveAlerts(user.id, wanted);
  return answer(user.id, available);
});
