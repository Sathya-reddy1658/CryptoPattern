import Anthropic from "@anthropic-ai/sdk";
import { env } from "../env";
import { isLocal } from "../local";

/*
 * The only file that calls Claude. The key stays here: it is never printed, saved or sent to the browser.
 * Never log a question, an answer or an error message from here: the privacy page promises that no words are kept.
 */

export type Problem = "busy" | "slow" | "no-credit" | "bad-key" | "failed";

/** Says what went wrong and nothing else, so no part of a question can end up in a log. */
export class ModelError extends Error {
  constructor(readonly problem: Problem) {
    super(problem);
    this.name = "ModelError";
  }
}

export interface ChatRequest {
  /** The fixed instructions. Kept the same between questions, so Anthropic can reuse them at a tenth of the price. */
  system: string;
  messages: Anthropic.MessageParam[];
  tools: Anthropic.Tool[];
  mayUseTools: boolean;
  signal: AbortSignal;
  onText: (piece: string) => void;
}

export interface Reply {
  /** Send back unchanged if the conversation goes on: it can hold thinking blocks. */
  content: Anthropic.ContentBlockParam[];
  text: string;
  toolCalls: { id: string; name: string; input: unknown }[];
  stop: "done" | "tools" | "cut-off" | "refused";
  usage: Usage;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
  nanoDollars: number;
}

export interface ChatModel {
  chat(request: ChatRequest): Promise<Reply>;
  /** The most this request can cost, in billionths of a dollar. */
  worstCost(request: Pick<ChatRequest, "system" | "messages" | "tools">): number;
}

/** Billionths of a US dollar per token, for prompts up to 100,000 tokens. Ours stay far below that. Checked on 29 December 2026. */
const PRICES: Record<string, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {
  "claude-haiku-5-5": { input: 100, output: 500, cacheWrite: 125, cacheRead: 10 },
};
/** Thinking counts too. An answer of 120 words needs about 250. */
const MAX_TOKENS = 1500;

function problemOf(error: unknown): Problem {
  if (error instanceof Anthropic.APIConnectionTimeoutError) return "slow";
  if (!(error instanceof Anthropic.APIError)) return "failed";
  const details = (error.error as { error?: { details?: { error_code?: string } } } | undefined)?.error?.details;
  if (error.type === "billing_error" || error.status === 402 || details?.error_code === "enforced_spend_limit_reached") return "no-credit";
  if (error.type === "authentication_error" || error.type === "permission_error" || error.status === 401 || error.status === 403) return "bad-key";
  if (error.type === "rate_limit_error" || error.type === "overloaded_error" || error.status === 429 || error.status === 529) return "busy";
  if (error.type === "timeout_error" || error.status === 504) return "slow";
  return "failed";
}

function claude(apiKey: string, model: string): ChatModel | null {
  const price = PRICES[model];
  // Without a price the spending stop would not work.
  if (!price) return null;
  return {
    worstCost: ({ system, messages, tools }) =>
      // A token is about 4 letters of English. Counting 2 bytes a token leaves room for every other script.
      Math.ceil(Buffer.byteLength(JSON.stringify({ system, messages, tools })) / 2) * price.cacheWrite + MAX_TOKENS * price.output,
    async chat({ system, messages, tools, mayUseTools, signal, onText }) {
      const client = new Anthropic({ apiKey, authToken: null, logLevel: "off", maxRetries: 1, timeout: 30_000 });
      try {
        const stream = client.messages.stream(
          {
            model,
            max_tokens: MAX_TOKENS,
            output_config: { effort: "low" },
            system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
            tools,
            tool_choice: { type: mayUseTools ? "auto" : "none" },
            messages,
          },
          { signal },
        );
        stream.on("text", onText);
        const { content, stop_reason, usage } = await stream.finalMessage();
        const written = usage.cache_creation_input_tokens ?? 0;
        const read = usage.cache_read_input_tokens ?? 0;
        return {
          content: content as Anthropic.ContentBlockParam[],
          text: content.map((b) => (b.type === "text" ? b.text : "")).join(""),
          toolCalls: content.flatMap((b) => (b.type === "tool_use" ? [{ id: b.id, name: b.name, input: b.input }] : [])),
          stop: stop_reason === "tool_use" ? "tools" : stop_reason === "refusal" ? "refused" : stop_reason === "end_turn" ? "done" : "cut-off",
          usage: {
            inputTokens: usage.input_tokens + written + read,
            outputTokens: usage.output_tokens,
            nanoDollars: usage.input_tokens * price.input + written * price.cacheWrite + read * price.cacheRead + usage.output_tokens * price.output,
          },
        };
      } catch (error) {
        throw new ModelError(signal.aborted ? "slow" : problemOf(error));
      }
    },
  };
}

/** Repeats the first passage it was given. */
const fake: ChatModel = {
  worstCost: () => 0,
  async chat({ messages, onText }) {
    const last = messages.at(-1)?.content;
    const passage = /<passage n="1"[^>]*>\n([\s\S]*?)\n<\/passage>/.exec(typeof last === "string" ? last : "")?.[1];
    const text = `Test answer, no AI was used. ${(passage ?? "Nothing matched.").slice(0, 300)} [1]`;
    for (const piece of text.match(/[\s\S]{1,20}/g) ?? []) onText(piece);
    return { content: [{ type: "text", text }], text, toolCalls: [], stop: "done", usage: { inputTokens: 0, outputTokens: 0, nanoDollars: 0 } };
  },
};

/** Null when no model is set up. */
export function chatModel(): ChatModel | null {
  const { ANTHROPIC_API_KEY, ASSISTANT_MODEL, ASSISTANT_FAKE } = env();
  if (ASSISTANT_FAKE === "1" && isLocal()) return fake;
  return ANTHROPIC_API_KEY ? claude(ANTHROPIC_API_KEY, ASSISTANT_MODEL) : null;
}
