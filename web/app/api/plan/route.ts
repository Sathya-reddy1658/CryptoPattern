import { plan } from "@/config/plan";
import type { PlanResponse } from "@/lib/contracts";
import { json, route } from "@/server/http";
import { getSetting } from "@/server/settings";

export const GET = route({ name: "plan", max: 600, windowSeconds: 60 }, async () => {
  const { currency, monthly, yearly, freeJournalTrades, freeBreakdowns, paperJournalTrades, assistant } = plan;
  const yearlySaving = monthly * 12 - yearly;
  return json<PlanResponse>({
    price: { currency, monthly, yearly, yearlySaving, yearlySavingRate: yearlySaving / (monthly * 12) },
    paymentsOpen: false,
    free: {
      journalTrades: freeJournalTrades,
      paperJournalTrades,
      openSignals: await getSetting("free_active_signals"),
      breakdowns: freeBreakdowns,
    },
    assistant,
  });
});
