import { isSet } from "@/config/brand";
import { owner } from "@/config/owner";
import { env } from "@/server/env";
import { HttpError, route, sealed } from "@/server/http";

const DAYS = 180;

/** Tells security researchers where to write (RFC 9116). Missing until config/owner.ts has a real email address. */
export const GET = route({ name: "security-txt", max: 120, windowSeconds: 60 }, async () => {
  if (!isSet(owner.contactEmail)) throw new HttpError(404, "NOT_FOUND", "Not found.");
  // Always half a year ahead, so it cannot run out unnoticed. The standard wants less than a year.
  const expires = new Date(Date.now() + DAYS * 86_400_000).toISOString().replace(/\.\d+Z$/, "Z");
  const lines = [`Contact: mailto:${owner.contactEmail}`, `Expires: ${expires}`, "Preferred-Languages: en, hi", `Canonical: ${env().SITE_URL}/.well-known/security.txt`];
  return sealed(new Response(`${lines.join("\n")}\n`, { headers: { "content-type": "text/plain; charset=utf-8" } }));
});
