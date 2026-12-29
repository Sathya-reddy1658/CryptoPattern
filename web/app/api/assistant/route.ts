import { randomBytes } from "node:crypto";
import { z } from "zod";
import { plan } from "@/config/plan";
import type { AssistantAnswer, AssistantEvent, AssistantRequest, AssistantStatusResponse } from "@/lib/contracts";
import { aiReady, answerQuestion, planOf, type Asker } from "@/server/assistant/answer";
import { guestSubject, usageOf, usedToday, userSubject } from "@/server/assistant/usage";
import { isEnabled } from "@/server/flags";
import { clientIp, enforceLimit, HttpError, json, readJson, route, toHttpError } from "@/server/http";
import { hitRateLimit } from "@/server/rate-limit";
import { getUser } from "@/server/session";

const COOKIE = "cp_guest";
/** A guest can clear the cookie and start again, so one address also has a daily limit. Many phones share one address in India. */
const GUESTS_PER_ADDRESS = { name: "assistant-guests", max: 60, windowSeconds: 86_400 };

const body: z.ZodType<AssistantRequest> = z.object({
  question: z.string().trim().min(2).max(500),
  locale: z.enum(["en", "hinglish"]),
  page: z.string().max(200).startsWith("/").optional(),
  focus: z.string().trim().max(300).optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(1500), fromJournal: z.boolean().optional() })).max(6).optional(),
  noticeSeen: z.boolean().optional(),
  allowJournal: z.boolean().optional(),
});

async function mustBeOn() {
  if (!(await isEnabled("assistant"))) throw new HttpError(404, "NOT_FOUND", "Not found.");
}

/** An error can carry the question inside it (a failed database query lists its values), so only its kind is logged. */
function safeError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  console.error("The assistant failed:", error instanceof Error ? error.constructor.name : "unknown error");
  return new HttpError(500, "SERVER_ERROR", "Something went wrong. Please try again.");
}

async function whoAsks(req: Request): Promise<Asker & { cookie: string | null }> {
  const user = await getUser(req.headers);
  if (user) return { user, subject: userSubject(user.id), cookie: null };
  const known = new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{22})(?:;|$)`).exec(req.headers.get("cookie") ?? "")?.[1];
  const id = known ?? randomBytes(16).toString("base64url");
  const secure = new URL(process.env.SITE_URL ?? req.url).protocol === "https:" ? "; Secure" : "";
  return { user: null, subject: guestSubject(id), cookie: known ? null : `${COOKIE}=${id}; Path=/api/assistant; Max-Age=86400; HttpOnly; SameSite=Lax${secure}` };
}

export const GET = route({ name: "assistant-read", max: 600, windowSeconds: 60 }, async (req) => {
  await mustBeOn();
  const { user, subject } = await whoAsks(req);
  const [name, used, ai] = await Promise.all([planOf(user), usedToday(subject), aiReady()]);
  return json<AssistantStatusResponse>({ mode: ai ? "ai" : "search", pro: name === "pro", usage: usageOf(used, plan.assistant[name]) });
});

export const POST = route({ name: "assistant-ip", max: 120, windowSeconds: 60 }, async (req) => {
  await mustBeOn();
  const asked = await readJson(req, body);
  const { cookie, ...asker } = await whoAsks(req);
  await enforceLimit({ name: "assistant", max: 6, windowSeconds: 60 }, asker.subject);
  if (!asker.user && !(await hitRateLimit(GUESTS_PER_ADDRESS, `ip:${clientIp(req)}`)).allowed)
    throw new HttpError(429, "RATE_LIMITED", "Too many questions from this network today. Sign in to go on.");
  const headers: Record<string, string> = cookie ? { "set-cookie": cookie } : {};

  if (!req.headers.get("accept")?.includes("application/x-ndjson")) {
    const answer = await answerQuestion(asked, asker, () => {}, req.signal).catch((error: unknown) => {
      throw safeError(error);
    });
    return json<AssistantAnswer>(answer, { headers });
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
  return new Response(stream, { headers: { ...headers, "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
});
