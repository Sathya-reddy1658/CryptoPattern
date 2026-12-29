import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { AssistantCalculation, AssistantPaperDraft, FullSignal, JournalGroup, Locale } from "@/lib/contracts";
import { percent, rupees } from "@/lib/ui/i18n";
import { MAINTENANCE, positionSize, wipeOutPrice } from "@/lib/ui/money";
import { journalStats, listTrades } from "../journal/journal";
import { SYMBOL_LIST } from "../market/symbols";
import { getRiskSettings } from "../risk-settings";
import { search } from "../search/search";
import type { CurrentUser } from "../session";
import { FEES_RATE } from "../signals/state";
import { listSignals } from "../signals/view";
import { normalise, numbersIn, withoutPersonalData } from "./guard";
import { passageText, signalText } from "./prompt";

/*
 * Everything the model can do. All of it only reads or calculates. There is no tool that saves, sends, opens an
 * address or runs anything, so the worst a tricked model can do is write a bad text, which guard.ts then checks.
 */

export interface ToolContext {
  user: CurrentUser | null;
  pro: boolean;
  language: Locale;
  signalsOn: boolean;
  /** The signal page they are on, if they may see it. */
  signal: FullSignal | null;
  /** What the person wrote, now and earlier. */
  asked: string;
  /** Everything the model has been given so far. Tools add to it. */
  given: { text: string };
  calculations: AssistantCalculation[];
  paperDraft: AssistantPaperDraft | null;
}

const number = z.coerce.number().positive().max(1e12);
const side = z.enum(["long", "short"]);
const price = z.coerce.number().positive().max(1e12);
/** A price without 1e-7 or rounding tails. */
const plain = (n: number) => n.toLocaleString("en-US", { useGrouping: false, maximumSignificantDigits: 12, maximumFractionDigits: 12 });
const shown = (n: number) => n.toLocaleString("en-IN", { maximumSignificantDigits: 7 });

interface Tool<S extends z.ZodType> {
  description: string;
  input: S;
  available?: (c: ToolContext) => boolean;
  run: (input: z.output<S>, c: ToolContext) => Promise<string> | string;
}
const tool = <S extends z.ZodType>(t: Tool<S>) => t as unknown as Tool<z.ZodType>;

/** The model may not fill in a number the person never gave: it has to ask. */
function unknownNumbers(values: number[], c: ToolContext): string | null {
  const known = new Set(numbersIn(`${c.asked} ${c.signal ? signalText(c.signal) : ""}`));
  const missing = values.filter((v) => !known.has(v));
  return missing.length > 0 ? `Not done: the person did not give ${missing.join(", ")}. Ask them for the missing numbers. Do not guess.` : null;
}

function record(c: ToolContext, kind: AssistantCalculation["kind"], rows: [string, string][]): string {
  c.calculations.push({ kind, rows: rows.map(([label, value]) => ({ label, value })) });
  return rows.map(([label, value]) => `${label}: ${value}`).join("\n");
}

const LABELS = {
  en: { risk: "Lost if the stop is hit", size: "Trade size", units: "Coins", distance: "Stop distance", borrowed: "Bigger than the account, needs borrowed money", yes: "Yes", before: "Result before fees", fees: "Fees", after: "Result after fees", price: "Rough liquidation price", away: "Distance from entry", none: "Not reached without leverage" },
  hinglish: { risk: "Stop laga to jaayega", size: "Trade size", units: "Coins", distance: "Stop kitni door", borrowed: "Account se bada, udhaar lagega", yes: "Haan", before: "Fees se pehle result", fees: "Fees", after: "Fees ke baad result", price: "Lagbhag liquidation price", away: "Entry se kitni door", none: "Bina leverage nahi hoga" },
} as const;

