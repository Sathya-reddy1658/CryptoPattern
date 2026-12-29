import type { NextConfig } from "next";
import { missingPages } from "./lib/seo/missing";
import { redirects } from "./lib/seo/redirects";
import { BASE_HEADERS, OWN_SITE_ONLY, SITE_CSP } from "./server/security-headers";

const nextConfig: NextConfig = {
  // A second folder lets a test build run beside the one people are looking at.
  distDir: process.env.NEXT_DIST || ".next",
  // The stylesheet stays a file of its own. Inside the page (inlineCss) it is sent three times over: 300 KB more on every
  // page, and the homepage froze a slow phone for 1.2 s instead of 0.46 s. Measured on 29 December 2026.
  experimental: { globalNotFound: true },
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
