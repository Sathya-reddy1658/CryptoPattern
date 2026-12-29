import { waitUntil } from "@vercel/functions";
import type { TickersResponse } from "@/lib/contracts";
import { json, route } from "@/server/http";
import { getTickers } from "@/server/market/tickers";
import { keepFresh } from "@/server/signals/tracker";

export const GET = route({ name: "tickers", max: 300, windowSeconds: 60 }, async () => {
  // The ticker bar is on every page, so this keeps signals tracked while anyone is on the site.
  waitUntil(keepFresh().catch((error: unknown) => console.error("Tracking did not start:", error)));
  return json<TickersResponse>(await getTickers(), { headers: { "cache-control": "public, max-age=5, s-maxage=10" } });
});
