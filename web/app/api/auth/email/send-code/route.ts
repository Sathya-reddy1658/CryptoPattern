import { z } from "zod";
import type { SendCodeResponse } from "@/lib/contracts";
import { json, readJson, route } from "@/server/http";
import { emailField, sendSignInCode } from "@/server/sign-in";

const body = z.object({ email: emailField });

export const POST = route({ name: "send-code-ip", max: 60, windowSeconds: 3600 }, async (req) => {
  const { email } = await readJson(req, body);
  await sendSignInCode(email, req.headers);
  return json<SendCodeResponse>({ sent: true });
});
