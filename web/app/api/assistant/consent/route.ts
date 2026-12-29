import { z } from "zod";
import { ASSISTANT_NOTICE_VERSION } from "@/config/assistant";
import type { AssistantConsentRequest, AssistantStatusResponse } from "@/lib/contracts";
import { consentOf, giveConsent } from "@/server/assistant/consent";
import { assistantOn, statusOf } from "@/server/assistant/status";
import { json, readJson, route } from "@/server/http";
import { getUser } from "@/server/session";

const body: z.ZodType<AssistantConsentRequest> = z.object({
  noticeVersion: z.literal(ASSISTANT_NOTICE_VERSION, "The notice has changed. Please load the page again."),
  ageConfirmed: z.boolean().optional(),
});

export const POST = route({ name: "assistant-consent", max: 120, windowSeconds: 60 }, async (req) => {
  await assistantOn();
  const { ageConfirmed = false } = await readJson(req, body);
  const user = await getUser(req.headers);
  const cookie = await giveConsent(req.headers, user, { ageConfirmed });
  // A guest's cookie is only on its way to the browser, so the answer is built as if it were already there.
  const headers = cookie ? new Headers({ cookie: cookie.split(";")[0] }) : req.headers;
  const status = await statusOf(user, await consentOf(headers, user));
  return json<AssistantStatusResponse>(status, { headers: cookie ? { "set-cookie": cookie } : {} });
});
