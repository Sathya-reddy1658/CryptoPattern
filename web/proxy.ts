import { NextResponse, type NextRequest } from "next/server";
import { adminAccess } from "@/server/admin/access";
import { adminCsp } from "@/server/security-headers";

/**
 * Sends visitors to the login step they still need, and sets which scripts an admin page may run.
 * Every admin page and route checks access again itself, so nothing depends on this file alone.
 */
export async function proxy(request: NextRequest) {
  const access = await adminAccess(request.nextUrl.pathname, request.headers);
  if ("redirectTo" in access) return NextResponse.redirect(new URL(access.redirectTo, request.url), 307);

  const response = NextResponse.next();
  response.headers.set("content-security-policy", adminCsp(request.nextUrl.pathname));
  response.headers.set("x-robots-tag", "noindex");
  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
