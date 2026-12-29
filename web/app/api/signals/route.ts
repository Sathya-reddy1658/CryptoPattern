import type { SignalsResponse } from "@/lib/contracts";
import { isEnabled } from "@/server/flags";
import { HttpError, json, route } from "@/server/http";
import { readLog, toSignals } from "@/server/signals/log";

/** Looks like a page that does not exist until the owner switches the flag on. */
export const GET = route({ name: "signals", max: 120, windowSeconds: 60 }, async () => {
  if (!(await isEnabled("public_signals"))) throw new HttpError(404, "NOT_FOUND", "Not found.");
  return json<SignalsResponse>({ signals: toSignals(await readLog()) });
});
