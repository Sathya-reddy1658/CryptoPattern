import { z } from "zod";
import type { GoogleStartRequest, GoogleStartResponse } from "@/lib/contracts";
import { auth, googleEnabled } from "@/server/auth";
import { env } from "@/server/env";
import { HttpError, json, readJson, route } from "@/server/http";
import { withCookies } from "@/server/sign-in";

/** Only paths on this site, so a sign-in link can never send someone to a fake one. */
const sitePath = z
  .string()
  .max(500)
  .refine((path) => {
    const { SITE_URL } = env();
    return path.startsWith("/") && URL.canParse(path, SITE_URL) && new URL(path, SITE_URL).origin === SITE_URL;
  }, "must be a path on this site");

const body: z.ZodType<GoogleStartRequest> = z.object({
  returnTo: sitePath.optional(),
  ageConfirmed: z.boolean().optional(),
  privacyAccepted: z.boolean().optional(),
});

export const POST = route({ name: "google-start", max: 60, windowSeconds: 3600 }, async (req) => {
  if (!googleEnabled()) throw new HttpError(404, "NOT_FOUND", "Google sign-in is not switched on.");
  const { returnTo = "/", ageConfirmed, privacyAccepted } = await readJson(req, body);
  const callbackURL = new URL(returnTo, env().SITE_URL).toString();
  const response = await auth().api.signInSocial({
    body: {
      provider: "google",
      callbackURL,
      errorCallbackURL: callbackURL,
      disableRedirect: true,
      additionalData: { ageConfirmed: ageConfirmed === true, privacyAccepted: privacyAccepted === true },
    },
    headers: req.headers,
    asResponse: true,
  });
  if (!response.ok) throw new Error(`Google sign-in could not start: ${response.status}`);
  const { url } = (await response.json()) as { url: string };
  return withCookies(json<GoogleStartResponse>({ url }), response.headers.getSetCookie());
});
