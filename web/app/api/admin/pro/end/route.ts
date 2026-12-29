import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { endPro } from "@/server/billing/entitlements";
import { seeOther } from "@/server/html";

export const POST = adminForm(z.object({ userId: z.string().min(1).max(100) }), async ({ userId }, admin) => {
  await endPro(admin.id, userId);
  return seeOther("/admin/pro");
});
