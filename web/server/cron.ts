import { constantTimeEqual } from "better-auth/crypto";
import { env } from "./env";
import { clientIp, HttpError, json, route } from "./http";

/** A scheduled job. Whoever calls it must send CRON_SECRET, as Vercel does. */
export const cronRoute = (job: () => Promise<object>) =>
  route({ name: "cron", max: 30, windowSeconds: 60 }, async (req) => {
    const { CRON_SECRET } = env();
    if (!CRON_SECRET || !constantTimeEqual(req.headers.get("authorization") ?? "", `Bearer ${CRON_SECRET}`))
      throw new HttpError(404, "NOT_FOUND", "Not found.", {}, { kind: "access-refused", address: clientIp(req), detail: { door: "scheduled job" } });
    return json(await job());
  });
