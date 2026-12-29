import type { NextConfig } from "next";
import { missingPages } from "./lib/seo/missing";
import { redirects } from "./lib/seo/redirects";
import { BASE_HEADERS, OWN_SITE_ONLY, SITE_CSP } from "./server/security-headers";

const nextConfig: NextConfig = {
  // A second folder lets a test build run beside the one people are looking at.
  distDir: process.env.NEXT_DIST || ".next",
  // The stylesheet is small. Sending it inside the page saves slow phones a whole round trip.
  experimental: { inlineCss: process.env.INLINE_CSS !== "off" },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // The admin overview reads the content files while running, so they must be uploaded with it.
  outputFileTracingIncludes: {
    "/admin": ["./content/**/*.mdx"],
    "/admin/content": ["./content/**/*.mdx"],
    "/api/assistant": ["./content/**/*.mdx"],
    "/api/progress": ["./content/course.json"],
    "/api/account/export": ["./content/course.json"],
  },
  redirects: async () => redirects,
  // Unknown academy addresses answer a real 404.
  rewrites: async () => ({ beforeFiles: missingPages(), afterFiles: [], fallback: [] }),
  headers: async () => [
    { source: "/:path*", headers: BASE_HEADERS },
    OWN_SITE_ONLY,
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
