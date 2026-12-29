import { getPaper } from "@/server/paper/paper";
import { paperRoute } from "@/server/paper/route";

/** Long enough to catch up after the site was closed for months. */
export const maxDuration = 60;

export const GET = paperRoute((userId) => getPaper(userId));
