import { z } from "zod";
import type { JournalMistake } from "@/lib/contracts";
import { price } from "../signals/input";

const MISTAKES = [
  "no-plan",
  "no-stop",
  "moved-stop",
  "too-big",
  "entered-late",
  "closed-early",
  "revenge-trade",
  "other",
] as const satisfies JournalMistake[];

const DAY = 86_400_000;
const FIRST_DAY = Date.UTC(2009, 0, 1);
/** A little into the future is fine: phone clocks are often wrong. */
const time = z.iso
  .datetime({ offset: true })
  .transform((v) => new Date(v))
  .refine((d) => d.getTime() >= FIRST_DAY && d.getTime() <= Date.now() + DAY, "must be a date in the past");
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((v) => v || null);
const rupees = z.number().max(1e12);

export const tradeInput = z
  .object({
    market: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9/\-.:_]{2,20}$/, "use a name like BTC/USDT"),
    direction: z.enum(["long", "short"]),
    openedAt: time,
    closedAt: time.nullable(),
    entry: price,
    exit: price.nullable(),
    stop: price.nullable(),
    amount: rupees.positive().nullable(),
    fees: rupees.nonnegative().nullable(),
    setup: optionalText(60),
    mistakes: z
      .array(z.enum(MISTAKES))
      .max(MISTAKES.length)
      .transform((list) => [...new Set(list)]),
    note: optionalText(2000),
    signalId: z.uuid().nullable(),
    paper: z.boolean().default(false),
  })
  .superRefine((t, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if ((t.closedAt === null) !== (t.exit === null)) issue("exit", "add both the closing time and the exit price, or neither");
    if (t.closedAt && t.closedAt < t.openedAt) issue("closedAt", "must be after the opening time");
    if (t.fees !== null && t.amount === null) issue("fees", "add the amount too");
  });

export type TradeInput = z.output<typeof tradeInput>;

export const paperParam = z.enum(["true", "false"]).transform((v) => v === "true");
