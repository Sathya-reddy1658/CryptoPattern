import { createHmac, randomInt } from "node:crypto";
import { createOTP } from "@better-auth/utils/otp";
import { waitUntil } from "@vercel/functions";
import { constantTimeEqual, generateRandomString, symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { brand } from "@/config/brand";
import { getDb } from "@/db/client";
import { adminMfa, adminSessions } from "@/db/schema";
import { audit } from "../audit";
import { env } from "../env";
import { HttpError } from "../http";
import { record } from "../security/log";
import type { CurrentUser } from "../session";

/*
 * Second step for admins: a 6-digit code from an authenticator app.
 * Better Auth's own two-factor plugin only guards password sign-in, and we have no passwords, so this
 * module checks the code itself and marks the session as verified.
 */
const STEP_SECONDS = 30;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
export const VERIFIED_HOURS = 12;
const RECOVERY_CODES = 10;

const hashRecovery = (code: string) =>
  createHmac("sha256", env().AUTH_SECRET).update(`recovery|${code.replace(/[^a-z0-9]/gi, "").toLowerCase()}`).digest("hex");

/** No look-alike letters or digits. */
function newRecoveryCode() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const chars = Array.from({ length: 12 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`;
}

export type MfaState = "setup-needed" | "code-needed" | "verified";

export async function mfaState(user: CurrentUser): Promise<MfaState> {
  const [[mfa], [verified]] = await Promise.all([
    getDb().select({ enabledAt: adminMfa.enabledAt }).from(adminMfa).where(eq(adminMfa.userId, user.id)),
    getDb().select().from(adminSessions).where(eq(adminSessions.sessionId, user.sessionId)),
  ]);
  if (!mfa?.enabledAt) return "setup-needed";
  return verified && verified.expiresAt > new Date() ? "verified" : "code-needed";
}

/** The key to add to an authenticator app. Reloading the page shows the same key until setup is finished. */
export async function setupKey(user: CurrentUser): Promise<{ uri: string; key: string }> {
  const fresh = await symmetricEncrypt({ key: env().AUTH_SECRET, data: generateRandomString(32) });
  await getDb().insert(adminMfa).values({ userId: user.id, secretEncrypted: fresh }).onConflictDoNothing();
  const [mfa] = await getDb().select().from(adminMfa).where(eq(adminMfa.userId, user.id));
  if (mfa.enabledAt) throw new HttpError(409, "BAD_REQUEST", "Two-step login is already set up.");
  const secret = await symmetricDecrypt({ key: env().AUTH_SECRET, data: mfa.secretEncrypted });
  const uri = createOTP(secret).url(`${brand.name} admin`, user.email);
  return { uri, key: new URL(uri).searchParams.get("secret") ?? "" };
}

async function matchingStep(secret: string, code: string, lastUsedStep: number): Promise<number | null> {
  const current = Math.floor(Date.now() / 1000 / STEP_SECONDS);
  const otp = createOTP(secret);
  let match: number | null = null;
  // One step either side allows for a phone clock that is slightly off.
  for (const step of [current - 1, current, current + 1])
    if (constantTimeEqual(await otp.hotp(step), code) && step > lastUsedStep) match = step;
  return match;
}

/** Checks a code and marks this session as verified. During setup it also returns the recovery codes, once. */
export async function verifyMfa(user: CurrentUser, input: string, address?: string): Promise<{ recoveryCodes: string[] | null }> {
  const code = input.trim();
  const outcome = await getDb().transaction(async (tx) => {
    // The row lock makes parallel guesses queue up, so the failure count cannot be dodged.
    const [mfa] = await tx.select().from(adminMfa).where(eq(adminMfa.userId, user.id)).for("update");
    if (!mfa) return "no-setup" as const;
    if (mfa.lockedUntil && mfa.lockedUntil > new Date()) return "locked" as const;

    const secret = await symmetricDecrypt({ key: env().AUTH_SECRET, data: mfa.secretEncrypted });
    const step = /^\d{6}$/.test(code) ? await matchingStep(secret, code, mfa.lastUsedStep) : null;
    const recoveryHash = step === null && mfa.enabledAt ? hashRecovery(code) : null;
    const usedRecovery = recoveryHash !== null && mfa.recoveryHashes.includes(recoveryHash);

    if (step === null && !usedRecovery) {
      const failedCount = mfa.failedCount + 1;
      const lock = failedCount >= MAX_FAILURES;
      await tx
        .update(adminMfa)
        .set({
          failedCount: lock ? 0 : failedCount,
          lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
        })
        .where(eq(adminMfa.userId, user.id));
      await audit(tx, user.id, lock ? "mfa.locked" : "mfa.failed");
      return lock ? ("just-locked" as const) : ("wrong" as const);
    }

    const recoveryCodes = mfa.enabledAt ? null : Array.from({ length: RECOVERY_CODES }, newRecoveryCode);
    await tx
      .update(adminMfa)
      .set({
        enabledAt: mfa.enabledAt ?? new Date(),
        lastUsedStep: step ?? mfa.lastUsedStep,
        recoveryHashes: recoveryCodes?.map(hashRecovery) ?? mfa.recoveryHashes.filter((h) => h !== recoveryHash),
        failedCount: 0,
        lockedUntil: null,
      })
      .where(eq(adminMfa.userId, user.id));
    const [before] = await tx.select({ id: adminSessions.sessionId }).from(adminSessions).where(eq(adminSessions.sessionId, user.sessionId));
    const expiresAt = new Date(Date.now() + VERIFIED_HOURS * 3_600_000);
    await tx
      .insert(adminSessions)
      .values({ sessionId: user.sessionId, expiresAt })
      .onConflictDoUpdate({ target: adminSessions.sessionId, set: { expiresAt } });
    await audit(tx, user.id, recoveryCodes ? "mfa.setup" : usedRecovery ? "mfa.recovery_code_used" : "mfa.verified");
    return { recoveryCodes, signedIn: !before, how: recoveryCodes ? "setup" : usedRecovery ? "recovery code" : "app code" };
  });
  const who = { account: `user:${user.id}`, address };

  // Thrown outside the transaction, so the failure count above is saved.
  if (outcome === "no-setup") throw new HttpError(409, "BAD_REQUEST", "Open the setup page first.");
  if (outcome === "locked")
    throw new HttpError(429, "RATE_LIMITED", `Too many wrong codes. Wait ${LOCK_MINUTES} minutes and try again.`);
  if (outcome === "wrong" || outcome === "just-locked")
    throw new HttpError(401, "INVALID_CODE", "That code is not right. Use the newest code in your app.", {}, {
      kind: outcome === "wrong" ? "second-step-failed" : "second-step-locked",
      ...who,
    });
  if (outcome.signedIn) waitUntil(record({ kind: "admin-sign-in", ...who, detail: { how: outcome.how } }));
  return { recoveryCodes: outcome.recoveryCodes };
}
