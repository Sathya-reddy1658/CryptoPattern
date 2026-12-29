import type { SessionResponse } from "@/lib/contracts";
import { signInMethods } from "@/server/auth";
import { json, route } from "@/server/http";
import { getUser } from "@/server/session";

export const GET = route({ name: "session", max: 600, windowSeconds: 60 }, async (req) => {
  const user = await getUser(req.headers);
  return json<SessionResponse>(
    user
      ? { signedIn: true, email: user.email, createdAt: user.createdAt.toISOString(), signInMethods: signInMethods() }
      : { signedIn: false, signInMethods: signInMethods() },
  );
});
