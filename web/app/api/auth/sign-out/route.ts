import type { SignOutResponse } from "@/lib/contracts";
import { auth } from "@/server/auth";
import { json, route } from "@/server/http";
import { withCookies } from "@/server/sign-in";

export const POST = route({ name: "sign-out", max: 120, windowSeconds: 60 }, async (req) => {
  const response = await auth().api.signOut({ headers: req.headers, asResponse: true });
  return withCookies(json<SignOutResponse>({ signedOut: true }), response.headers.getSetCookie());
});
