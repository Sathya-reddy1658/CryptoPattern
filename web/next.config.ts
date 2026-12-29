import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The stylesheet is small. Sending it inside the page saves slow phones a whole round trip.
  experimental: { inlineCss: true },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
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
