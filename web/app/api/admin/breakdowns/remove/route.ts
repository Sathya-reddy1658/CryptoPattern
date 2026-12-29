import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { removeBreakdown } from "@/server/breakdowns/breakdowns";
import { seeOther } from "@/server/html";

const form = z.object({ signalId: z.uuid(), confirm: z.literal("yes", "tick the box first") });

export const POST = adminForm(form, async ({ signalId }, admin) => {
  await removeBreakdown(admin.id, signalId);
  return seeOther("/admin/breakdowns");
});
