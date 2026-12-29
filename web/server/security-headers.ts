import { FEED_ADDRESSES } from "../lib/live-prices/addresses";

const isDev = process.env.NODE_ENV === "development";

const COMMON = [
  "default-src 'self'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "script-src-attr 'none'",
  "manifest-src 'self'",
  "media-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Only on Vercel: it would break plain http://localhost.
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
];
/** Where browsers tell us what they blocked. New browsers use report-to, the others report-uri. */
export const REPORT_PATH = "/api/security/csp-report";
const REPORTS = [`report-uri ${REPORT_PATH}`, "report-to csp"];
const EVAL = isDev ? " 'unsafe-eval'" : "";

/**
 * Public pages are built in advance so they load fast, which rules out a fresh code per visit (nonce).
 * Next.js then needs 'unsafe-inline' for its own start-up scripts. No other site's scripts may load.
 * YouTube is allowed for lesson videos only, through its no-cookie address.
 */
export const SITE_CSP = [
  ...COMMON,
  `script-src 'self' 'unsafe-inline'${EVAL}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://i.ytimg.com",
  // Live prices go straight from the exchange to the browser. Only these exact addresses.
  ["connect-src 'self'", ...FEED_ADDRESSES].join(" "),
  "frame-src https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  ...REPORTS,
].join("; ");

/** Admin pages are built on every visit, so they get the strict version. */
export const adminCsp = (nonce: string) =>
  [
    ...COMMON,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${EVAL}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' data:",
    "connect-src 'self'",
    ...REPORTS,
  ].join("; ");

export const BASE_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // No "preload": browsers build that list in, and leaving it takes months.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Reporting-Endpoints", value: `csp="${REPORT_PATH}"` },
];

/** Other websites may not show our files, except the pictures made for sharing. */
export const OWN_SITE_ONLY = {
  source: "/((?!(?:.*/)?(?:opengraph|twitter)-image|og/).*)",
  headers: [{ key: "Cross-Origin-Resource-Policy", value: "same-origin" }],
};
