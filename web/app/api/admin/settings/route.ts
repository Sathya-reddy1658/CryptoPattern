import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { seeOther } from "@/server/html";
import { setSetting } from "@/server/settings";

const form = z.object({
  free_active_signals: z.string().regex(/^\d{1,3}$/, "use a whole number from 0 to 999").transform(Number),
});

export const POST = adminForm(form, async ({ free_active_signals }, admin) => {
  await setSetting(admin.id, "free_active_signals", free_active_signals);
  return seeOther("/admin/flags");
}, { freshCodeFor: "/admin/flags" });
