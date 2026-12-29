import { cleanUp } from "@/server/cleanup";
import { cronRoute } from "@/server/cron";

/** Vercel calls this once a day (vercel.json). */
export const GET = cronRoute(cleanUp);
