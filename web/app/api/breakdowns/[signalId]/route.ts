import { z } from "zod";
import type { BreakdownResponse } from "@/lib/contracts";
import { getBreakdown } from "@/server/breakdowns/breakdowns";
import { HttpError, json, route } from "@/server/http";
import { getUser } from "@/server/session";
import { requireSignalsOn } from "@/server/signals/switch";
import { viewerFor } from "@/server/signals/view";

export const GET = route(
  { name: "breakdowns", max: 300, windowSeconds: 60 },
  async (req, ctx: { params: Promise<{ signalId: string }> }) => {
    await requireSignalsOn();
    const { signalId } = await ctx.params;
    const viewer = await viewerFor(await getUser(req.headers));
    const breakdown = z.uuid().safeParse(signalId).success ? await getBreakdown(signalId, viewer) : null;
    if (!breakdown) throw new HttpError(404, "NOT_FOUND", "This breakdown does not exist.");
    return json<BreakdownResponse>({ breakdown });
  },
);
