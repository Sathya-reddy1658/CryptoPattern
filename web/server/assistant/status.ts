import { plan } from "@/config/plan";
import type { AssistantStatusResponse } from "@/lib/contracts";
import { isEnabled } from "../flags";
import { HttpError } from "../http";
import type { CurrentUser } from "../session";
import { aiReady, planOf } from "./answer";
import type { Consent } from "./consent";
import { usageOf, usedToday } from "./usage";

export async function assistantOn() {
  if (!(await isEnabled("assistant"))) throw new HttpError(404, "NOT_FOUND", "Not found.");
}

export async function statusOf(user: CurrentUser | null, { subject, accepted, ageKnown }: Consent): Promise<AssistantStatusResponse> {
  const [name, used, ai] = await Promise.all([planOf(user), subject ? usedToday(subject) : 0, aiReady()]);
  return {
    mode: ai ? "ai" : "search",
    pro: name === "pro",
    consent: { needed: !accepted, askAge: !ageKnown },
    usage: usageOf(used, plan.assistant[name]),
  };
}
