import type { NextConfig } from "next";
import { BASE_HEADERS, SITE_CSP } from "./server/security-headers";

const nextConfig: NextConfig = {
  // The stylesheet is small. Sending it inside the page saves slow phones a whole round trip.
  experimental: { inlineCss: true },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // The admin overview reads the content files while running, so they must be uploaded with it.
  outputFileTracingIncludes: { "/admin": ["./content/**/*.mdx"] },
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
