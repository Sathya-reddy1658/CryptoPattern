import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { ASSISTANT_NOTICE_VERSION } from "@/config/assistant";
import { getDb } from "@/db/client";
import { consents } from "@/db/schema";
import { env } from "../env";
import { HttpError } from "../http";
import type { CurrentUser } from "../session";
import { guestSubject, userSubject } from "./usage";

/*
 * Nobody can ask before they were told that questions go to Anthropic and confirmed that they are 18 or older.
 * With an account, both are kept in the account. A guest gets one signed cookie, and no cookie before saying yes.
 */

const NOTICE = "assistant_notice";
/** The same one sign-up saves. */
const AGE = "age_18_plus";
const secure = () => env().SITE_URL.startsWith("https://");
/** A "__Host-" cookie must be for the whole site. */
const cookieName = () => (secure() ? "__Host-cp_guest" : "cp_guest");
const DAYS = 30;

const sign = (id: string) => createHmac("sha256", env().AUTH_SECRET).update(`assistant-guest|${ASSISTANT_NOTICE_VERSION}|${id}`).digest("base64url");

/** The random id of a guest who said yes to this version. Null for everyone else. */
function guestId(headers: Headers): string | null {
  const [, id, given] = new RegExp(`(?:^|;\\s*)${cookieName()}=([\\w-]{22})\\.([\\w-]{43})(?:;|$)`).exec(headers.get("cookie") ?? "") ?? [];
  return id && timingSafeEqual(Buffer.from(given), Buffer.from(sign(id))) ? id : null;
}

export interface Consent {
  /** Who questions are counted for. Null while a guest has not said yes. */
  subject: string | null;
  accepted: boolean;
  ageKnown: boolean;
}

export async function consentOf(headers: Headers, user: CurrentUser | null): Promise<Consent> {
  if (!user) {
    const id = guestId(headers);
    return { subject: id && guestSubject(id), accepted: id !== null, ageKnown: id !== null };
  }
  const rows = await getDb()
    .select({ kind: consents.kind, version: consents.version })
    .from(consents)
    .where(and(eq(consents.userId, user.id), inArray(consents.kind, [NOTICE, AGE])));
  const ageKnown = rows.some((r) => r.kind === AGE);
  const accepted = ageKnown && rows.some((r) => r.kind === NOTICE && r.version === ASSISTANT_NOTICE_VERSION);
  return { subject: userSubject(user.id), accepted, ageKnown };
}

/** Returns the cookie for a guest. */
export async function giveConsent(headers: Headers, user: CurrentUser | null, { ageConfirmed }: { ageConfirmed: boolean }): Promise<string | null> {
  const { ageKnown } = await consentOf(headers, user);
  if (!ageKnown && !ageConfirmed) throw new HttpError(403, "CONSENT_REQUIRED", "Please confirm that you are 18 or older.");
  if (user) {
    const kinds = ageKnown ? [NOTICE] : [NOTICE, AGE];
    await getDb()
      .insert(consents)
      .values(kinds.map((kind) => ({ userId: user.id, kind, version: ASSISTANT_NOTICE_VERSION })))
      .onConflictDoNothing();
    return null;
  }
  const id = guestId(headers) ?? randomBytes(16).toString("base64url");
  return `${cookieName()}=${id}.${sign(id)}; Path=${secure() ? "/" : "/api/assistant"}; Max-Age=${DAYS * 86_400}; HttpOnly; SameSite=Lax${secure() ? "; Secure" : ""}`;
}
