import { z } from "zod";
import { deleteByToken } from "@/server/account/delete";
import { escapeHtml, htmlError, htmlPage } from "@/server/html";
import { checkOrigin, clientIp, enforceLimit, parse, readForm } from "@/server/http";

const input = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "this link is not complete") });

const limit = (req: Request) =>
  enforceLimit({ name: "delete-confirm", max: 60, windowSeconds: 3600 }, `ip:${clientIp(req)}`);

/** Only shows a button: email scanners open links, and opening one must not delete anything. */
export async function GET(req: Request) {
  try {
    await limit(req);
    const { token } = parse(input, Object.fromEntries(new URL(req.url).searchParams));
    return htmlPage(
      "Delete your account?",
      `<p>Everything saved in your account will be removed. This cannot be undone.</p>
<form method="post" action="/api/account/delete/confirm"><input type="hidden" name="token" value="${escapeHtml(token)}"><button>Yes, delete my account</button></form>`,
    );
  } catch (error) {
    return htmlError(error);
  }
}

export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await limit(req);
    await deleteByToken((await readForm(req, input)).token);
    return htmlPage("Account deleted", "<p>Your account and everything saved in it have been removed.</p>");
  } catch (error) {
    return htmlError(error);
  }
}
