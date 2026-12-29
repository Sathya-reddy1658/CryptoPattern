import { env } from "./env";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

/** True only on a developer's own computer: not on Vercel, and both the site and the database are on this machine. */
export function isLocal(): boolean {
  if (process.env.VERCEL) return false;
  const { DATABASE_URL, SITE_URL } = env();
  return [DATABASE_URL, SITE_URL].every((url) => URL.canParse(url) && LOCAL_HOSTS.includes(new URL(url).hostname));
}
