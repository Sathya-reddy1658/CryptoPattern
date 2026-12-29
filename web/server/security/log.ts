import { createHmac } from "node:crypto";
import { getDb } from "@/db/client";
import { securityEvents } from "@/db/schema";
import { env } from "../env";
import { hitRateLimit } from "../rate-limit";

export type SecurityEvent = "script-blocked";

/** The same person or address always gets the same code, so a pattern can be seen without knowing who it is. */
export const hidden = (what: "account" | "address", value: string) =>
  createHmac("sha256", env().AUTH_SECRET).update(`security|${what}|${value}`).digest("base64url").slice(0, 22);

/** Someone who floods the site must not fill the database too. */
const PER_DAY = 1000;

/** Saves what happened. A problem here never breaks the request it belongs to. */
export async function record(
  kind: SecurityEvent,
  { account, address, detail = {} }: { account?: string; address?: string; detail?: Record<string, string | number> } = {},
): Promise<void> {
  try {
    if (!(await hitRateLimit({ name: `security-${kind}`, max: PER_DAY, windowSeconds: 86_400 }, "all")).allowed) return;
    await getDb()
      .insert(securityEvents)
      .values({ kind, detail, account: account ? hidden("account", account) : null, address: address ? hidden("address", address) : null });
  } catch (error) {
    console.error("Security event not saved:", kind, error instanceof Error ? error.constructor.name : "unknown error");
  }
}
