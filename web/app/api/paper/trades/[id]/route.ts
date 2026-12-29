import { readJson } from "@/server/http";
import { editInput, orderInput } from "@/server/paper/input";
import { cancelPaperTrade, editPaperTrade, openPaperTrade } from "@/server/paper/paper";
import { paperRoute, tradeId, type TradeContext } from "@/server/paper/route";

export const maxDuration = 60;

export const PUT = paperRoute(async (userId, req, ctx: TradeContext) => openPaperTrade(userId, await tradeId(ctx), await readJson(req, orderInput)));

export const PATCH = paperRoute(async (userId, req, ctx: TradeContext) => editPaperTrade(userId, await tradeId(ctx), await readJson(req, editInput)));

export const DELETE = paperRoute(async (userId, _req, ctx: TradeContext) => cancelPaperTrade(userId, await tradeId(ctx)));
