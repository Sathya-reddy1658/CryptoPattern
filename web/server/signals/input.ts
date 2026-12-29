import { z } from "zod";
import type { CandleInterval } from "@/lib/contracts";
import { SYMBOL_LIST } from "../market/symbols";

/** A price typed as plain digits, saved without extra zeros so equal prices look equal. */
export const price = z
  .string()
  .trim()
  .regex(/^\d{1,12}(\.\d{1,12})?$/, "use plain digits, for example 64250.5")
  .transform((v) => {
    const [whole, fraction = ""] = v.split(".");
    const cleanFraction = fraction.replace(/0+$/, "");
    return whole.replace(/^0+(?=\d)/, "") + (cleanFraction && `.${cleanFraction}`);
  })
  .refine((v) => v !== "0", "must be more than zero");

const confirmed = z.literal("yes", "confirm first: this can never be edited or deleted");
const text = (max: number) => z.string().trim().min(3, "write a few words").max(max);

export const TIMEFRAMES = ["15m", "1h", "4h", "1d", "1w"] as const satisfies CandleInterval[];
/** How long a signal may wait for its entry, in hours. */
export const WAIT_HOURS = ["24", "72", "168", "336", "720"] as const;

export const signalForm = z
  .object({
    /** Made when the page opens, so sending the form twice saves one signal. */
    id: z.uuid(),
    symbol: z.enum(SYMBOL_LIST, "choose a coin from the list"),
    direction: z.enum(["long", "short"]),
    timeframe: z.enum(TIMEFRAMES),
    pattern: z
      .string()
      .trim()
      .toLowerCase()
      .max(80)
      .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "use the page name, for example bull-flag")
      .default("")
      .transform((v) => v || null),
    entry: price,
    stop: price,
    tp1: price,
    tp2: price,
    tp3: price,
    reason: text(2000),
    waitHours: z.enum(WAIT_HOURS).transform(Number),
    confirm: confirmed,
  })
  .superRefine(({ direction, entry, stop, tp1, tp2, tp3 }, ctx) => {
    const sign = direction === "long" ? 1 : -1;
    const beyond = (a: string, b: string) => (Number(a) - Number(b)) * sign > 0;
    const [good, bad] = sign > 0 ? ["above", "below"] : ["below", "above"];
    if (!beyond(entry, stop)) ctx.addIssue({ code: "custom", path: ["stop"], message: `for a ${direction}, the stop must be ${bad} the entry` });
    if (!beyond(tp1, entry)) ctx.addIssue({ code: "custom", path: ["tp1"], message: `for a ${direction}, TP1 must be ${good} the entry` });
    if (!beyond(tp2, tp1)) ctx.addIssue({ code: "custom", path: ["tp2"], message: `for a ${direction}, TP2 must be ${good} TP1` });
    if (!beyond(tp3, tp2)) ctx.addIssue({ code: "custom", path: ["tp3"], message: `for a ${direction}, TP3 must be ${good} TP2` });
  });

export const actionForm = z.object({ signalId: z.uuid(), text: text(1000), confirm: confirmed });
