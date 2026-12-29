import { z } from "zod";
import type { WeeklyReviewResponse } from "@/lib/contracts";
import { requirePro } from "@/server/billing/access";
import { json, parse, route } from "@/server/http";
import { weeklyReview } from "@/server/journal/weekly-review";

const query = z.object({ week: z.iso.date().optional() });

export const GET = route({ name: "journal-week", max: 120, windowSeconds: 60 }, async (req) => {
  const user = await requirePro(req.headers);
  const { week } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  return json<WeeklyReviewResponse>(await weeklyReview(user.id, week));
});
