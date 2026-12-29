import type { Locale } from "./content";
import type { SignalDirection } from "./signals";

/*
 * The AI assistant. It explains; it never tells anyone what to buy or sell, and it cannot change anything.
 *
 * GET  /api/assistant   is it on, and how many questions are left today
 * POST /api/assistant   ask one question. Answers in one piece, usually within 20 seconds and at most about 45
 *
 * 404 while the owner's switch is off: hide the button. 429 RATE_LIMITED when asked too fast.
 * Running out of daily questions is not an error: the answer then comes from search (see AssistantAnswer.mode).
 * The chat lives only in the browser. Clear it on sign-out. The server keeps a daily count and no words.
 */

export interface AssistantUsage {
  /** Questions a day: guest, free or PRO. */
  limit: number;
  left: number;
  /** Next midnight in India. */
  resetsAt: string;
}

export interface AssistantStatusResponse {
  /** "ai": the model answers. "search": no model is set up, so answers show matching pages. */
  mode: "ai" | "search";
  /** True for PRO: can also explain open signals and the person's own journal. */
  pro: boolean;
  usage: AssistantUsage;
}

export interface AssistantTurn {
  role: "user" | "assistant";
  text: string;
}

export interface AssistantRequest {
  /** 2 to 500 characters. */
  question: string;
  /** Language of the page. The answer follows the language of the question. */
  locale: Locale;
  /** Path of the page they are on, for example "/academy/trends" or "/signals/<id>". */
  page?: string;
  /** What they tapped or selected on it, for "What does this number mean?". Up to 300 characters. */
  focus?: string;
  /** The last few turns, oldest first. Up to 6, each up to 1500 characters. */
  history?: AssistantTurn[];
}

export interface AssistantSource {
  title: string;
  /** Path on this site, already in the right language. */
  path: string;
}

/** Worked out by the site's own calculators, never by the model. Show these numbers as they are. */
export interface AssistantCalculation {
  kind: "position-size" | "profit-loss" | "liquidation";
  /** Ready to show, for example { label: "Position size", value: "₹10,000" }. */
  rows: { label: string; value: string }[];
}

/** Opens the paper order panel filled in. Nothing is placed until the person confirms there. Prices are decimal strings. */
export interface AssistantPaperDraft {
  /** For example "BTCUSDT". */
  symbol: string;
  side: SignalDirection;
  /** Null for a market order. */
  price: string | null;
  stop: string | null;
  /** Up to three, nearest first. */
  targets: string[];
  signalId: string | null;
}

export interface AssistantAnswer {
  /**
   * ai      written by the model. Label it as AI that can be wrong
   * search  the best matching pages, without the model. `reason` says why
   * fixed   a prepared reply, for example to "what should I buy?" or to someone in distress. Does not use up a question
   */
  mode: "ai" | "search" | "fixed";
  /** Only for search. "limit": no questions left today. */
  reason: "off" | "busy" | "slow" | "limit" | "unsure" | null;
  /** Only for fixed. For "support", show nothing cheerful around it and no suggested questions. */
  topic: "advice" | "prediction" | "private" | "pro" | "support" | null;
  /** Plain text. Keep the line breaks. Never treat it as HTML or Markdown. */
  text: string;
  sources: AssistantSource[];
  calculations: AssistantCalculation[];
  paperDraft: AssistantPaperDraft | null;
  usage: AssistantUsage;
}
