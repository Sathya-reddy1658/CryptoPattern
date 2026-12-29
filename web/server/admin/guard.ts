import { clientIp, HttpError } from "../http";
import { requireUser, type CurrentUser } from "../session";
import { mfaState } from "./mfa";

/** Signed in and has the admin role. Enough only for the two-step pages themselves. */
export async function requireAdminRole(headers: Headers): Promise<CurrentUser> {
  const user = await requireUser(headers);
  if (user.role !== "admin") throw new HttpError(403, "FORBIDDEN", "This account is not an admin.", {}, { kind: "access-refused", account: `user:${user.id}`, address: clientIp({ headers }), detail: { door: "admin" } });
  return user;
}

/** Admin role and a completed second step. Everything else in the admin area uses this. */
export async function requireAdmin(headers: Headers): Promise<CurrentUser> {
  const user = await requireAdminRole(headers);
  if ((await mfaState(user)) !== "verified") throw new HttpError(403, "FORBIDDEN", "Finish two-step login first.");
  return user;
}
