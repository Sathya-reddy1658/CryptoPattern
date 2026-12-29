import type Anthropic from "@anthropic-ai/sdk";
import { plan } from "@/config/plan";
import type { AssistantAnswer, AssistantEvent, AssistantRequest, AssistantSource, AssistantTopic, FullSignal, Locale } from "@/lib/contracts";
import { allPages } from "@/lib/seo/content";
import { hasProAccess } from "../billing/access";
import { isEnabled } from "../flags";
import { isProLesson, previewTitle } from "../search/build";
import { pageLeads, pageStart, search, type Hit } from "../search/search";
import type { CurrentUser } from "../session";
import { getSignal, viewerFor } from "../signals/view";
import { brokenRule, cleanAnswer, insideTalk, inventedNumbers, isAboutJournal, languageOf, normalise, topicOf, wantsOpenSignals, withoutPersonalData } from "./guard";
import { chatModel, ModelError, type ChatModel } from "./model";
import { asData, CODES, LOCKED_SIGNAL, passageText, PRO_LESSON, signalText, systemPrompt } from "./prompt";
import { moneyLeft, noteProblem, setAside, settle } from "./spend";
import { journalText, runTool, toolSpecs, type ToolContext } from "./tools";
import { giveBack, takeQuestion, usageOf, usedToday } from "./usage";
import { prepared, searchText } from "./words";

const TOTAL_TIME = 40_000;
const TOOL_ROUNDS = 3;
/** More questions than this at once wait at Anthropic anyway, and each holds memory here. */
const AT_ONCE = 8;
let running = 0;

export interface Asker {
  user: CurrentUser | null;
  /** From usage.ts. */
  subject: string;
}

export type PlanName = keyof typeof plan.assistant;
export const planOf = async (user: CurrentUser | null): Promise<PlanName> => (!user ? "guest" : (await hasProAccess(user)) ? "pro" : "free");

export const aiReady = async () => chatModel() !== null && (await moneyLeft());

type Emit = (event: Extract<AssistantEvent, { type: "text" | "reset" }>) => void;
type Partial = Pick<AssistantAnswer, "mode" | "text"> & globalThis.Partial<AssistantAnswer>;

export async function answerQuestion(asked: AssistantRequest, { user, subject }: Asker, emit: Emit, left: AbortSignal): Promise<AssistantAnswer> {
  const question = withoutPersonalData(asked.question);
  const language = languageOf(question, asked.locale);
  const page = asked.page ?? "";
  const planName = await planOf(user);
  const pro = planName === "pro";
  const limit = plan.assistant[planName];

  const finish = async (answer: Partial): Promise<AssistantAnswer> => ({
    ...{ reason: null, topic: null, sources: [], calls: [], calculations: [], paperDraft: null, cutOff: false, fromJournal: false },
    ...answer,
    usage: usageOf(await usedToday(subject), limit),
  });
  const fixed = (topic: AssistantTopic) => finish({ mode: "fixed", ...prepared(topic, language) });

  // These never reach the model, never count, and work with no questions left.
  const topic = topicOf(question);
  if (topic) return fixed(topic);

  const aboutJournal = isAboutJournal(question, page);
  if (aboutJournal && !pro) return fixed("journalNeedsPro");

  if (!pro && wantsOpenSignals(question) && (await isEnabled("public_signals"))) return fixed("lockedSignal");

  const { hits, best } = await passagesFor(question, asked, language, pro);
  const searchOnly = (reason: NonNullable<AssistantAnswer["reason"]>) =>
    finish({ mode: "search", reason, text: searchText(reason, language, planName, limit, best.length > 0), sources: sourcesOf(best).slice(0, 4) });

  const model = chatModel();
  if (!model || !(await moneyLeft())) return searchOnly("off");
  if (aboutJournal && !asked.allowJournal) return fixed("journalConsent");

  const signal = await signalOn(page, user);
  if (hits.length === 0 && !signal && !aboutJournal) return fixed("notFound");

  if (running >= AT_ONCE) return searchOnly("busy");
  if (!(await takeQuestion(subject, limit))) return searchOnly("limit");
  running++;
  try {
    // An earlier answer about the journal holds journal data, and each time needs its own yes.
    const history = (asked.history ?? []).filter((t) => !t.fromJournal || (pro && asked.allowJournal)).map((t) => ({ role: t.role, content: withoutPersonalData(t.text) }));
    const context: ToolContext = {
      user,
      pro,
      language,
      signalsOn: await isEnabled("public_signals"),
      signal: signal === "locked" ? null : signal,
      asked: [...history.filter((t) => t.role === "user").map((t) => t.content), question, asked.focus ?? ""].join("\n"),
      given: { text: "" },
      calculations: [],
      paperDraft: null,
    };
    const data = [
      `Page they are on: ${asData(titleOf(page) ?? "not a lesson page")}`,
      isProLesson(page) && !pro && PRO_LESSON,
      signal === "locked" && LOCKED_SIGNAL,
      context.signal && `<signal>\n${withoutPersonalData(signalText(context.signal))}\n</signal>`,
      aboutJournal && `<journal>\n${asData(await journalText(user!))}\n</journal>`,
      ...hits.map((h, i) => passageText(h, i + 1)),
      asked.focus && `<selected>\n${asData(withoutPersonalData(asked.focus))}\n</selected>`,
      `<question>\n${asData(question)}\n</question>`,
    ]
      .filter(Boolean)
      .join("\n\n");
    context.given.text = [data, ...history.map((t) => t.content)].join("\n");
    // The API wants the first turn to be the person's.
    const firstAsked = history.findIndex((t) => t.role === "user");
    const messages: Anthropic.MessageParam[] = [...(firstAsked < 0 ? [] : history.slice(firstAsked)), { role: "user", content: data }];

    const result = await converse(model, messages, context, hits.some((h) => isNamedIn(h.path, question)), emit, AbortSignal.any([left, AbortSignal.timeout(TOTAL_TIME)]));
    if ("text" in result)
      return await finish({
        mode: "ai",
        text: result.text,
        cutOff: result.cutOff,
        fromJournal: aboutJournal || (asked.history ?? []).some((t) => t.fromJournal && asked.allowJournal),
        sources: citedSources(result.cited, hits),
        calculations: context.calculations,
        paperDraft: context.paperDraft,
      });
    // Someone who left chose to stop, so that question counts. Everything else that is not an answer does not.
    if (!left.aborted) await giveBack(subject);
    if ("topic" in result) return await fixed(result.topic);
    return await searchOnly(result.reason);
  } catch (error) {
    await giveBack(subject);
    throw error;
  } finally {
    running--;
  }
}

