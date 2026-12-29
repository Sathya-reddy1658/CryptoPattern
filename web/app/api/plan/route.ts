import { plan } from "@/config/plan";
import type { PlanResponse } from "@/lib/contracts";
import { json, route } from "@/server/http";
import { getSetting } from "@/server/settings";

export const GET = route({ name: "plan", max: 600, windowSeconds: 60 }, async () => {
  const { currency, monthly, yearly, freeJournalTrades, freeBreakdowns } = plan;
  const yearlySaving = monthly * 12 - yearly;
  return json<PlanResponse>({
    price: { currency, monthly, yearly, yearlySaving, yearlySavingRate: yearlySaving / (monthly * 12) },
    paymentsOpen: false,
    free: { journalTrades: freeJournalTrades, openSignals: await getSetting("free_active_signals"), breakdowns: freeBreakdowns },
  });
});
