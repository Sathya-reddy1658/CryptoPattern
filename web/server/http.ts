import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import type { ApiError, ApiErrorCode } from "@/lib/contracts";
import { waitUntil } from "@vercel/functions";
import { env } from "./env";
import { hitRateLimit } from "./rate-limit";
import { record, type SecurityNote } from "./security/log";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly headers: Record<string, string> = {},
    /** For the security log, saved when this becomes an answer. */
    readonly note?: SecurityNote,
  ) {
    super(message);
  }
}

/** For everything under /api that is data and not a page: a browser that opens it may load and run nothing. */
const DATA_CSP = "default-src 'none'; frame-ancestors 'none'";

/** Adds what every answer under /api needs, unless it brings its own (small HTML pages, the few answers that may be cached). */
export function sealed(response: Response): Response {
  if (!response.headers.has("cache-control")) response.headers.set("cache-control", "no-store");
  if (!response.headers.has("content-security-policy")) response.headers.set("content-security-policy", DATA_CSP);
  return response;
}

export function json<T>(body: T, init: { status?: number; headers?: HeadersInit } = {}): Response {
  return sealed(Response.json(body, init));
}

export function toHttpError(error: unknown): HttpError {
  // Next.js throws its own signals through handlers while building; those must reach it.
  unstable_rethrow(error);
  if (error instanceof HttpError) {
    // Saved after answering, so a refusal takes no longer.
    if (error.note) waitUntil(record(error.note));
    return error;
  }
  // Details go to the server log only.
  console.error(error);
  return new HttpError(500, "SERVER_ERROR", "Something went wrong. Please try again.");
}

function errorResponse(error: unknown): Response {
  const { code, message, status, headers } = toHttpError(error);
  return json<ApiError>({ error: { code, message } }, { status, headers });
}

/** Vercel sets this header itself, so a visitor cannot fake it. Elsewhere there is no address we can trust. */
export function clientIp(req: { headers: Headers }): string {
  // Read before anything else: touching the request tells Next.js never to run a route at build time and save the answer.
  const address = req.headers.get("x-vercel-forwarded-for");
  return (process.env.VERCEL && address) || "local";
}

/** Our own address, and on a Vercel preview the address Vercel gave it. Never taken from what the visitor sent. */
function ownOrigins(): string[] {
  const { VERCEL_ENV, VERCEL_URL, VERCEL_BRANCH_URL } = process.env;
  const preview = VERCEL_ENV === "preview" ? [VERCEL_URL, VERCEL_BRANCH_URL].filter(Boolean).map((host) => `https://${host}`) : [];
  return [env().SITE_URL, ...preview];
}

const fromElsewhere = (req: Request, message: string) =>
  new HttpError(403, "FORBIDDEN", message, {}, { kind: "cross-site", address: clientIp(req), detail: { page: new URL(req.url).pathname.slice(0, 100) } });

/**
 * Stops other websites from sending requests with a visitor's cookies.
 * Browsers always send Origin on a cross-site POST; tools without cookies may leave it out, except where `required`.
 */
export function checkOrigin(req: Request, { required = false } = {}) {
  const origin = req.headers.get("origin");
  if (origin === null) {
    if (required) throw fromElsewhere(req, "Send this form from the admin panel.");
    if (req.headers.get("sec-fetch-site") === "cross-site") throw fromElsewhere(req, "Request came from another site.");
  } else if (!ownOrigins().includes(origin)) throw fromElsewhere(req, "Request came from another site.");
}

const MAX_BODY_BYTES = 32 * 1024;

export async function readBody(req: Request, max = MAX_BODY_BYTES): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (!req.body) return "";
  const reader = req.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, "BAD_REQUEST", "The request is too large.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function parse<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue.path.join(".");
  throw new HttpError(400, "BAD_REQUEST", field ? `${field}: ${issue.message}` : issue.message);
}

export async function readJson<S extends z.ZodType>(req: Request, schema: S): Promise<z.output<S>> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    throw new HttpError(415, "BAD_REQUEST", "Send JSON with Content-Type: application/json.");
  let value: unknown;
  try {
    value = JSON.parse(await readBody(req));
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "BAD_REQUEST", "The body is not valid JSON.");
  }
  return parse(schema, value);
}

export async function readForm<S extends z.ZodType>(req: Request, schema: S): Promise<z.output<S>> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded"))
    throw new HttpError(415, "BAD_REQUEST", "Send this form from the website.");
  return parse(schema, Object.fromEntries(new URLSearchParams(await readBody(req))));
}

export interface Limit {
  name: string;
  max: number;
  windowSeconds: number;
}

export async function enforceLimit(limit: Limit, caller: string) {
  const { allowed, justPassed, retryAfterSeconds } = await hitRateLimit(limit, caller);
  if (allowed) return;
  const who = caller.startsWith("ip:") ? { address: caller.slice(3) } : { account: caller };
  throw new HttpError(
    429,
    "RATE_LIMITED",
    "Too many requests. Please wait and try again.",
    { "retry-after": String(retryAfterSeconds) },
    // Once per person and period: the log is for noticing, not for counting every try.
    justPassed ? { kind: limit.name === "send-code" ? "codes-too-often" : "limit-hit", ...who, detail: { limit: limit.name } } : undefined,
  );
}

/**
 * Wraps an API handler: same-site check on writes, a per-address limit, and one error format.
 * Many Indian mobile users share one address, so per-address limits are generous;
 * tighter limits use the account or email instead.
 */
export function route<Args extends unknown[]>(
  ipLimit: Limit,
  handler: (req: Request, ...args: Args) => Promise<Response>,
) {
  return async (req: Request, ...args: Args): Promise<Response> => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") checkOrigin(req);
      await enforceLimit(ipLimit, `ip:${clientIp(req)}`);
      return await handler(req, ...args);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
