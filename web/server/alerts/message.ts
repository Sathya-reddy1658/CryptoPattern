import type { Locale, SignalEventKind } from "@/lib/contracts";
import { coinOf } from "../market/symbols";
import type { EventPayload, LogEntry } from "../signals/hash";
import { foldEntries } from "../signals/state";

type Mailed = Exclude<SignalEventKind, "note">;

const WHAT: Record<Locale, Record<Mailed, string>> = {
  en: {
    created: "New signal",
    entry: "Entry reached",
    tp1: "TP1 hit, half closed",
    tp2: "TP2 hit, another quarter closed",
    tp3: "TP3 hit, trade finished",
    stopped: "Stop hit, trade finished",
    breakeven: "The rest closed at entry, trade finished",
    trailing_stop: "The rest closed at TP1, trade finished",
    closed_early: "Closed early, trade finished",
    cancelled: "Cancelled before entry",
    expired: "Entry not reached in time, signal ended",
  },
  hinglish: {
    created: "Naya signal",
    entry: "Entry aa gayi",
    tp1: "TP1 hit, aadha close",
    tp2: "TP2 hit, ek chauthai aur close",
    tp3: "TP3 hit, trade khatam",
    stopped: "Stop hit, trade khatam",
    breakeven: "Baaki entry price par close, trade khatam",
    trailing_stop: "Baaki TP1 par close, trade khatam",
    closed_early: "Pehle hi close kiya, trade khatam",
    cancelled: "Entry se pehle cancel",
    expired: "Entry time par nahi aayi, signal khatam",
  },
};

const WORDS = {
  en: {
    price: "Price",
    entry: "Entry",
    stop: "Stop",
    stopNow: "Stop now",
    targets: "Targets",
    result: "Result after fees, without leverage",
    time: "Time",
    open: "See the full signal",
    note: "For education, not financial advice. Prices may have moved since.",
    off: "Turn off these emails",
  },
  hinglish: {
    price: "Price",
    entry: "Entry",
    stop: "Stop",
    stopNow: "Abhi stop",
    targets: "Targets",
    result: "Fees ke baad result, bina leverage",
    time: "Time",
    open: "Poora signal dekho",
    note: "Seekhne ke liye hai, financial advice nahi. Price ab tak badal chuka ho sakta hai.",
    off: "Ye emails band karo",
  },
} as const;

const india = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

/**
 * The email for the last of these entries. They must stop at that entry: then a retry gives exactly the same text,
 * which the email company needs to recognise it as the same email.
 */
export function signalMessage(entries: LogEntry[], locale: Locale, siteUrl: string, offPath: string) {
  const last = entries.at(-1)!;
  if (last.kind === "note") throw new Error("Notes are not emailed");
  const { plan, status, currentStop, result } = foldEntries(entries);
  const words = WORDS[locale];
  const event = last.kind === "created" ? null : (last.payload as EventPayload);
  const what = WHAT[locale][last.kind];
  const at = event ? new Date(event.at) : last.createdAt;
  const percent = result === null ? null : `${Number(result) > 0 ? "+" : ""}${(Number(result) * 100).toFixed(2)}%`;
  const lines = [
    `${coinOf(plan.symbol)} ${plan.direction}, ${plan.timeframe}: ${what}`,
    "",
    event?.price && `${words.price}: ${event.price}`,
    (status === "waiting" || last.kind === "entry") && `${words.entry}: ${plan.entry}\n${words.stop}: ${plan.stop}\n${words.targets}: ${plan.targets.join(" / ")}`,
    (last.kind === "tp1" || last.kind === "tp2") && currentStop && `${words.stopNow}: ${currentStop}`,
    percent && `${words.result}: ${percent}`,
    `${words.time}: ${india.format(at)} IST`,
    (last.kind === "created" ? plan.reason : event?.text) && `\n${last.kind === "created" ? plan.reason : event!.text}`,
    `\n${words.open}: ${siteUrl}${locale === "hinglish" ? "/hinglish" : ""}/signals/${last.signalId}`,
    `\n${words.note}`,
    `${words.off}: ${siteUrl}${offPath}`,
  ];
  return {
    subject: `${coinOf(plan.symbol)} ${plan.direction}: ${what}`,
    text: lines.filter((l) => l !== null && l !== undefined && l !== false).join("\n"),
  };
}
