import { createHmac } from "node:crypto";
import { constantTimeEqual } from "better-auth/crypto";
import { asc, count, eq } from "drizzle-orm";
import { brand } from "@/config/brand";
import { getDb } from "@/db/client";
import { waitlist } from "@/db/schema";
import type { Locale, WaitlistName } from "@/lib/contracts";
import { audit } from "./audit";
import { sendEmail } from "./email";
import { env } from "./env";

/** Version of "Email me about this. I am 18 or older." */
const CONSENT_VERSION = "2026-12";
export const LIST_NAMES: Record<WaitlistName, string> = { pro: "PRO", app: "the mobile app" };

const tokenFor = (id: string) => createHmac("sha256", env().AUTH_SECRET).update(`waitlist|${id}`).digest("base64url");

export const removalPath = (id: string) => `/api/waitlist/remove?id=${id}&token=${tokenFor(id)}`;

/** Returns the email to send, or null if the address was already on the list. */
export async function joinWaitlist(email: string, list: WaitlistName, locale: Locale) {
  const [row] = await getDb()
    .insert(waitlist)
    .values({ email, list, locale, consentVersion: CONSENT_VERSION })
    .onConflictDoNothing()
    .returning({ id: waitlist.id });
  if (!row) return null;
  const link = env().SITE_URL + removalPath(row.id);
  return () =>
    sendEmail({
      to: email,
      subject: `You are on the ${brand.name} waiting list`,
      text: `We will email you once ${LIST_NAMES[list]} is ready.\n\nNot you, or changed your mind? Remove this email here:\n${link}`,
      // Lets email apps show their own "Unsubscribe" button.
      headers: { "List-Unsubscribe": `<${link}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
}

export const isRemovalToken = (id: string, token: string) => constantTimeEqual(tokenFor(id), token);

export async function leaveWaitlist(id: string) {
  await getDb().delete(waitlist).where(eq(waitlist.id, id));
}

export async function waitlistCounts(): Promise<Record<WaitlistName, number>> {
  const rows = await getDb().select({ list: waitlist.list, total: count() }).from(waitlist).groupBy(waitlist.list);
  const of = (list: WaitlistName) => rows.find((r) => r.list === list)?.total ?? 0;
  return { pro: of("pro"), app: of("app") };
}

/** A spreadsheet would run a cell that starts with one of these as a formula, so it is made plain text. */
const cell = (text: string) => `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;

/** Everyone on the lists, with each person's removal link: put it in any email you send them. */
export async function exportWaitlist(actor: string): Promise<string> {
  const rows = await getDb().select().from(waitlist).orderBy(asc(waitlist.createdAt));
  await audit(getDb(), actor, "waitlist.export", { rows: rows.length });
  return [
    ["email", "list", "language", "joined", "consent_version", "removal_link"],
    ...rows.map((r) => [r.email, r.list, r.locale, r.createdAt.toISOString(), r.consentVersion, env().SITE_URL + removalPath(r.id)]),
  ]
    .map((line) => line.map(cell).join(","))
    .join("\r\n");
}
