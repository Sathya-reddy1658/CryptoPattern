import type { NextConfig } from "next";
import { BASE_HEADERS, SITE_CSP } from "./server/security-headers";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // The admin overview reads the content files while running, so they must be uploaded with it.
  outputFileTracingIncludes: {
    "/admin": ["./content/**/*.mdx"],
    "/api/progress": ["./content/course.json"],
    "/api/account/export": ["./content/course.json"],
  },
  headers: async () => [
    { source: "/:path*", headers: BASE_HEADERS },
    // /api and /admin set their own policy.
    { source: "/((?!api/|admin$|admin/).*)", headers: [{ key: "Content-Security-Policy", value: SITE_CSP }] },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
