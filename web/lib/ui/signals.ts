import type { CandleInterval, FullSignal, Locale, Signal, SignalStatus, SignalTab } from "@/lib/contracts";
import { shortDate } from "./i18n";

export const tabOf = (status: SignalStatus): SignalTab => (status === "waiting" ? "waiting" : status === "active" || status === "tp1" || status === "tp2" ? "active" : "closed");
export const isOpen = (s: Signal) => tabOf(s.status) !== "closed";

/** 48777.50 becomes 48,777.50. The digits themselves are never changed. */
export function priceText(value: string | number): string {
  const [whole, part] = String(value).split(".");
  return Number(whole).toLocaleString("en-US") + (part ? `.${part}` : "");
}
export const signedPercent = (v: number, digits = 2) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v * 100).toFixed(digits)}%`;

const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
/** 29 Dec, 1:43 pm, always Indian time. */
export const when = (iso: string) => `${day.format(new Date(iso))}, ${clock.format(new Date(iso))}`;
export const dayOf = (iso: string) => shortDate(iso);

/** How many targets were hit. */
export const targetsHit = (s: FullSignal) => Math.max(0, ...s.events.map((e) => (e.kind === "tp1" ? 1 : e.kind === "tp2" ? 2 : e.kind === "tp3" ? 3 : 0)));

const STEPS: [CandleInterval, number][] = [
  ["15m", 900_000],
  ["1h", 3_600_000],
  ["4h", 14_400_000],
  ["1d", 86_400_000],
  ["1w", 604_800_000],
];
/** Which candles show the whole trade with some of what came before, in at most about 90 candles. */
export function windowFor(s: FullSignal, now: number): { interval: CandleInterval; from: number; to: number; step: number } {
  const start = Date.parse(s.createdAt);
  const end = s.closedAt ? Date.parse(s.closedAt) : now;
  let i = STEPS.findIndex(([name]) => name === s.timeframe);
  // A short trade on big candles is easier to see on smaller ones, and a long one on bigger ones.
  while (i > 0 && (end - start) / STEPS[i][1] < 6) i--;
  while (i < STEPS.length - 1 && (end - start) / STEPS[i][1] > 62) i++;
  const [interval, step] = STEPS[i];
  return { interval, step, from: start - step * 24, to: Math.min(now, end + step * 5) };
}

export const signalWords = {
  en: {
    all: "All",
    coin: "Coin",
    everyCoin: "Every coin",
    now: "Price now",
    last: "Closed at",
    toStop: "to the stop",
    toEntry: "to the entry",
    toTarget: "to TP{n}",
    chart: "Open the chart",
    hide: "Close the chart",
    full: "Whole signal",
    loading: "Loading the board",
    loadingChart: "Loading the candles",
    noChart: "The candles did not load. The levels are still right.",
    late: "The last market check was a while ago. Look at your own chart before you trust a status here.",
    never: "Not checked against the market yet.",
    real: "Real candles from Binance",
    result: "after fees",
    lockedAlt: "Levels are part of PRO",
    lead: "On top right now",
    was: "The latest one that closed",
    off: "Signals are not open yet",
    offText: "The board opens here soon. Until then, learn the setups it will use.",
    offButton: "Start with lesson 1",
    record: "Record",
    back: "All signals",
    paper: "Practise on paper",
    study: "Study it on the chart",
    retry: "Try again",
    failed: "This did not load. Check your internet and try again.",
    posted: "Posted",
  },
  hinglish: {
    all: "Sab",
    coin: "Coin",
    everyCoin: "Har coin",
    now: "Abhi ka price",
    last: "Yahan band hua",
    toStop: "stop tak",
    toEntry: "entry tak",
    toTarget: "TP{n} tak",
    chart: "Chart kholo",
    hide: "Chart band karo",
    full: "Poora signal",
    loading: "Board aa raha hai",
    loadingChart: "Candles aa rahi hain",
    noChart: "Candles nahi aayi. Levels phir bhi sahi hain.",
    late: "Market se aakhri check kaafi pehle hua tha. Yahan ke status par bharosa karne se pehle apna chart dekho.",
    never: "Abhi market se check nahi hua.",
    real: "Asli candles, Binance se",
    result: "fees ke baad",
    lockedAlt: "Levels PRO mein hain",
    lead: "Abhi sabse upar",
    was: "Jo sabse baad mein band hua",
    off: "Signals abhi khule nahi hain",
    offText: "Board jald yahin khulega. Tab tak woh setups seekho jo isme aayenge.",
    offButton: "Lesson 1 se shuru karo",
    record: "Record",
    back: "Saare signals",
    paper: "Paper par practice karo",
    study: "Chart par samjho",
    retry: "Phir se try karo",
    failed: "Yeh load nahi hua. Internet check karo aur phir try karo.",
    posted: "Post hua",
  },
} satisfies Record<Locale, unknown>;
export type SignalWords = (typeof signalWords)["en"];
