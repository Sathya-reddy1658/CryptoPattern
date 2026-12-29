import { env } from "@/server/env";
import { clientIp, HttpError, readBody, route, sealed } from "@/server/http";
import { readReport } from "@/server/security/csp-report";
import { record } from "@/server/security/log";

/** Browsers send this by themselves when our policy stopped something on a page. Anyone can send one, so it is a hint, not proof. */
export const POST = route({ name: "csp-report", max: 30, windowSeconds: 60 }, async (req) => {
  if (!/^application\/(csp-report|reports\+json)\b/i.test(req.headers.get("content-type") ?? "")) throw new HttpError(415, "BAD_REQUEST", "Only browser reports.");
  const text = await readBody(req, 8 * 1024);
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new HttpError(400, "BAD_REQUEST", "The body is not valid JSON.");
  }
  const address = clientIp(req);
  for (const { rule, blocked, page } of readReport(value, env().SITE_URL).slice(0, 5)) await record("script-blocked", { address, detail: { rule, blocked, page } });
  return sealed(new Response(null, { status: 204 }));
});