type Result =
  | { text: string; cited: number[]; cutOff: boolean }
  | { topic: AssistantTopic }
  | { reason: "off" | "busy" | "slow" | "failed" | "unsure" };

/** Asks the model, runs its tools, and checks every word before it is shown. */
async function converse(model: ChatModel, messages: Anthropic.MessageParam[], context: ToolContext, hasOwnPage: boolean, emit: Emit, signal: AbortSignal): Promise<Result> {
  const system = systemPrompt(context.language);
  const tools = toolSpecs(context);
  let retried = false;
  let toolRounds = 0;
  for (;;) {
    const worst = model.worstCost({ system, messages, tools });
    const day = await setAside(worst);
    if (!day) {
      await noteProblem("daily-stop");
      return { reason: "off" };
    }
    const shown = checkedStream(context, emit);
    let reply;
    try {
      reply = await model.chat({ system, messages, tools, mayUseTools: toolRounds < TOOL_ROUNDS, signal, onText: shown.add });
    } catch (error) {
      const problem = error instanceof ModelError ? error.problem : "failed";
      if (!signal.aborted || problem !== "slow") await noteProblem(problem);
      return { reason: problem === "no-credit" || problem === "bad-key" ? "off" : problem };
    }
    await settle(day, worst, reply.usage);

    if (reply.stop === "refused") return { reason: "unsure" };
    if (reply.stop === "tools" && reply.toolCalls.length > 0) {
      shown.reset();
      toolRounds++;
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const call of reply.toolCalls.slice(0, 5))
        results.push({ type: "tool_result", tool_use_id: call.id, content: asData(await runTool(call.name, call.input, context)) });
      for (const call of reply.toolCalls.slice(5))
        results.push({ type: "tool_result", tool_use_id: call.id, content: "Not done: too many at once.", is_error: true });
      messages = [...messages, { role: "assistant", content: reply.content }, { role: "user", content: results }];
      continue;
    }

    const code = /\bREPLY_[A-Z]+\b/.exec(reply.text)?.[0];
    if (code) {
      const topic = CODES[code] ?? "notFound";
      if ((topic !== "notFound" && topic !== "offTopic") || !hasOwnPage || retried) return { topic };
      // Now and then the model gives up on "What is a stop loss?" with that very page in front of it.
      retried = true;
      shown.reset();
      messages = [
        ...messages,
        { role: "assistant", content: reply.content },
        { role: "user", content: "Look again: one of the passages is about exactly this. Answer the question from it. All the rules still hold." },
      ];
      continue;
    }
    const text = withoutMarks(cleanAnswer(reply.text));
    if (!text) return { reason: "failed" };
    if (leaksPrompt(text, system)) return { topic: "otherPeople" };
    const broken = brokenRule(text);
    const invented = inventedNumbers(text, context.given.text);
    const inside = insideTalk(text);
    if (!broken && invented.length === 0 && !inside)
      return { text, cited: [...reply.text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])), cutOff: reply.stop === "cut-off" };
    if (retried) return broken ? { topic: broken } : { reason: "unsure" };
    retried = true;
    shown.reset();
    messages = [
      ...messages,
      { role: "assistant", content: reply.content },
      {
        role: "user",
        content: broken
          ? "That answer broke a rule: it reads like a promise, a prediction, or telling them what to do with their money. Write it again as an explanation only."
          : invented.length === 0
            ? `The person must not hear about passages, tools, or what you were or were not given. Write the whole answer again without this, and without saying that anything is missing: "${inside}"`
            : `These numbers are not in what you were given: ${invented.join(", ")}. Write the answer again without them. Do not work anything out yourself.`,
      },
    ];
  }
}

