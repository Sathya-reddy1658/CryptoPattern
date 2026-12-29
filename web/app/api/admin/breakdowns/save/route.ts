import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { saveBreakdown } from "@/server/breakdowns/breakdowns";
import { seeOther } from "@/server/html";

const text = (max: number) => z.string().trim().min(3, "write a few words").max(max);
const form = z.object({
  signalId: z.uuid(),
  title: text(120),
  plan: text(3000),
  whatHappened: text(3000),
  takeaway: text(3000),
  lessonSlug: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "use the lesson's page name, for example breakouts-and-retests")
    .default("")
    .transform((v) => v || null),
});

export const POST = adminForm(form, async ({ signalId, ...input }, admin) => {
  await saveBreakdown(admin.id, signalId, input);
  return seeOther("/admin/breakdowns");
});
