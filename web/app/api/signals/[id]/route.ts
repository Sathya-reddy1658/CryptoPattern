import { z } from "zod";
import type { SignalResponse } from "@/lib/contracts";
import { HttpError, json, route } from "@/server/http";
import { getUser } from "@/server/session";
import { requireSignalsOn } from "@/server/signals/switch";
import { keepFresh, lastChecked } from "@/server/signals/tracker";
import { getSignal, viewerFor } from "@/server/signals/view";

export const GET = route({ name: "signals", max: 300, windowSeconds: 60 }, async (req, ctx: { params: Promise<{ id: string }> }) => {
  await requireSignalsOn();
  const { id } = await ctx.params;
  const viewer = await viewerFor(await getUser(req.headers));
  await keepFresh();
  const checkedAt = await lastChecked();
  const signal = z.uuid().safeParse(id).success ? await getSignal(id, viewer) : null;
  if (!signal) throw new HttpError(404, "NOT_FOUND", "This signal does not exist.");
  return json<SignalResponse>({ signal, checkedAt: checkedAt?.toISOString() ?? null });
});
