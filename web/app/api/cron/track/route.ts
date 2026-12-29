import { sendSignalEmails } from "@/server/alerts/send";
import { cronRoute } from "@/server/cron";
import { trackAll } from "@/server/signals/tracker";

/** Long enough to catch up after many days. */
export const maxDuration = 300;

/** Compares open signals with the market, then sends the emails. Vercel calls it once a day; calling it more often is safe. */
export const GET = cronRoute(async () => ({ ...(await trackAll()), emails: await sendSignalEmails() }));
