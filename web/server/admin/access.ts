import { getUser, type CurrentUser } from "../session";
import { mfaState, type MfaState } from "./mfa";

const HOME: Record<MfaState, string> = {
  "setup-needed": "/admin/setup",
  "code-needed": "/admin/verify",
  verified: "/admin",
};

/** Which login step an admin address belongs to. Null means it is open to everyone. */
function neededFor(path: string): MfaState | null {
  if (path === "/admin/login") return null;
  if (path === "/admin/setup") return "setup-needed";
  if (path === "/admin/verify") return "code-needed";
  return "verified";
}

/** Decides whether this visitor may see an admin page, or where to send them. */
export async function adminAccess(
  path: string,
  headers: Headers,
): Promise<{ user: CurrentUser | null } | { redirectTo: string; /** The account, when someone who is not an admin tries. */ notAdmin?: string }> {
  const needs = neededFor(path);
  if (needs === null) return { user: null };
  const user = await getUser(headers);
  if (!user) return { redirectTo: "/admin/login" };
  if (user.role !== "admin") return { redirectTo: "/admin/login?notadmin=1", notAdmin: user.id };
  const state = await mfaState(user);
  return state === needs ? { user } : { redirectTo: HOME[state] };
}