const withoutMarks = (text: string) => text.replace(/[ \t]*\[\d+(?:\s*,\s*\d+)*\]/g, "").trim();

/** Sends the answer on sentence by sentence, and only sentences that pass. After one that fails, nothing more is sent. */
function checkedStream(context: ToolContext, emit: Emit) {
  const system = systemPrompt(context.language);
  let raw = "";
  let sent = "";
  let blocked = false;
  return {
    add(piece: string) {
      raw += piece;
      if (blocked) return;
      const ends = [...raw.matchAll(/[.!?](?:\s*\[\d+\])*(?=\s)|\n/g)].at(-1);
      if (!ends) return;
      const part = raw.slice(0, ends.index + ends[0].length);
      const text = withoutMarks(cleanAnswer(part));
      if (/REPLY_/.test(part) || leaksPrompt(text, system) || brokenRule(text) || inventedNumbers(text, context.given.text).length > 0 || insideTalk(text) || !text.startsWith(sent)) {
        blocked = true;
        return;
      }
      if (text.length === sent.length) return;
      emit({ type: "text", text: text.slice(sent.length) });
      sent = text;
    },
    reset() {
      if (sent) emit({ type: "reset" });
      sent = "";
    },
  };
}

/** Eight words in a row from the instructions. */
function leaksPrompt(text: string, system: string): boolean {
  const list = normalise(text).split(" ");
  const own = normalise(system);
  for (let i = 0; i + 8 <= list.length; i++) if (own.includes(list.slice(i, i + 8).join(" "))) return true;
  return false;
}

const POINTS_AT_PAGE = /\b(this|these|here|page|above|it|yeh|ye|yahan|isko|iska|iski|isme|ismein|in|short version|biggest mistake|do first)\b/;

/** `hits` are for the model. `best` is what search alone would show. */
async function passagesFor(question: string, asked: AssistantRequest, language: Locale, pro: boolean) {
  const page = asked.page ?? "";
  const focus = asked.focus ? ` ${withoutPersonalData(asked.focus)}` : "";
  const [start, found] = await Promise.all([
    page && POINTS_AT_PAGE.test(normalise(question)) ? pageStart(page, { pro, limit: 2 }) : [],
    search(question + focus, language, { pro, page, limit: 5 }),
  ]);
  const before = asked.history?.findLast((t) => t.role === "user");
  // "And the other one?" makes sense only with the question before it.
  const earlier = found.length < 2 && before ? await search(withoutPersonalData(before.text), language, { pro, page, limit: 3 }) : [];
  const leads = await pageLeads([...new Set([...found, ...earlier].map((h) => h.path))].slice(0, 3), { pro });
  const seen = new Set<string>();
  const hits = [...start, ...leads, ...found, ...earlier].filter((h) => {
    const key = `${h.path}|${h.heading}|${h.body}`;
    return !seen.has(key) && seen.add(key);
  });
  return { hits: hits.slice(0, 8), best: found.length > 0 ? found : hits };
}

/** "What is a stop loss?" names the page /academy/glossary/stop-loss. */
function isNamedIn(path: string, question: string): boolean {
  const asked = new Set(normalise(question).split(/[ .]+/));
  const name = path.split("/").at(-1)!.split("-");
  return name.every((word) => asked.has(word));
}

function sourcesOf(hits: Hit[]): AssistantSource[] {
  return [...new Map(hits.map((h) => [h.path, { title: h.title, path: h.path }])).values()];
}
/** The pages the answer names, or the best two. */
function citedSources(cited: number[], hits: Hit[]): AssistantSource[] {
  const named = cited.flatMap((n) => hits[n - 1] ?? []);
  return named.length > 0 ? sourcesOf(named).slice(0, 4) : sourcesOf(hits).slice(0, 2);
}

const pageAt = (path: string) => allPages().find((p) => p.path === path);
const titleOf = (path: string) => pageAt(path)?.frontmatter.title ?? previewTitle(path);

/** The signal on the page they are on. "locked" when this person may not see its numbers: then the model does not get them either. */
async function signalOn(page: string, user: CurrentUser | null): Promise<FullSignal | "locked" | null> {
  const id = /^(?:\/hinglish)?\/signals\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/?$/.exec(page)?.[1];
  if (!id || !(await isEnabled("public_signals"))) return null;
  const found = await getSignal(id, await viewerFor(user));
  return found?.locked ? "locked" : found;
}
