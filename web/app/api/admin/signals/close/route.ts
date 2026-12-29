import { adminForm } from "@/server/admin/form";
import { seeOther } from "@/server/html";
import { closeForm, percentToFraction } from "@/server/signals/input";
import { closeSignal } from "@/server/signals/log";

export const POST = adminForm(closeForm, async ({ signalId, exit, feesPercent, note }, admin) => {
  const { sequence } = await closeSignal(admin.id, signalId, { exit, feesRate: percentToFraction(feesPercent), note });
  return seeOther(`/admin/signals#entry-${sequence}`);
});
