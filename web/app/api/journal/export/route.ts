import { enforceLimit, route } from "@/server/http";
import { journalCsv } from "@/server/journal/journal";
import { requireUser } from "@/server/session";

/** Free for everyone, also after PRO ends. */
export const GET = route({ name: "journal-export-ip", max: 60, windowSeconds: 3600 }, async (req) => {
  const user = await requireUser(req.headers);
  await enforceLimit({ name: "journal-export", max: 20, windowSeconds: 3600 }, `user:${user.id}`);
  // The first character tells Excel that this is UTF-8, so ₹ and Hindi text show correctly.
  return new Response(`\uFEFF${await journalCsv(user.id)}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="my-trades.csv"',
      "cache-control": "no-store",
    },
  });
});
