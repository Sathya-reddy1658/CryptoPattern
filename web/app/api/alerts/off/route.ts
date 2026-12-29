import { z } from "zod";
import { isOffToken, offPath, turnOffAlerts } from "@/server/alerts/settings";
import { escapeHtml, htmlError, htmlPage } from "@/server/html";
import { checkOrigin, clientIp, enforceLimit, HttpError, parse } from "@/server/http";

const query = z.object({ id: z.string("this link is not complete").min(1).max(100), token: z.string("this link is not complete").max(100) });

async function check(req: Request): Promise<string> {
  await enforceLimit({ name: "alerts-off", max: 60, windowSeconds: 3600 }, `ip:${clientIp(req)}`);
  const { id, token } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  if (!isOffToken(id, token)) throw new HttpError(400, "INVALID_CODE", "This link is not complete. Copy the whole link from the email.");
  return id;
}

/** Only shows a button: email scanners open links, and opening one must not change anything. */
export async function GET(req: Request) {
  try {
    const id = await check(req);
    return htmlPage(
      "Turn off signal emails?",
      `<p>You can turn them on again in your account.</p><form method="post" action="${escapeHtml(offPath(id))}"><button>Turn off</button></form>`,
    );
  } catch (error) {
    return htmlError(error);
  }
}

/** Also called directly by email apps, for their own "Unsubscribe" button. */
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await turnOffAlerts(await check(req));
    return htmlPage("Signal emails are off", "<p>You will not get any more of them.</p>");
  } catch (error) {
    return htmlError(error);
  }
}
