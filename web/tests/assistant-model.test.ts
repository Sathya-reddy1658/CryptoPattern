import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { chatModel, ModelError, type ChatRequest } from "@/server/assistant/model";

/** The real SDK against a pretend Anthropic: no network, no key, no cost. */
let sent: { url: string; headers: Headers; body: Record<string, unknown> }[] = [];
let respond: () => Response;

beforeEach(() => {
  vi.stubEnv("DATABASE_URL", "postgres://localhost/none");
  vi.stubEnv("AUTH_SECRET", "x".repeat(40));
  vi.stubEnv("SITE_URL", "http://localhost:3100");
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key-not-real");
  sent = [];
  vi.stubGlobal("fetch", async (url: string | URL | Request, init: RequestInit) => {
    sent.push({ url: String(url), headers: new Headers(init.headers), body: JSON.parse(String(init.body)) as Record<string, unknown> });
    return respond();
  });
});
afterEach(() => vi.unstubAllGlobals());

const stream = (blocks: object[], stop: string, usage: object = {}) => {
  const events: [string, object][] = [
    ["message_start", { message: { id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 1, cache_read_input_tokens: 2000, cache_creation_input_tokens: 400, ...usage } } }],
    ...blocks.flatMap((b, index): [string, object][] => {
      const block = b as { type: string; text?: string; input?: object };
      const start = block.type === "text" ? { ...block, text: "" } : block.type === "tool_use" ? { ...block, input: {} } : block;
      const delta =
        block.type === "text" ? { type: "text_delta", text: block.text } : block.type === "tool_use" ? { type: "input_json_delta", partial_json: JSON.stringify(block.input) } : { type: "signature_delta", signature: "sig" };
      return [["content_block_start", { index, content_block: start }], ["content_block_delta", { index, delta }], ["content_block_stop", { index }]];
    }),
    ["message_delta", { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 80 } }],
    ["message_stop", {}],
  ];
  return new Response(events.map(([type, data]) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`).join(""), { headers: { "content-type": "text/event-stream" } });
};
const failure = (status: number, type: string, details?: object) => () =>
  new Response(JSON.stringify({ type: "error", error: { type, message: "SECRET WORDS", ...(details && { details }) } }), { status, headers: { "content-type": "application/json", "x-should-retry": "false" } });

const request = (more: Partial<ChatRequest> = {}): ChatRequest => ({
  system: "Fixed.",
  messages: [{ role: "user", content: "Hello" }],
  tools: [{ name: "t", description: "d", input_schema: { type: "object" } }],
  mayUseTools: true,
  signal: new AbortController().signal,
  onText: () => {},
  ...more,
});

it("sends what this model accepts, and nothing about the person", async () => {
  respond = () => stream([{ type: "thinking", thinking: "", signature: "" }, { type: "text", text: "Hi there" }], "end_turn");
  const pieces: string[] = [];
  const reply = await chatModel()!.chat(request({ onText: (p) => pieces.push(p) }));
  expect(reply).toMatchObject({ text: "Hi there", stop: "done", toolCalls: [] });
  expect(reply.content[0]).toMatchObject({ type: "thinking", signature: "sig" });
  expect(pieces.join("")).toBe("Hi there");
  // 1000 x 100 + 400 x 125 + 2000 x 10 + 80 x 500 billionths of a dollar.
  expect(reply.usage).toEqual({ inputTokens: 3400, outputTokens: 80, nanoDollars: 210_000 });
  const [{ url, body, headers }] = sent;
  expect(url).toMatch(/^https:\/\/api\.anthropic\.com\/v1\/messages/);
  expect(Object.keys(body).sort()).toEqual(["max_tokens", "messages", "model", "output_config", "stream", "system", "tool_choice", "tools"]);
  expect(body).toMatchObject({ model: "claude-haiku-5-5", output_config: { effort: "low" }, system: [{ cache_control: { type: "ephemeral" } }] });
  expect(JSON.stringify([...headers])).not.toMatch(/@|localhost/);
});

it("reads tool calls, refusals and answers that were cut off", async () => {
  respond = () => stream([{ type: "tool_use", id: "a", name: "t", input: { x: 1 } }], "tool_use");
  expect(await chatModel()!.chat(request())).toMatchObject({ stop: "tools", toolCalls: [{ id: "a", name: "t", input: { x: 1 } }] });
  respond = () => stream([{ type: "text", text: "I" }], "refusal");
  expect((await chatModel()!.chat(request())).stop).toBe("refused");
  respond = () => stream([{ type: "text", text: "Half an" }], "max_tokens");
  expect((await chatModel()!.chat(request())).stop).toBe("cut-off");
});

it("turns every failure into a short code without any words from the question", async () => {
  const logs = (["error", "warn", "info", "log", "debug"] as const).map((level) => vi.spyOn(console, level).mockImplementation(() => {}));
  const cases: [() => Response, string][] = [
    [failure(402, "billing_error"), "no-credit"],
    [failure(429, "rate_limit_error", { error_code: "enforced_spend_limit_reached" }), "no-credit"],
    [failure(429, "rate_limit_error"), "busy"],
    [failure(529, "overloaded_error"), "busy"],
    [failure(401, "authentication_error"), "bad-key"],
    [failure(403, "permission_error"), "bad-key"],
    [failure(504, "timeout_error"), "slow"],
    [failure(500, "api_error"), "failed"],
    [failure(400, "invalid_request_error"), "failed"],
  ];
  for (const [response, problem] of cases) {
    respond = response;
    const error = await chatModel()!.chat(request()).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ModelError);
    expect(error).toMatchObject({ problem, message: problem });
    expect((error as Error).cause).toBeUndefined();
  }
  const stopped = await chatModel()!.chat(request({ signal: AbortSignal.abort() })).catch((e: unknown) => e);
  expect(stopped).toMatchObject({ problem: "slow" });
  for (const log of logs) expect(log).not.toHaveBeenCalled();
});

it("is off without a key, and for a model whose price is not known", async () => {
  vi.resetModules();
  vi.stubEnv("ASSISTANT_MODEL", "some-other-model");
  expect((await import("@/server/assistant/model")).chatModel()).toBeNull();
  vi.resetModules();
  vi.stubEnv("ASSISTANT_MODEL", "");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  expect((await import("@/server/assistant/model")).chatModel()).toBeNull();
});
