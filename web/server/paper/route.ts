import { z } from "zod";
import type { PaperError } from "@/lib/contracts";
import { PaperProblem, type Problem } from "@/lib/paper/engine";
import { isEnabled } from "../flags";
import { enforceLimit, HttpError, json, parse, route, type Limit } from "../http";
import { requireUser } from "../session";

const MESSAGE: Record<Problem, string> = {
  "price-missing": "This order needs a price.",
  "price-far": "The price is too far from the market.",
  "stop-order-side": "A stop order must be placed where the price has not been yet: above the market for a long, below it for a short.",
  "stop-side": "The stop is on the wrong side of the price.",
  "stop-behind-liquidation": "The trade would be liquidated before the price reached this stop.",
  "target-side": "A target is on the wrong side of the price.",
  "target-order": "Targets must be in order, nearest first.",
  "target-shares": "The target parts must add up to 100%.",
  "too-small": "The position is too small.",
  leverage: "This leverage is not available.",
  balance: "There is not enough free virtual money for this order.",
  "not-waiting": "This order is no longer waiting.",
  "not-open": "This trade is no longer open.",
};

const READ: Limit = { name: "paper-read", max: 120, windowSeconds: 60 };
const WRITE: Limit = { name: "paper-write", max: 60, windowSeconds: 60 };

/** Every paper route: signed in, limited per person, and a refused order answers with a reason the page can translate. */
export const paperRoute = <Args extends unknown[]>(
  handler: (userId: string, req: Request, ...args: Args) => Promise<object>,
  own?: Limit,
) =>
  route<Args>({ name: "paper-ip", max: 900, windowSeconds: 60 }, async (req, ...args) => {
    const user = await requireUser(req.headers);
    await enforceLimit(own ?? (req.method === "GET" ? READ : WRITE), `user:${user.id}`);
    if (req.method !== "GET" && !(await isEnabled("paper_saves")))
      throw new HttpError(503, "SWITCHED_OFF", "Changes to paper trades are paused for now. Your trades are safe. Please try again later.");
    try {
      return json(await handler(user.id, req, ...args));
    } catch (error) {
      if (!(error instanceof PaperProblem)) throw error;
      const { problem } = error;
      const gone = problem === "balance" || problem === "not-waiting" || problem === "not-open";
      return json<PaperError>({ error: { code: "BAD_REQUEST", message: MESSAGE[problem] }, problem }, { status: gone ? 409 : 400 });
    }
  });

export type TradeContext = { params: Promise<{ id: string }> };
const ID = z.uuid("must be made with crypto.randomUUID()");
/** The database stores ids in lower case. */
export const tradeId = async (ctx: TradeContext) => parse(ID, (await ctx.params).id).toLowerCase();
