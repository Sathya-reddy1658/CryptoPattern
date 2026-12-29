import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { sessions } from "@/db/schema";
import type { SignOutAllResponse } from "@/lib/contracts";
import { auth } from "@/server/auth";
import { json, readJson, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { withCookies } from "@/server/sign-in";

/** Ends every session of this account, this one too. A finished admin step ends with its session. */
export const POST = route({ name: "sign-out-all", max: 60, windowSeconds: 3600 }, async (req) => {
  const user = await requireUser(req.headers);
  await readJson(req, z.object({}));
  const signedOut = await auth().api.signOut({ headers: req.headers, asResponse: true });
  await getDb().delete(sessions).where(eq(sessions.userId, user.id));
  return withCookies(json<SignOutAllResponse>({ signedOut: true }), signedOut.headers.getSetCookie());
});
