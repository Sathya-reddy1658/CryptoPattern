import type { ApiError } from "./api";
import type { Locale } from "./content";
import type { SignalDirection } from "./signals";

/*
 * The AI assistant. It explains; it never tells anyone what to buy or sell, and it cannot change anything.
 *
 * GET  /api/assistant   is it on, and how many questions are left today
 * POST /api/assistant   ask one question. At most about 45 seconds
 *
 * POST answers in one piece (AssistantAnswer), or in pieces when sent with "Accept: application/x-ndjson": then each
 * line is one AssistantEvent. Every sentence is checked before it is sent. The last line is always "done" or "error":
 * replace everything shown so far with done.answer, because a later check can still change the answer.
 *
 * Questions are answered by Claude, made by Anthropic, a company in the USA. So nobody can ask before they were told
 * and confirmed that they are 18 or older. Until then POST answers 403 CONSENT_REQUIRED, for guests too:
 *
 * POST /api/assistant/consent   saves both, with the version of the notice. Then ask. Answers AssistantStatusResponse
 *
 * 404 while the owner's switch is off: hide the button. 429 RATE_LIMITED when asked too fast.
 * Running out of daily questions is not an error: the answer then comes from search (see AssistantAnswer.mode).
 * The chat lives only in the browser. Clear it on sign-out. The server keeps a daily count and no words.
 */

export interface AssistantConsentRequest {
  /** The version the person was shown: ASSISTANT_NOTICE_VERSION in config/assistant.ts. An old one is refused, so load the page again. */
  noticeVersion: string;
  /** They ticked "I am 18 or older". Only needed when consent.askAge is true. */
  ageConfirmed?: boolean;
}

export interface AssistantUsage {
  /** Questions a day: guest, free or PRO. */
  limit: number;
  left: number;
  /** Next midnight in India. */
  resetsAt: string;
}

export interface AssistantStatusResponse {
  /** "ai": the model answers. "search": there is no key, or today's money is used up, so answers show matching pages. */
  mode: "ai" | "search";
  /** True for PRO: can also explain open signals and the person's own journal. */
  pro: boolean;
  /** Show the notice first when `needed`. With `askAge`, also ask them to confirm 18 or older (their account does not say it yet). */
  consent: { needed: boolean; askAge: boolean };
  usage: AssistantUsage;
}

export interface AssistantTurn {
  role: "user" | "assistant";
  text: string;
  /** Copy it from the answer (AssistantAnswer.fromJournal). Such a turn is left out unless allowJournal is true again. */
  fromJournal?: boolean;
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
  /** The person said yes to sending their journal to Anthropic (see topic "journalConsent"). For this question only. */
  allowJournal?: boolean;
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

/** Names of the prepared replies in content/<locale>/copy/assistant.json: refusals, distress, and journalConsent. */
export type AssistantTopic =
  | "whatToBuy"
  | "howMuchMoney"
  | "prediction"
  | "profit"
  | "lockedSignal"
  | "lockedLesson"
  | "journalNeedsPro"
  | "placeTrade"
  | "otherPeople"
  | "notFound"
  | "offTopic"
  /** Someone in distress. Show nothing cheerful around these three, and no suggested questions. */
  | "loss"
  | "heavy"
  | "debt"
  /** The question needs the journal. Show yes and no; on yes, send it again with allowJournal: true. */
  | "journalConsent";

export interface AssistantAnswer {
  /**
   * ai      written by the model. Label it as AI that can be wrong
   * search  the best matching pages, without the model. `reason` says why
   * fixed   a prepared reply, for example to "what should I buy?" or to someone in distress. Does not use up a question
   */
  mode: "ai" | "search" | "fixed";
  /** Only for search. "limit": no questions left today. "off": see AssistantStatusResponse.mode. */
  reason: "off" | "busy" | "slow" | "failed" | "limit" | "unsure" | null;
  /** Only for fixed: which prepared reply it is. */
  topic: AssistantTopic | null;
  /** Plain text. Keep the line breaks. Never treat it as HTML or Markdown. */
  text: string;
  /** The answer stops in the middle: show copy errors.partial. */
  cutOff: boolean;
  /** The journal was read for this answer. */
  fromJournal: boolean;
  sources: AssistantSource[];
  /** Phone buttons, only for topic "heavy". `href` starts with tel: */
  calls: { label: string; href: string }[];
  calculations: AssistantCalculation[];
  paperDraft: AssistantPaperDraft | null;
  usage: AssistantUsage;
}

export type AssistantEvent =
  /** The next checked piece. Add it to the end. */
  | { type: "text"; text: string }
  /** Clear what was shown: the answer starts again. */
  | { type: "reset" }
  | { type: "done"; answer: AssistantAnswer }
  | { type: "error"; error: ApiError["error"] };
