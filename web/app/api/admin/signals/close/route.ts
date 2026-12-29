import { adminForm } from "@/server/admin/form";
import { withPriceWarning } from "@/server/admin/price-warning";
import { seeOther } from "@/server/html";
import { closeForm, percentToFraction } from "@/server/signals/input";
import { closeSignal } from "@/server/signals/log";

export const POST = adminForm(closeForm, ({ signalId, exit, feesPercent, note, acceptFar }, admin) =>
  withPriceWarning("/api/admin/signals/close", { signalId, exit, feesPercent, note }, async () => {
    const close = { exit, feesRate: percentToFraction(feesPercent), note };
    const { sequence } = await closeSignal(admin.id, signalId, close, acceptFar === "yes");
    return seeOther(`/admin/signals#entry-${sequence}`);
  }),
);
