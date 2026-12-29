import { waitUntil } from "@vercel/functions";
import { z } from "zod";
import type { WaitlistResponse } from "@/lib/contracts";
import { enforceLimit, json, readJson, route } from "@/server/http";
import { emailField } from "@/server/sign-in";
import { joinWaitlist } from "@/server/waitlist";

const body = z.object({
  email: emailField,
  list: z.enum(["pro", "app"]),
  locale: z.enum(["en", "hinglish"]),
  consent: z.literal(true, "tick the box to join"),
});

export const POST = route({ name: "waitlist-ip", max: 60, windowSeconds: 3600 }, async (req) => {
  const { email, list, locale } = await readJson(req, body);
  await enforceLimit({ name: "waitlist", max: 5, windowSeconds: 3600 }, `email:${email}`);
  const send = await joinWaitlist(email, list, locale);
  // Sent after answering, so the reply does not show whether the email was already on the list.
  if (send) waitUntil(send().catch((error: unknown) => console.error("Waiting list email not sent:", error)));
  return json<WaitlistResponse>({ joined: true });
});
