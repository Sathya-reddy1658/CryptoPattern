import { createHmac } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { env } from "./env";
import type { Limit } from "./http";

/** Counts in Postgres so the limit holds across all server instances. One atomic statement, so parallel requests cannot slip through. */
export async function hitRateLimit({ name, max, windowSeconds }: Limit, caller: string) {
  const key = createHmac("sha256", env().AUTH_SECRET).update(`rate-limit|${name}|${caller}`).digest("base64url");
  const freshExpiry = sql`now() + make_interval(secs => ${windowSeconds})`;
  const [row] = await getDb()
    .insert(rateLimits)
    .values({ key, count: 1, expiresAt: freshExpiry })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.expiresAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
        expiresAt: sql`case when ${rateLimits.expiresAt} <= now() then ${freshExpiry} else ${rateLimits.expiresAt} end`,
      },
    })
    .returning({
      count: rateLimits.count,
      retryAfter: sql<number>`greatest(1, ceil(extract(epoch from ${rateLimits.expiresAt} - now())))::int`,
    });
  return { allowed: row.count <= max, justPassed: row.count === max + 1, retryAfterSeconds: row.retryAfter };
}
