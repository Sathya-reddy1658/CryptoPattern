import { waitUntil } from "@vercel/functions";
import { NextResponse, type NextRequest } from "next/server";
import { adminAccess } from "@/server/admin/access";
import { clientIp } from "@/server/http";
import { adminCsp } from "@/server/security-headers";
import { record } from "@/server/security/log";

/**
 * Sends visitors to the login step they still need, and sets which scripts an admin page may run.
 * Every admin page and route checks access again itself, so nothing depends on this file alone.
 */
export async function proxy(request: NextRequest) {
  const access = await adminAccess(request.nextUrl.pathname, request.headers);
  if ("redirectTo" in access && access.notAdmin) waitUntil(record({ kind: "access-refused", account: `user:${access.notAdmin}`, address: clientIp(request), detail: { door: "admin" } }));
  if ("redirectTo" in access) return NextResponse.redirect(new URL(access.redirectTo, request.url), 307);

  const response = NextResponse.next();
  response.headers.set("content-security-policy", adminCsp(request.nextUrl.pathname));
  response.headers.set("x-robots-tag", "noindex");
  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
