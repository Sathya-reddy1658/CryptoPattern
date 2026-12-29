import { z } from "zod";
import { escapeHtml, htmlError, htmlPage } from "@/server/html";
import { checkOrigin, clientIp, enforceLimit, HttpError, parse } from "@/server/http";
import { isRemovalToken, leaveWaitlist, removalPath } from "@/server/waitlist";

const query = z.object({ id: z.uuid("this link is not complete"), token: z.string().max(100) });

async function check(req: Request): Promise<string> {
  await enforceLimit({ name: "waitlist-remove", max: 60, windowSeconds: 3600 }, `ip:${clientIp(req)}`);
  const { id, token } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
  if (!isRemovalToken(id, token)) throw new HttpError(400, "INVALID_CODE", "This link is not complete. Copy the whole link from the email.");
  return id;
}

/** Only shows a button: email scanners open links, and opening one must not change anything. */
export async function GET(req: Request) {
  try {
    const id = await check(req);
    return htmlPage(
      "Leave the waiting list?",
      `<p>We will delete your email from this list.</p><form method="post" action="${escapeHtml(removalPath(id))}"><button>Remove my email</button></form>`,
    );
  } catch (error) {
    return htmlError(error);
  }
}

/** Also called directly by email apps, for their own "Unsubscribe" button. */
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await leaveWaitlist(await check(req));
    return htmlPage("You are off the list", "<p>Your email has been deleted from this waiting list.</p>");
  } catch (error) {
    return htmlError(error);
  }
}
