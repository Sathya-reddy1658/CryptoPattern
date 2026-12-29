import { NextResponse, type NextRequest } from "next/server";
import { adminAccess } from "@/server/admin/access";
import { adminCsp } from "@/server/security-headers";

/**
 * Sends visitors to the login step they still need, and gives each admin page view its own script code.
 * Every admin page and route checks access again itself, so nothing depends on this file alone.
 */
export async function proxy(request: NextRequest) {
  const access = await adminAccess(request.nextUrl.pathname, request.headers);
  if ("redirectTo" in access) return NextResponse.redirect(new URL(access.redirectTo, request.url), 307);

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = adminCsp(nonce);
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("content-security-policy", policy);
  response.headers.set("x-robots-tag", "noindex");
  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
