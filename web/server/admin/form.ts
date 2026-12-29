import type { z } from "zod";
import { htmlError } from "../html";
import { checkOrigin, clientIp, enforceLimit, HttpError, readForm } from "../http";
import type { CurrentUser } from "../session";
import { requireAdmin, requireAdminRole } from "./guard";

/**
 * Wraps every admin write: same-site check, limits, role check, second step, input check.
 * Admin pages use plain forms, so they work without any JavaScript.
 */
export function adminForm<S extends z.ZodType>(
  schema: S,
  handler: (input: z.output<S>, admin: CurrentUser) => Promise<Response>,
  { secondStep = true }: { secondStep?: boolean } = {},
) {
  return async (req: Request): Promise<Response> => {
    try {
      if (!req.headers.get("origin")) throw new HttpError(403, "FORBIDDEN", "Send this form from the admin panel.");
      checkOrigin(req);
      await enforceLimit({ name: "admin-ip", max: 120, windowSeconds: 60 }, `ip:${clientIp(req)}`);
      const admin = await (secondStep ? requireAdmin : requireAdminRole)(req.headers);
      await enforceLimit({ name: "admin-user", max: 60, windowSeconds: 60 }, `user:${admin.id}`);
      return await handler(await readForm(req, schema), admin);
    } catch (error) {
      return htmlError(error);
    }
  };
}
