import { z } from "zod";
import type { EmailSignInRequest, SignInResponse } from "@/lib/contracts";
import { json, readJson, route } from "@/server/http";
import { codeField, emailField, signInWithCode, withCookies } from "@/server/sign-in";

const body: z.ZodType<EmailSignInRequest> = z.object({
  email: emailField,
  code: codeField,
  ageConfirmed: z.boolean().optional(),
  privacyAccepted: z.boolean().optional(),
});

export const POST = route({ name: "use-code-ip", max: 120, windowSeconds: 3600 }, async (req) => {
  const cookies = await signInWithCode(await readJson(req, body), req.headers);
  return withCookies(json<SignInResponse>({ signedIn: true }), cookies);
});