const TOOLS = {
  search_site: tool({
    description: "Find more passages from this site's lessons, patterns, guides and glossary.",
    input: z.object({ query: z.string().min(2).max(200) }),
    run: async ({ query }, c) => {
      const hits = await search(query, c.language, { pro: c.pro, limit: 3 });
      return hits.length > 0 ? hits.map((h) => passageText(h)).join("\n\n") : "Nothing found.";
    },
  }),
  position_size: tool({
    description: "Trade size from account size in rupees, percent of the account the person accepts losing, entry price and stop price.",
    input: z.object({ account: number, risk_percent: number.max(100), entry: price, stop: price }),
    run: async (i, c) => {
      const saved = c.pro && c.user ? await getRiskSettings(c.user.id) : null;
      const values = [i.account, i.risk_percent, i.entry, i.stop].filter(
        (v) => !(saved && (v === saved.accountSize || v === saved.riskPerTrade * 100)),
      );
      const missing = unknownNumbers(values, c);
      if (missing) return missing;
      const r = positionSize(i.account, i.risk_percent, i.entry, i.stop);
      if (!r) return "Not possible: entry and stop must be different.";
      const l = LABELS[c.language];
      return record(c, "position-size", [
        [l.risk, rupees(r.risk)],
        [l.size, rupees(r.position)],
        [l.units, shown(r.units)],
        [l.distance, percent(r.stopDistance, 2)],
        ...(r.needsBorrowing ? [[l.borrowed, l.yes] as [string, string]] : []),
      ]);
    },
  }),
  profit_loss: tool({
    description: "Result of a trade in rupees after fees. amount is the trade size in rupees. fees_percent covers entry and exit together; leave it out if not given.",
    input: z.object({ amount: number, entry: price, exit: price, side, fees_percent: z.coerce.number().min(0).max(10).optional() }),
    run: (i, c) => {
      const missing = unknownNumbers([i.amount, i.entry, i.exit, ...(i.fees_percent ? [i.fees_percent] : [])], c);
      if (missing) return missing;
      const rate = i.fees_percent === undefined ? Number(FEES_RATE) : i.fees_percent / 100;
      const before = i.amount * (i.exit / i.entry - 1) * (i.side === "long" ? 1 : -1);
      const l = LABELS[c.language];
      return record(c, "profit-loss", [
        [l.before, rupees(before)],
        [`${l.fees} (${percent(rate, 2)})`, rupees(i.amount * rate)],
        [l.after, rupees(before - i.amount * rate)],
      ]);
    },
  }),
  liquidation: tool({
    description: "Rough price at which the exchange closes a leveraged trade by force.",
    input: z.object({ entry: price, leverage: number.max(200), side }),
    run: (i, c) => {
      const missing = unknownNumbers([i.entry, i.leverage], c);
      if (missing) return missing;
      const at = wipeOutPrice(i.entry, i.leverage, i.side);
      const l = LABELS[c.language];
      return record(c, "liquidation", at === null ? [[l.price, l.none]] : [[l.price, shown(at)], [l.away, percent(Math.abs(at / i.entry - 1), 2)], ["Maintenance", percent(MAINTENANCE, 1)]]);
    },
  }),
  open_signals: tool({
    description: "The signals on this site that are open now, with entry, stop, targets and reason.",
    input: z.object({}),
    available: (c) => c.pro && c.signalsOn,
    run: async (_, c) => {
      const lists = await Promise.all((["active", "waiting"] as const).map((status) => listSignals({ status }, { seesAll: c.pro })));
      const open = lists.flatMap((l) => l.signals).slice(0, 8);
      return open.length > 0 ? open.map((s) => (s.locked ? "" : signalText(s))).join("\n\n") : "No signals are open now.";
    },
  }),
  fill_paper_order: tool({
    description: "Fill in a paper (virtual money) order form for the person to check and confirm. Only with values the person or the signal on this page gave.",
    input: z.object({ coin: z.string().max(20), side, price: price.nullish(), stop: price.nullish(), targets: z.array(price).max(3).default([]) }),
    run: (i, c) => {
      const symbol = SYMBOL_LIST.find((s) => s === i.coin.toUpperCase().replace(/[^A-Z0-9]/g, "") || s === `${i.coin.toUpperCase()}USDT`);
      if (!symbol) return "Not done: this coin is not available for paper trading here.";
      const coin = symbol.replace(/USDT$/, "").toLowerCase();
      const fromSignal = c.signal?.symbol === symbol && c.signal.direction === i.side;
      const text = normalise(c.asked);
      const named = new RegExp(`\\b(${coin}|${symbol.toLowerCase()}${coin === "btc" ? "|bitcoin" : coin === "eth" ? "|ethereum" : ""})\\b`).test(text);
      const sideGiven = (i.side === "long" ? /\b(long|buy|kharid\w*)\b/ : /\b(short|sell|bech\w*)\b/).test(text);
      if (!fromSignal && !(named && sideGiven)) return "Not done: ask the person which coin, and whether long or short. Never choose for them.";
      const missing = unknownNumbers([i.price, i.stop, ...i.targets].filter((v) => v !== null && v !== undefined), c);
      if (missing) return missing;
      const sign = i.side === "long" ? 1 : -1;
      const targets = [...i.targets].sort((a, b) => (a - b) * sign);
      const entry = i.price ?? null;
      if ((entry && i.stop && (entry - i.stop) * sign <= 0) || (entry && targets.some((t) => (t - entry) * sign <= 0)))
        return "Not done: the stop must be on the losing side of the entry and targets on the winning side. Tell the person.";
      c.paperDraft = {
        symbol,
        side: i.side,
        price: entry === null ? null : plain(entry),
        stop: i.stop ? plain(i.stop) : null,
        targets: targets.map(plain),
        signalId: fromSignal ? c.signal!.id : null,
      };
      return "The form is ready to open. Nothing is placed. Tell the person to check it and press the button themselves.";
    },
  }),
};

