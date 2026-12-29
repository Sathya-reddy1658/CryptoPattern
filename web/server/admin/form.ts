import type { z } from "zod";
import { htmlError } from "../html";
import { checkOrigin, clientIp, enforceLimit, readForm } from "../http";
import type { CurrentUser } from "../session";
import { askForFreshCode, hasFreshCode, type FreshCodePage } from "./fresh-code";
import { requireAdmin, requireAdminRole } from "./guard";

/**
 * Wraps every admin write: same-site check, limits, role check, second step, input check.
 * Admin pages use plain forms, so they work without any JavaScript.
 */
export function adminForm<S extends z.ZodType>(
  schema: S,
  handler: (input: z.output<S>, admin: CurrentUser, req: Request) => Promise<Response>,
  { secondStep = true, freshCodeFor }: { secondStep?: boolean; /** Needs a code from the last hour. The page to go back to. */ freshCodeFor?: FreshCodePage } = {},
) {
  return async (req: Request): Promise<Response> => {
    try {
      checkOrigin(req, { required: true });
      await enforceLimit({ name: "admin-ip", max: 120, windowSeconds: 60 }, `ip:${clientIp(req)}`);
      const admin = await (secondStep ? requireAdmin : requireAdminRole)(req.headers);
      await enforceLimit({ name: "admin-user", max: 60, windowSeconds: 60 }, `user:${admin.id}`);
      if (freshCodeFor && !(await hasFreshCode(admin))) return askForFreshCode(freshCodeFor);
      return await handler(await readForm(req, schema), admin, req);
    } catch (error) {
      return htmlError(error);
    }
  };
}
