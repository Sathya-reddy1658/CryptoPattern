import { mfaState } from "../admin/mfa";
import { HttpError } from "../http";
import { requireUser, type CurrentUser } from "../session";
import { hasPro } from "./entitlements";

/** People with PRO, and admins with two-step login done. */
export async function hasProAccess(user: CurrentUser): Promise<boolean> {
  return (await hasPro(user.id)) || (user.role === "admin" && (await mfaState(user)) === "verified");
}

export const proRequired = () => new HttpError(403, "PRO_REQUIRED", "This is part of PRO.");

export async function requirePro(headers: Headers): Promise<CurrentUser> {
  const user = await requireUser(headers);
  if (!(await hasProAccess(user))) throw proRequired();
  return user;
}