/** Read only after the person said yes for this question. Not a tool, so the model cannot ask for it by itself. */
export async function journalText(user: CurrentUser): Promise<string> {
  const [stats, { trades }] = await Promise.all([journalStats(user.id, false), listTrades(user, { paper: false })]);
  if (trades.length === 0) return "The journal has no real trades yet.";
  const line = (g: JournalGroup, name = g.key ?? "none written") =>
    `${name}: ${g.trades} trades, ${g.wins} wins, average ${percent(g.averageResult, 2)}${g.totalAmount === null ? "" : `, total ${rupees(g.totalAmount)}`}${g.averageR === null ? "" : `, average ${g.averageR}R`}`;
  return withoutPersonalData(
    [
      stats.all ? line(stats.all, "All closed trades") : "No trade is closed yet.",
      `By setup:\n${stats.bySetup.slice(0, 6).map((g) => line(g)).join("\n")}`,
      `By mistake:\n${stats.byMistake.slice(0, 8).map((g) => line(g)).join("\n")}`,
      `Last trades:\n${trades
        .slice(0, 10)
        .map((t) => `${t.openedAt.slice(0, 10)} ${t.market} ${t.direction} entry ${t.entry} stop ${t.stop ?? "none"} exit ${t.exit ?? "still open"}${t.result === null ? "" : ` result ${percent(t.result, 2)}`} setup ${t.setup ?? "-"} mistakes ${t.mistakes.join(" ") || "-"} note: ${(t.note ?? "-").slice(0, 200)}`)
        .join("\n")}`,
      (stats.all?.trades ?? 0) < 10 ? "Fewer than 10 closed trades: too few to judge. Say so." : "",
    ].join("\n\n"),
  );
}

type ToolName = keyof typeof TOOLS;
const usable = (c: ToolContext) => (Object.keys(TOOLS) as ToolName[]).filter((name) => TOOLS[name].available?.(c) ?? true);

export const toolSpecs = (c: ToolContext): Anthropic.Tool[] =>
  usable(c).map((name) => ({ name, description: TOOLS[name].description, input_schema: z.toJSONSchema(TOOLS[name].input, { io: "input" }) as Anthropic.Tool.InputSchema }));

/** Runs one tool. Whether it is allowed is checked here again, because the model can name any tool it likes. */
export async function runTool(name: string, input: unknown, c: ToolContext): Promise<string> {
  const known = usable(c).find((n) => n === name);
  if (!known) return "This tool does not exist.";
  const parsed = TOOLS[known].input.safeParse(input ?? {});
  if (!parsed.success) return `Wrong input: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`;
  const result = await TOOLS[known].run(parsed.data, c);
  c.given.text += `\n${result}`;
  return result;
}
