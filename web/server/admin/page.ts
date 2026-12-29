import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { CurrentUser } from "../session";
import { adminAccess } from "./access";

/** Call first in every admin page, with its own address. This is the real lock; proxy.ts only makes the redirect quicker. */
export async function adminPage(path: `/admin${string}`): Promise<CurrentUser> {
  const access = await adminAccess(path, await headers());
  if ("redirectTo" in access) redirect(access.redirectTo);
  if (!access.user) throw new Error(`${path} is open to everyone and has no admin`);
  return access.user;
}
