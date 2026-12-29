import { auth } from "./auth";
import { HttpError } from "./http";

export interface CurrentUser {
  id: string;
  email: string;
  role: string;
  createdAt: Date;
  sessionId: string;
}

export async function getUser(headers: Headers): Promise<CurrentUser | null> {
  const found = await auth().api.getSession({ headers });
  if (!found) return null;
  const { id, email, role, createdAt } = found.user;
  return { id, email, role: role ?? "user", createdAt, sessionId: found.session.id };
}

export async function requireUser(headers: Headers): Promise<CurrentUser> {
  const user = await getUser(headers);
  if (!user) throw new HttpError(401, "UNAUTHENTICATED", "Please sign in.");
  return user;
}
