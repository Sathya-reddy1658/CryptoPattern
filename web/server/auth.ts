import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { APIError, getOAuthState } from "better-auth/api";
import { emailOTP } from "better-auth/plugins/email-otp";
import { brand } from "@/config/brand";
import { getDb } from "@/db/client";
import { accounts, consents, sessions, users, verifications } from "@/db/schema";
import type { SignInMethod, SignUpConsents } from "@/lib/contracts";
import { sendEmail } from "./email";
import { env } from "./env";
import { isEnabled } from "./flags";

/** Raise a version when that text changes. */
const CONSENT_VERSIONS = { age_18_plus: "2026-12", privacy_policy: "2026-12" } as const;

export const SESSION_DAYS = 30;
const CODE_MINUTES = 10;

export function googleEnabled() {
  return Boolean(env().GOOGLE_CLIENT_ID && env().GOOGLE_CLIENT_SECRET);
}

export function signInMethods(): SignInMethod[] {
  const google: SignInMethod[] = googleEnabled() ? ["google"] : [];
  return env().EMAIL_TRANSPORT === "off" ? google : ["email", ...google];
}

function createAuth() {
  const { AUTH_SECRET, SITE_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = env();
  return betterAuth({
    appName: brand.name,
    baseURL: SITE_URL,
    secret: AUTH_SECRET,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    user: { additionalFields: { role: { type: "string", input: false, defaultValue: "user" } } },
    session: { expiresIn: SESSION_DAYS * 86_400, disableSessionRefresh: true },
    socialProviders:
      GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: GOOGLE_CLIENT_ID,
              clientSecret: GOOGLE_CLIENT_SECRET,
              prompt: "select_account",
              mapProfileToUser: () => ({ name: "", image: undefined }),
            },
          }
        : {},
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: CODE_MINUTES * 60,
        allowedAttempts: 3,
        storeOTP: "hashed",
        sendVerificationOTP: ({ email, otp }) =>
          sendEmail({
            to: email,
            subject: `${otp} is your ${brand.name} sign-in code`,
            text: `Your sign-in code is ${otp}. It works for ${CODE_MINUTES} minutes.\n\nNever share this code. We will never ask you for it.\nIf you did not ask for it, ignore this email.`,
          }),
      }),
    ],
    databaseHooks: {
      user: {
        create: {
          before: async (user, ctx) => {
            if (!(await isEnabled("sign_ups")))
              throw new APIError("SERVICE_UNAVAILABLE", {
                code: "SWITCHED_OFF",
                message: "New accounts are paused for now. If you already have an account, you can still sign in.",
              });
            // Email sign-in sends the two confirmations in the body; Google carries them through its redirect.
            const given: SignUpConsents = ctx?.body?.ageConfirmed !== undefined ? ctx.body : ((await getOAuthState()) ?? {});
            if (given.ageConfirmed !== true || given.privacyAccepted !== true)
              throw new APIError("FORBIDDEN", {
                code: "CONSENT_REQUIRED",
                message: "Confirm you are 18 or older and accept the privacy policy to create an account.",
              });
            return { data: { ...user, name: "", image: null } };
          },
          after: async (user) => {
            await getDb()
              .insert(consents)
              .values(Object.entries(CONSENT_VERSIONS).map(([kind, version]) => ({ userId: user.id, kind, version })));
          },
        },
      },
      // Keep only what sign-in needs: no address, device or Google tokens.
      session: { create: { before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }) } },
      account: {
        create: { before: async (account) => ({ data: { ...account, ...NO_TOKENS } }) },
        update: { before: async (account) => ({ data: { ...account, ...NO_TOKENS } }) },
      },
    },
    // Our own limiter covers every route and stores no raw addresses.
    rateLimit: { enabled: false },
    telemetry: { enabled: false },
    onAPIError: { errorURL: SITE_URL },
    // On https the browser itself makes sure that only this exact host can set or read a "__Host-" cookie.
    advanced: SITE_URL.startsWith("https://")
      ? { useSecureCookies: false, cookiePrefix: "__Host-cp", defaultCookieAttributes: { secure: true } }
      : { useSecureCookies: false },
  });
}

const NO_TOKENS = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

let cached: ReturnType<typeof createAuth> | undefined;

export function auth() {
  return (cached ??= createAuth());
}
