import { readJson } from "@/server/http";
import { closeAllInput } from "@/server/paper/input";
import { closeAllPaper } from "@/server/paper/paper";
import { paperRoute } from "@/server/paper/route";

export const maxDuration = 60;

export const POST = paperRoute(async (userId, req) => closeAllPaper(userId, (await readJson(req, closeAllInput)).actionId));
