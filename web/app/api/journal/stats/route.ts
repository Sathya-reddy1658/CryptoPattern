import { z } from "zod";
import type { JournalStatsResponse } from "@/lib/contracts";
import { requirePro } from "@/server/billing/access";
import { json, parse, route } from "@/server/http";
import { paperParam } from "@/server/journal/input";
import { journalStats } from "@/server/journal/journal";

const query = z.object({ paper: paperParam.optional() });

export const GET = route({ name: "journal-stats", max: 120, windowSeconds: 60 }, async (req) => {
  const user = await requirePro(req.headers);
  const { paper = false } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  return json<JournalStatsResponse>(await journalStats(user.id, paper));
});
