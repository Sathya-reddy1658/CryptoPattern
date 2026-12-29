import { z } from "zod";
import type { AssistantAnswer, AssistantEvent, AssistantRequest, AssistantStatusResponse } from "@/lib/contracts";
import { answerQuestion, type Asker } from "@/server/assistant/answer";
import { consentOf } from "@/server/assistant/consent";
import { assistantOn, statusOf } from "@/server/assistant/status";
import { clientIp, enforceLimit, HttpError, json, readJson, route, toHttpError } from "@/server/http";
import { hitRateLimit } from "@/server/rate-limit";
import { getUser } from "@/server/session";

/** A guest can clear the cookie and start again, so one address also has a daily limit. Many phones share one address in India. */
const GUESTS_PER_ADDRESS = { name: "assistant-guests", max: 60, windowSeconds: 86_400 };

const body: z.ZodType<AssistantRequest> = z.object({
  question: z.string().trim().min(2).max(500),
  locale: z.enum(["en", "hinglish"]),
  page: z.string().max(200).startsWith("/").optional(),
  focus: z.string().trim().max(300).optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(1500), fromJournal: z.boolean().optional() })).max(6).optional(),
  allowJournal: z.boolean().optional(),
});

/** An error can carry the question inside it (a failed database query lists its values), so only its kind is logged. */
function safeError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  console.error("The assistant failed:", error instanceof Error ? error.constructor.name : "unknown error");
  return new HttpError(500, "SERVER_ERROR", "Something went wrong. Please try again.");
}

export const GET = route({ name: "assistant-read", max: 600, windowSeconds: 60 }, async (req) => {
  await assistantOn();
  const user = await getUser(req.headers);
  return json<AssistantStatusResponse>(await statusOf(user, await consentOf(req.headers, user)));
});

export const POST = route({ name: "assistant-ip", max: 120, windowSeconds: 60 }, async (req) => {
  await assistantOn();
  const asked = await readJson(req, body);
  const user = await getUser(req.headers);
  const { accepted, subject } = await consentOf(req.headers, user);
  if (!accepted || !subject) throw new HttpError(403, "CONSENT_REQUIRED", "Please read the notice and confirm that you are 18 or older first.");
  const asker: Asker = { user, subject };
  await enforceLimit({ name: "assistant", max: 6, windowSeconds: 60 }, subject);
  if (!user && !(await hitRateLimit(GUESTS_PER_ADDRESS, `ip:${clientIp(req)}`)).allowed)
    throw new HttpError(429, "RATE_LIMITED", "Too many questions from this network today. Sign in to go on.");

  if (!req.headers.get("accept")?.includes("application/x-ndjson")) {
    const answer = await answerQuestion(asked, asker, () => {}, req.signal).catch((error: unknown) => {
      throw safeError(error);
    });
    return json<AssistantAnswer>(answer);
  }

  const encoder = new TextEncoder();
  const gone = new AbortController();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AssistantEvent) => {
        if (!gone.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        send({ type: "done", answer: await answerQuestion(asked, asker, send, AbortSignal.any([req.signal, gone.signal])) });
      } catch (error) {
        const { code, message } = toHttpError(safeError(error));
        send({ type: "error", error: { code, message } });
      }
      if (!gone.signal.aborted) controller.close();
    },
    cancel: () => gone.abort(),
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
});
