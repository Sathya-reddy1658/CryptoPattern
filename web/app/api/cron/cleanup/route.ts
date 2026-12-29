import { constantTimeEqual } from "better-auth/crypto";
import { cleanUp } from "@/server/cleanup";
import { env } from "@/server/env";
import { HttpError, json, route } from "@/server/http";

/** Vercel calls this once a day (vercel.json) and sends CRON_SECRET. */
export const GET = route({ name: "cron", max: 30, windowSeconds: 60 }, async (req) => {
  const { CRON_SECRET } = env();
  if (!CRON_SECRET || !constantTimeEqual(req.headers.get("authorization") ?? "", `Bearer ${CRON_SECRET}`))
    throw new HttpError(404, "NOT_FOUND", "Not found.");
  return json(await cleanUp());
});
