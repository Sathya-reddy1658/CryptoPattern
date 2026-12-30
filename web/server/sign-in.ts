import { z } from "zod";
import type { EmailSignInRequest } from "@/lib/contracts";
import { auth } from "./auth";
import { emailUnavailable } from "./email";
import { env } from "./env";
import { clientIp, enforceLimit, HttpError } from "./http";

export const emailField = z.string().trim().toLowerCase().max(254).pipe(z.email("enter a valid email address"));
export const codeField = z.string().trim().regex(/^\d{6}$/, "enter the 6-digit code");

/** Emails a sign-in code. The limit is per email address, so nobody's inbox can be flooded. */
export async function sendSignInCode(email: string, headers: Headers) {
  // Said here, because the sign-in library keeps quiet when an email could not be sent.
  if (env().EMAIL_TRANSPORT === "off") throw emailUnavailable();
  await enforceLimit({ name: "send-code", max: 5, windowSeconds: 3600 }, `email:${email}`);
  await auth().api.sendVerificationOTP({ body: { email, type: "sign-in" }, headers });
}

/** Returns the cookies to set. */
export async function signInWithCode(input: EmailSignInRequest, headers: Headers): Promise<string[]> {
  const address = clientIp({ headers });
  await enforceLimit({ name: "use-code", max: 15, windowSeconds: 3600 }, `email:${input.email}`);
  const response = await auth().api.signInEmailOTP({
    body: {
      email: input.email,
      otp: input.code,
      ageConfirmed: input.ageConfirmed === true,
      privacyAccepted: input.privacyAccepted === true,
    },
    headers,
    asResponse: true,
  });
  if (response.ok) return response.headers.getSetCookie();
  const body = (await response.json().catch(() => null)) as { code?: string; message?: string } | null;
  if (body?.code === "SWITCHED_OFF") throw new HttpError(503, "SWITCHED_OFF", body.message ?? "New accounts are paused.");
  if (response.status >= 500) throw new Error(`Sign-in failed with status ${response.status}`);
  if (body?.code === "CONSENT_REQUIRED")
    throw new HttpError(403, "CONSENT_REQUIRED", body.message ?? "Confirm you are 18 or older.");
  throw new HttpError(400, "INVALID_CODE", "That code is wrong or has expired. Ask for a new one.", {}, { kind: "wrong-code", account: `email:${input.email}`, address });
}

export function withCookies(response: Response, cookies: string[]): Response {
  for (const cookie of cookies) response.headers.append("set-cookie", cookie);
  return response;
}
