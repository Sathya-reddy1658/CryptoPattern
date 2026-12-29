import { z } from "zod";
import type { JournalResponse } from "@/lib/contracts";
import { json, parse, route } from "@/server/http";
import { listTrades } from "@/server/journal/journal";
import { paperParam } from "@/server/journal/input";
import { requireUser } from "@/server/session";

const query = z.object({
  paper: paperParam.optional(),
  cursor: z
    .string()
    .regex(/^\d{1,14}_[0-9a-f-]{36}$/, "use nextCursor from the page before")
    .transform((v) => ({ openedAt: new Date(Number(v.split("_")[0])), id: v.split("_")[1] }))
    .refine((c) => z.uuid().safeParse(c.id).success, "use nextCursor from the page before")
    .optional(),
});

export const GET = route({ name: "journal-read", max: 600, windowSeconds: 60 }, async (req) => {
  const user = await requireUser(req.headers);
  return json<JournalResponse>(await listTrades(user, parse(query, Object.fromEntries(new URL(req.url).searchParams))));
});
