import type { SignalEventKind, SignalStatus } from "@/lib/contracts";
import type { Fill } from "./decimal";
import type { CreatedPayload, EventPayload, LogEntry } from "./hash";

/** Percent of the position closed at TP1, TP2 and TP3. */
export const SPLIT = [50, 25, 25] as const;
/** Entry and exit together: 0.1% each, the usual public rate for a small account on a large exchange. */
export const FEES_RATE = "0.002";

export const OPEN_STATUSES = ["waiting", "active", "tp1", "tp2"] as const satisfies SignalStatus[];
export const RUNNING_STATUSES = ["active", "tp1", "tp2"] as const satisfies SignalStatus[];
export const FINISHED_STATUSES = ["tp3", "stopped", "breakeven", "closed", "cancelled"] as const satisfies SignalStatus[];

export interface SignalState {
  plan: CreatedPayload;
  status: SignalStatus;
  fillPrice: string | null;
  currentStop: string | null;
  fills: Fill[];
  /** Percent still open. */
  remaining: number;
  /** Index of the next target. */
  nextTarget: number;
  result: string | null;
  finishedAt: string | null;
}

export type NewEvent = { kind: Exclude<SignalEventKind, "created"> } & Omit<EventPayload, "salt">;

export const isFinished = (s: SignalState) => s.finishedAt !== null;

export function startState(plan: CreatedPayload): SignalState {
  return {
    plan,
    status: "waiting",
    fillPrice: null,
    currentStop: plan.stop,
    fills: [],
    remaining: 100,
    nextTarget: 0,
    result: null,
    finishedAt: null,
  };
}

const AFTER: Record<NewEvent["kind"], SignalStatus | null> = {
  entry: "active",
  tp1: "tp1",
  tp2: "tp2",
  tp3: "tp3",
  stopped: "stopped",
  breakeven: "breakeven",
  trailing_stop: "closed",
  closed_early: "closed",
  cancelled: "cancelled",
  expired: "cancelled",
  note: null,
};

/** The one place that says how an event changes a signal. The tracker, the pages and the results all use it. */
export function applyEvent(state: SignalState, kind: NewEvent["kind"], event: Omit<EventPayload, "salt">): SignalState {
  const status = AFTER[kind];
  if (status === null) return state;
  if (isFinished(state)) throw new Error(`A finished signal cannot get the event ${kind}`);
  const next: SignalState = { ...state, status };
  if (kind === "entry") return { ...next, fillPrice: event.price };
  if (event.closedPercent > 0 && event.price !== null)
    next.fills = [...state.fills, { percent: event.closedPercent, price: event.price }];
  next.remaining = state.remaining - event.closedPercent;
  if (kind === "tp1") return { ...next, currentStop: state.fillPrice, nextTarget: 1 };
  if (kind === "tp2") return { ...next, currentStop: state.plan.targets[0], nextTarget: 2 };
  return { ...next, currentStop: null, result: event.resultAfterFees, finishedAt: event.at };
}

/** Works a signal out again from its log entries, oldest first. */
export function foldEntries(entries: LogEntry[]): SignalState {
  const [created, ...rest] = entries;
  if (created?.kind !== "created") throw new Error("A signal must start with its created entry");
  return rest.reduce(
    (state, e) => applyEvent(state, e.kind as NewEvent["kind"], e.payload as EventPayload),
    startState(created.payload as CreatedPayload),
  );
}
