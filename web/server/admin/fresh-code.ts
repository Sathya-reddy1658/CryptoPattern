import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db/client";
import { adminSessions } from "@/db/schema";
import { htmlPage } from "../html";
import type { CurrentUser } from "../session";
import { VERIFIED_HOURS } from "./mfa";

/*
 * Giving PRO, downloading the waiting list and changing settings need a code from the last hour, not only from today.
 * So a computer left open, or a stolen session, is not enough.
 */

export const FRESH_CODE_PAGES = ["/admin/flags", "/admin/pro", "/admin/waitlist"] as const;
export type FreshCodePage = (typeof FRESH_CODE_PAGES)[number];
const FRESH_HOURS = 1;

export async function hasFreshCode(admin: CurrentUser, now = Date.now()): Promise<boolean> {
  // A session is good for VERIFIED_HOURS after its last code, so the time left says when that code was.
  const expiresAfter = new Date(now + (VERIFIED_HOURS - FRESH_HOURS) * 3_600_000);
  const rows = await getDb()
    .select({ id: adminSessions.sessionId })
    .from(adminSessions)
    .where(and(eq(adminSessions.sessionId, admin.sessionId), gt(adminSessions.expiresAt, expiresAfter)));
  return rows.length > 0;
}

export const askForFreshCode = (page: FreshCodePage) =>
  htmlPage(
    "Enter a new code",
    `<p>Nothing was changed. This needs a code from the last hour.</p>
<form method="post" action="/api/admin/auth/mfa"><input type="hidden" name="next" value="${page}"><label>Code from your authenticator app <input name="code" required autocomplete="one-time-code"></label><button>Continue</button></form>
<p>Then do it once more.</p>`,
    403,
  );
