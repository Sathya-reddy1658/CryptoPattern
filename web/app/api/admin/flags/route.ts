import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { FLAGS, setFlag, type Flag } from "@/server/flags";
import { seeOther } from "@/server/html";

const form = z
  .object({
    key: z.enum(Object.keys(FLAGS) as [Flag]),
    enabled: z.enum(["true", "false"]).transform((v) => v === "true"),
    confirm: z.string().default(""),
  })
  .refine((f) => !f.enabled || f.confirm === f.key, "to switch a flag on, type its name in the box");

export const POST = adminForm(form, async ({ key, enabled }, admin) => {
  await setFlag(admin.id, key, enabled);
  return seeOther("/admin/flags");
}, { freshCodeFor: "/admin/flags" });
