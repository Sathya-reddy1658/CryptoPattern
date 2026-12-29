import { waitUntil } from "@vercel/functions";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { alertSettings, entitlements, signalEmails, signalLog, signals, users } from "@/db/schema";
import type { Locale } from "@/lib/contracts";
import { PRO } from "../billing/entitlements";
import { sendEmail } from "../email";
import { env } from "../env";
import { isEnabled } from "../flags";
import { readEntries } from "../signals/log";
import { signalMessage } from "./message";
import { offPath } from "./settings";

/*
 * One email per person and signal event. Each is claimed in the database before it is sent, so two runs at once
 * cannot both send it. If sending fails, it is tried again after RETRY_MINUTES, up to MAX_ATTEMPTS times.
 */
const BATCH = 20;
const RETRY_MINUTES = 10;
const MAX_ATTEMPTS = 5;
/** Older news is not worth an email. Must not be more than 24: the email company forgets our repeat keys after that. */
const MAX_AGE_HOURS = 23;

interface Claim extends Record<string, unknown> {
  user_id: string;
  sequence: number;
}

/** Decides who gets what at this moment: PRO now, emails on, turned on before the event, a real signal. */
async function claim(): Promise<Claim[]> {
  const { rows } = await getDb().execute<Claim>(sql`
    insert into ${signalEmails} (user_id, sequence, attempts, claimed_at)
    select a.user_id, l.sequence, 1, now()
    from ${signalLog} l
    join ${signals} s on s.id = l.signal_id and not s.example
    join ${alertSettings} a on a.signal_emails and a.enabled_at <= l.created_at
    left join ${signalEmails} d on d.user_id = a.user_id and d.sequence = l.sequence
    where l.kind <> 'note'
      and l.created_at > now() - make_interval(hours => ${MAX_AGE_HOURS})
      and exists (
        select 1 from ${entitlements} e
        where e.user_id = a.user_id and e.plan_key = ${PRO} and e.starts_at <= now() and (e.ends_at is null or e.ends_at > now())
      )
      and (d.sequence is null
        or (d.sent_at is null and d.attempts < ${MAX_ATTEMPTS} and d.claimed_at < now() - make_interval(mins => ${RETRY_MINUTES})))
    order by l.sequence, a.user_id
    limit ${BATCH}
    on conflict (user_id, sequence) do update set claimed_at = now(), attempts = signal_emails.attempts + 1
      where signal_emails.sent_at is null and signal_emails.claimed_at < now() - make_interval(mins => ${RETRY_MINUTES})
    returning user_id, sequence`);
  return rows.sort((a, b) => a.sequence - b.sequence);
}

async function sendOne({ user_id: userId, sequence }: Claim) {
  const db = getDb();
  // Read again just before sending: the person may have turned emails off, or deleted the account, since the claim.
  const [to] = await db
    .select({ email: users.email, locale: alertSettings.locale })
    .from(alertSettings)
    .innerJoin(users, eq(users.id, alertSettings.userId))
    .where(and(eq(alertSettings.userId, userId), eq(alertSettings.signalEmails, true)));
  if (!to) return false;
  const [{ signalId }] = await db.select({ signalId: signalLog.signalId }).from(signalLog).where(eq(signalLog.sequence, sequence));
  const entries = (await readEntries([signalId])).get(signalId)!.filter((e) => e.sequence <= sequence);
  const { SITE_URL } = env();
  const off = offPath(userId);
  await sendEmail({
    to: to.email,
    ...signalMessage(entries, to.locale as Locale, SITE_URL, off),
    headers: { "List-Unsubscribe": `<${SITE_URL}${off}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    idempotencyKey: `signal/${sequence}/${userId}`,
  });
  await db
    .update(signalEmails)
    .set({ sentAt: new Date() })
    .where(and(eq(signalEmails.userId, userId), eq(signalEmails.sequence, sequence)));
  return true;
}

/** Sends everything that is due. Safe to call at any time, as often as you like. */
export async function sendSignalEmails() {
  const report = { sent: 0, failed: 0 };
  // While signals are hidden, their pages do not open, so no email points to them.
  if (!(await isEnabled("public_signals"))) return report;
  for (;;) {
    const claims = await claim();
    const failedBefore = report.failed;
    for (const next of claims)
      try {
        if (await sendOne(next)) report.sent++;
      } catch (error) {
        report.failed++;
        console.error(`Signal email for log entry ${next.sequence} was not sent and will be tried again:`, error);
      }
    // Stop on a short batch, or when nothing in it went out: the email company is probably down.
    if (claims.length < BATCH || report.failed - failedBefore === claims.length) return report;
  }
}

/** After an owner's action: sends without holding up the page. */
export function emailSoon() {
  waitUntil(sendSignalEmails().catch((error: unknown) => console.error("Signal emails failed:", error)));
}
