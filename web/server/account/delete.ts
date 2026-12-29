import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, or } from "drizzle-orm";
import { brand } from "@/config/brand";
import { getDb, type Db } from "@/db/client";
import { deletionTokens, users, verifications, waitlist } from "@/db/schema";
import { forgetUsage } from "../assistant/usage";
import { sendEmail } from "../email";
import { env } from "../env";
import { HttpError } from "../http";

const LINK_MINUTES = 60;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Removes the person. The database then removes every row that belongs to them (ON DELETE CASCADE). */
async function deleteUser(db: Db, userId: string) {
  const [gone] = await db.delete(users).where(eq(users.id, userId)).returning({ email: users.email });
  // Unused sign-in codes and waiting lists are filed under the email address, not the account.
  if (!gone) return;
  await db
    .delete(verifications)
    .where(or(eq(verifications.identifier, `sign-in-otp-${gone.email}`), eq(verifications.value, userId)));
  await db.delete(waitlist).where(eq(waitlist.email, gone.email));
  await forgetUsage(db, userId);
}

export async function deleteAccount(userId: string) {
  await getDb().transaction((tx) => deleteUser(tx, userId));
}

/** Emails a deletion link if the address has an account. Says nothing to the caller either way. */
export async function sendDeletionLink(email: string) {
  const [user] = await getDb().select({ id: users.id }).from(users).where(eq(users.email, email));
  if (!user) return;
  const token = randomBytes(32).toString("base64url");
  await getDb()
    .insert(deletionTokens)
    .values({ tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) });
  await sendEmail({
    to: email,
    subject: `Delete your ${brand.name} account`,
    text: `Open this link to delete your account and everything saved in it:\n\n${env().SITE_URL}/api/account/delete/confirm?token=${token}\n\nThe link works for ${LINK_MINUTES} minutes. Deletion cannot be undone.\nIf you did not ask for this, ignore this email and nothing will change.`,
  });
}

export async function deleteByToken(token: string) {
  await getDb().transaction(async (tx) => {
    const [found] = await tx
      .delete(deletionTokens)
      .where(and(eq(deletionTokens.tokenHash, hashToken(token)), gt(deletionTokens.expiresAt, new Date())))
      .returning({ userId: deletionTokens.userId });
    if (!found) throw new HttpError(400, "INVALID_CODE", "This link is no longer valid. Please ask for a new one.");
    await deleteUser(tx, found.userId);
  });
}
