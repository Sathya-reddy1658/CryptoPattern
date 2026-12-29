import { z } from "zod";
import type { PaperHistoryResponse } from "@/lib/contracts";
import { parse } from "@/server/http";
import { paperRoute } from "@/server/paper/route";
import { readHistory } from "@/server/paper/store";

const PAGE = 50;
const query = z.object({
  cursor: z
    .string()
    .regex(/^\d{1,14}_[0-9a-f-]{36}$/, "use nextCursor from the page before")
    .transform((v) => ({ closedAt: new Date(Number(v.split("_")[0])), id: v.split("_")[1] }))
    .refine((v) => z.uuid().safeParse(v.id).success, "use nextCursor from the page before")
    .optional(),
});

export const GET = paperRoute(async (userId, req): Promise<PaperHistoryResponse> => {
  const { cursor } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  const rows = await readHistory(userId, cursor, PAGE + 1);
  const last = rows.length > PAGE ? rows[PAGE - 1].trade : null;
  return { trades: rows.slice(0, PAGE).map((r) => r.trade), nextCursor: last && `${Date.parse(last.closedAt!)}_${last.id}` };
});
