import { readJson } from "@/server/http";
import { importInput } from "@/server/paper/input";
import { importGuest } from "@/server/paper/paper";
import { paperRoute } from "@/server/paper/route";

/** Every trade is lived again from past candles, which takes a moment. */
export const maxDuration = 120;

export const POST = paperRoute(async (userId, req) => importGuest(userId, (await readJson(req, importInput)).trades), {
  name: "paper-import",
  max: 10,
  windowSeconds: 3600,
});
