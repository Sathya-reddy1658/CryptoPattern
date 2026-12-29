import { z } from "zod";
import type { PaperEditRequest, PaperImportRequest, PaperOrderInput } from "@/lib/contracts";
import { MAX_ACTIONS, MAX_IMPORT, MAX_LEVERAGE } from "@/lib/paper/rules";
import { SYMBOL_LIST } from "../market/symbols";
import { price } from "../signals/input";

/** Money in plain digits with at most 2 decimals, up to 100 million. */
const money = z
  .string()
  .trim()
  .regex(/^\d{1,9}(\.\d{1,2})?$/, "use plain digits, for example 250.50")
  .refine((v) => Number(v) > 0, "must be more than zero");
const share = z.int().min(1).max(100);
const targets = z.array(z.object({ price, share })).max(3, "at most three targets");

export const orderInput = z.object({
  symbol: z.enum(SYMBOL_LIST, "choose a coin from the list"),
  side: z.enum(["long", "short"]),
  type: z.enum(["market", "limit", "stop"]),
  price: price.nullable(),
  margin: money,
  leverage: z.int().min(1).max(MAX_LEVERAGE),
  stop: price.nullable(),
  targets,
  trail: z.boolean(),
  signalId: z.uuid().nullable(),
  setup: z
    .string()
    .trim()
    .max(60)
    .nullable()
    .transform((v) => v || null),
}) satisfies z.ZodType<PaperOrderInput>;

const edit = { price: price.optional(), stop: price.nullable().optional(), targets: targets.optional(), trail: z.boolean().optional() };
export const editInput = z
  .object(edit)
  .refine((v) => Object.values(v).some((x) => x !== undefined), "nothing to change") satisfies z.ZodType<PaperEditRequest>;

const percent = z.int().min(1).max(100);
export const closeInput = z.object({ actionId: z.uuid(), percent });
export const closeAllInput = z.object({ actionId: z.uuid() });
export const resetInput = z.object({ confirm: z.literal(true) });

const at = z.int().positive();
export const importInput = z.object({
  trades: z
    .array(
      z.object({
        id: z.uuid().toLowerCase(),
        order: orderInput,
        at,
        actions: z
          .array(
            z.discriminatedUnion("kind", [
              z.object({ kind: z.literal("edit"), at, ...edit }),
              z.object({ kind: z.literal("close"), at, actionId: z.uuid(), percent }),
              z.object({ kind: z.literal("cancel"), at }),
            ]),
          )
          .max(MAX_ACTIONS),
      }),
    )
    .max(MAX_IMPORT),
}) satisfies z.ZodType<PaperImportRequest>;
