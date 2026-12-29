import { adminForm } from "@/server/admin/form";
import { withPriceWarning } from "@/server/admin/price-warning";
import { seeOther } from "@/server/html";
import { openForm } from "@/server/signals/input";
import { openSignal } from "@/server/signals/log";

export const POST = adminForm(openForm, ({ symbol, direction, entry, stop, targets, reason, acceptFar }, admin) =>
  withPriceWarning(
    "/api/admin/signals/open",
    { symbol, direction, entry, stop, targets: targets.join(","), reason },
    async () => {
      const call = { symbol, direction, entry, stop, targets, reason };
      const { sequence } = await openSignal(admin.id, call, acceptFar === "yes");
      return seeOther(`/admin/signals#entry-${sequence}`);
    },
  ),
);
