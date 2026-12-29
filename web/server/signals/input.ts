import { z } from "zod";

/** A price typed as plain digits, saved without extra zeros so equal prices look equal. */
const price = z
  .string()
  .trim()
  .regex(/^\d{1,12}(\.\d{1,12})?$/, "use plain digits, for example 64250.5")
  .transform((v) => {
    const [whole, fraction = ""] = v.split(".");
    const cleanFraction = fraction.replace(/0+$/, "");
    return whole.replace(/^0+(?=\d)/, "") + (cleanFraction && `.${cleanFraction}`);
  })
  .refine((v) => v !== "0", "must be more than zero");

/** Set only by the warning page, after the owner has seen the market price. */
const acceptFar = z.literal("yes").optional();

const confirmed = z.literal("yes", "tick the box to confirm: this entry can never be edited or deleted");

export const openForm = z
  .object({
    symbol: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{5,20}$/, "use a crypto pair, for example BTCUSDT"),
    direction: z.enum(["long", "short"]),
    entry: price,
    stop: price,
    targets: z
      .string()
      .transform((v) => v.split(",").map((t) => t.trim()).filter(Boolean))
      .pipe(z.array(price).min(1, "add at least one target").max(6, "at most 6 targets")),
    reason: z.string().trim().min(10, "write at least 10 characters").max(2000),
    confirm: confirmed,
    acceptFar,
  })
  .superRefine(({ direction, entry, stop, targets }, ctx) => {
    const sign = direction === "long" ? 1 : -1;
    const above = (a: string, b: string) => (Number(a) - Number(b)) * sign > 0;
    if (!above(entry, stop))
      ctx.addIssue({ code: "custom", path: ["stop"], message: `for a ${direction}, the stop must be ${sign > 0 ? "below" : "above"} the entry` });
    if (!targets.every((target, i) => above(target, i === 0 ? entry : targets[i - 1])))
      ctx.addIssue({ code: "custom", path: ["targets"], message: `for a ${direction}, targets must go ${sign > 0 ? "up" : "down"} from the entry, nearest first` });
  });

export const closeForm = z.object({
  signalId: z.uuid(),
  exit: price,
  /** Typed as a percentage, saved as a fraction. */
  feesPercent: z
    .string()
    .trim()
    .regex(/^\d{1,2}(\.\d{1,4})?$/, "use a percentage, for example 0.15"),
  note: z.string().trim().max(1000).default(""),
  confirm: confirmed,
  acceptFar,
});

/** "0.15" percent to "0.0015", moving the decimal point as text. */
export function percentToFraction(percent: string): string {
  const [whole, fraction = ""] = percent.split(".");
  const digits = whole.padStart(3, "0") + fraction;
  const point = digits.length - fraction.length - 2;
  const value = `${digits.slice(0, point)}.${digits.slice(point)}`;
  return value.replace(/^0+(?=\d)/, "").replace(/\.?0+$/, "") || "0";
}
