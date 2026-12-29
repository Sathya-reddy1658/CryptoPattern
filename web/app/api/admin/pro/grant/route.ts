import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { grantPro } from "@/server/billing/entitlements";
import { seeOther } from "@/server/html";
import { emailField } from "@/server/sign-in";

const form = z.object({
  email: emailField,
  days: z.enum(["30", "90", "365", "forever"]).transform((v) => (v === "forever" ? null : Number(v))),
});

export const POST = adminForm(form, async ({ email, days }, admin) => {
  await grantPro(admin.id, email, days);
  return seeOther("/admin/pro");
}, { freshCodeFor: "/admin/pro" });
