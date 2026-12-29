import { eq } from "drizzle-orm";
import { brand } from "@/config/brand";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { sendEmail } from "../email";
import { env } from "../env";
import { claimJob } from "../jobs";

const india = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

const ALERTS = {
  "admin-sign-in": {
    subject: "Someone signed in to the admin panel",
    text: "Someone finished both steps and is in the admin panel. If that was you, do nothing.\n\nIf it was not you: sign in to the website and choose \"Sign out on all devices\", then change the password of your email account.",
  },
  "second-step-locked": {
    subject: "Admin codes are locked for 15 minutes",
    text: "Someone who can already read an admin's email typed five wrong codes at the second step. If that was you, wait 15 minutes.\n\nIf it was not you, change the password of your email account now.",
  },
  "failures-rise": {
    subject: "Many more refused tries than usual",
    text: "In the last hour far more tries were refused than in a usual hour. They were refused, so nothing has to be broken. Look at the list in the admin panel. If it goes on, you can switch off new accounts under Settings.",
  },
} as const;

/** Emails every admin, at most once per hour for each kind. */
export async function alertOwner(kind: keyof typeof ALERTS) {
  if (!(await claimJob(`alert-${kind}`, 3600))) return;
  const admins = await getDb().select({ email: users.email }).from(users).where(eq(users.role, "admin"));
  const { subject, text } = ALERTS[kind];
  for (const { email } of admins)
    await sendEmail({
      to: email,
      subject: `${brand.name}: ${subject}`,
      text: `${text}\n\nTime: ${india.format(new Date())} (India).\nEverything is listed at ${env().SITE_URL}/admin/security. There is at most one email like this per hour, so look there for later ones.`,
    }).catch((error: unknown) => console.error("Security alert not sent:", kind, error instanceof Error ? error.constructor.name : "unknown error"));
}
