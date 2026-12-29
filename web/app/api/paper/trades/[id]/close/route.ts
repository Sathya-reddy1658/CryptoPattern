import { readJson } from "@/server/http";
import { closeInput } from "@/server/paper/input";
import { closePaperTrade } from "@/server/paper/paper";
import { paperRoute, tradeId, type TradeContext } from "@/server/paper/route";

export const maxDuration = 60;

export const POST = paperRoute(async (userId, req, ctx: TradeContext) => {
  const { percent, actionId } = await readJson(req, closeInput);
  return closePaperTrade(userId, await tradeId(ctx), percent, actionId);
});
