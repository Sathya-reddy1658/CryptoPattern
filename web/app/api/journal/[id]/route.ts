import { z } from "zod";
import type { JournalDeleteResponse, JournalTradeResponse } from "@/lib/contracts";
import { enforceLimit, json, parse, readJson, route, type Limit } from "@/server/http";
import { tradeInput } from "@/server/journal/input";
import { deleteTrade, saveTrade } from "@/server/journal/journal";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };
const ID = z.uuid("must be made with crypto.randomUUID()");
const IP_LIMIT: Limit = { name: "journal-write-ip", max: 600, windowSeconds: 60 };
const USER_LIMIT: Limit = { name: "journal-write", max: 60, windowSeconds: 60 };

async function who(req: Request, ctx: Context) {
  const user = await requireUser(req.headers);
  await enforceLimit(USER_LIMIT, `user:${user.id}`);
  // The database stores ids in lower case.
  return { user, id: parse(ID, (await ctx.params).id).toLowerCase() };
}

export const PUT = route(IP_LIMIT, async (req, ctx: Context) => {
  const { user, id } = await who(req, ctx);
  return json<JournalTradeResponse>({ trade: await saveTrade(user, id, await readJson(req, tradeInput)) });
});

export const DELETE = route(IP_LIMIT, async (req, ctx: Context) => {
  const { user, id } = await who(req, ctx);
  await deleteTrade(user.id, id);
  return json<JournalDeleteResponse>({ deleted: true });
});
