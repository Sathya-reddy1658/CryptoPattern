import { readJson } from "@/server/http";
import { resetInput } from "@/server/paper/input";
import { resetPaper } from "@/server/paper/paper";
import { paperRoute } from "@/server/paper/route";

export const POST = paperRoute(
  async (userId, req) => {
    await readJson(req, resetInput);
    return resetPaper(userId);
  },
  { name: "paper-reset", max: 20, windowSeconds: 3600 },
);
