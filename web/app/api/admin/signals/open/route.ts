import { adminForm } from "@/server/admin/form";
import { seeOther } from "@/server/html";
import { openForm } from "@/server/signals/input";
import { openSignal } from "@/server/signals/log";

export const POST = adminForm(openForm, async ({ symbol, direction, entry, stop, targets, reason }, admin) => {
  const { sequence } = await openSignal(admin.id, { symbol, direction, entry, stop, targets, reason });
  return seeOther(`/admin/signals#entry-${sequence}`);
});
