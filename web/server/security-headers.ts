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
/** Where browsers tell us what they blocked. Not also report-to: Chrome then ignores this one, and uses that one on https only. */
const REPORTS = "report-uri /api/security/csp-report";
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
  REPORTS,
].join("; ");

/** The only admin page that needs scripts: it checks the prices and shows the chart before a signal is posted. */
const ADMIN_WITH_SCRIPTS = "/admin/signals/new";

/**
 * Every other admin page is a plain form or table, so it may run no script at all: not even one that someone managed to
 * put into it. A code per visit (nonce) cannot work here: Next.js builds the outer part of each page in advance.
 */
export const adminCsp = (path: string) =>
  [
    ...COMMON,
    ...(path.replace(/\/$/, "") === ADMIN_WITH_SCRIPTS
      ? [`script-src 'self' 'unsafe-inline'${EVAL}`, "connect-src 'self'", REPORTS]
      : // No reports: Next.js puts its scripts in every page, so each visit would send some.
        [`script-src ${isDev ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'none'"}`, `connect-src ${isDev ? "'self'" : "'none'"}`]),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
  ].join("; ");

export const BASE_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // No "preload": browsers build that list in, and leaving it takes months.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/** Other websites may not show our files, except the pictures made for sharing. */
export const OWN_SITE_ONLY = {
  source: "/((?!(?:.*/)?(?:opengraph|twitter)-image|og/|share/).*)",
  headers: [{ key: "Cross-Origin-Resource-Policy", value: "same-origin" }],
};
