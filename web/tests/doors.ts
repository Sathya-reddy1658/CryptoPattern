/*
 * Every way into the site that is more than a plain page: each API route with each method, and each admin page.
 * doors.test.ts fails when one is missing here, so a new route cannot be added without deciding who may use it.
 *
 *   open        everyone. What a visitor may not see must be left out of the answer: the test looks for it.
 *   signed-in   any account, and only for that person's own data
 *   owner       like signed-in, and the address names one record: another person must not reach it
 *   pro         PRO, or an admin after the second step
 *   admin-role  an admin before the second step. Only the steps themselves
 *   admin       an admin after the second step
 *   cron        whoever holds CRON_SECRET
 */
export type Access = "open" | "signed-in" | "owner" | "pro" | "admin-role" | "admin" | "cron";

export interface Door {
  access: Access;
  /** What a write reads. "none" when it takes no body, or only what is in the address. */
  takes: "json" | "form" | "report" | "none";
  /** The answer is the same for everyone and may be stored for a short time. */
  cached?: true;
  /** A picture made while the site is built. next.config.ts sets its headers, as for every page. */
  picture?: true;
  /** Valid input that needs PRO, on a route that is otherwise for every account. */
  proInput?: object;
  /** Needed to reach the part of an open route that shows something. */
  query?: string;
}

const get = (access: Access, more: Partial<Door> = {}): Door => ({ access, takes: "none", ...more });
const json = (access: Access, more: Partial<Door> = {}): Door => ({ access, takes: "json", ...more });
const form = (access: Access): Door => ({ access, takes: "form" });
const bare = (access: Access): Door => ({ access, takes: "none" });

export const DOORS: Record<string, Door> = {
  "DELETE /api/[...unknown]": bare("open"),
  "GET /api/[...unknown]": get("open"),
  "PATCH /api/[...unknown]": bare("open"),
  "POST /api/[...unknown]": bare("open"),
  "PUT /api/[...unknown]": bare("open"),

  "GET /.well-known/security.txt": get("open"),

  "GET /api/account/delete": get("open"),
  "POST /api/account/delete": json("signed-in"),
  "GET /api/account/delete/confirm": get("open"),
  "POST /api/account/delete/confirm": form("open"),
  "POST /api/account/delete/request": form("open"),
  "GET /api/account/export": get("signed-in"),
  "POST /api/account/sign-out-all": json("signed-in"),

  "POST /api/admin/auth/mfa": form("admin-role"),
  "POST /api/admin/auth/send-code": form("open"),
  "POST /api/admin/auth/sign-in": form("open"),
  "POST /api/admin/auth/sign-out": form("admin-role"),
  "POST /api/admin/breakdowns/remove": form("admin"),
  "POST /api/admin/breakdowns/save": form("admin"),
  "POST /api/admin/flags": form("admin"),
  "GET /api/admin/market/price": get("admin"),
  "POST /api/admin/pro/end": form("admin"),
  "POST /api/admin/pro/grant": form("admin"),
  "POST /api/admin/settings": form("admin"),
  "POST /api/admin/signals/cancel": form("admin"),
  "POST /api/admin/signals/close": form("admin"),
  "POST /api/admin/signals/create": form("admin"),
  "POST /api/admin/signals/note": form("admin"),
  "POST /api/admin/waitlist/export": form("admin"),

  "GET /api/alerts": get("signed-in"),
  "POST /api/alerts": json("signed-in", { proInput: { signalEmails: true, locale: "en" } }),
  "GET /api/alerts/off": get("open"),
  "POST /api/alerts/off": bare("open"),

  "GET /api/assistant": get("open"),
  "POST /api/assistant": json("open"),
  "POST /api/assistant/consent": json("open"),

  "GET /api/auth/callback/google": get("open"),
  "POST /api/auth/email/send-code": json("open"),
  "POST /api/auth/email/sign-in": json("open"),
  "POST /api/auth/google/start": json("open"),
  "GET /api/auth/session": get("open"),
  "POST /api/auth/sign-out": bare("open"),

  "GET /api/breakdowns": get("open"),
  "GET /api/breakdowns/[signalId]": get("open"),
  "GET /api/cron/cleanup": get("cron"),
  "GET /api/cron/track": get("cron"),

  "GET /api/journal": get("signed-in"),
  "PUT /api/journal/[id]": json("owner"),
  "DELETE /api/journal/[id]": bare("owner"),
  "GET /api/journal/export": get("signed-in"),
  "GET /api/journal/stats": get("pro"),
  "GET /api/journal/weekly-review": get("pro"),
  "GET /api/lessons/pro/[slug]": get("pro", { query: "locale=en" }),

  "GET /api/market/candles": get("open", { cached: true, query: "symbol=BTCUSDT&interval=1h&from=1766000000000&to=1766036000000" }),
  "GET /api/market/tickers": get("open", { cached: true }),

  "GET /api/paper": get("signed-in"),
  "POST /api/paper/close-all": json("signed-in"),
  "GET /api/paper/history": get("signed-in"),
  "POST /api/paper/import": json("signed-in"),
  "GET /api/paper/replay": get("pro", { query: "symbol=BTCUSDT&day=2025-12-18" }),
  "POST /api/paper/reset": json("signed-in"),
  "PUT /api/paper/trades/[id]": json("owner"),
  "PATCH /api/paper/trades/[id]": json("owner"),
  "DELETE /api/paper/trades/[id]": bare("owner"),
  "POST /api/paper/trades/[id]/close": json("owner"),

  "GET /api/plan": get("open"),
  "GET /api/progress": get("signed-in"),
  "POST /api/progress": json("signed-in"),
  "GET /api/results": get("open", { cached: true }),
  "GET /api/risk-settings": get("signed-in"),
  "POST /api/risk-settings": json("signed-in", { proInput: { settings: { accountSize: 1000, riskPerTrade: 0.01, feesRate: 0.001, leverage: 1 } } }),
  "POST /api/security/csp-report": { access: "open", takes: "report" },
  "GET /og/[...path]": get("open", { picture: true }),
  "GET /pictures/patterns/[file]": get("open", { cached: true }),
  "GET /pattern-shapes.json": get("open", { cached: true }),
  "GET /pattern-shapes.svg": get("open", { cached: true }),
  "GET /api/signals": get("open"),
  "GET /api/signals/[id]": get("open"),
  "POST /api/waitlist": json("open"),
  "GET /api/waitlist/remove": get("open"),
  "POST /api/waitlist/remove": bare("open"),
};

/** Which login step each admin page belongs to. "admin" means both steps are done. */
export const ADMIN_PAGES: Record<string, "open" | "setup" | "verify" | "admin"> = {
  "/admin": "admin",
  "/admin/audit": "admin",
  "/admin/breakdowns": "admin",
  "/admin/content": "admin",
  "/admin/flags": "admin",
  "/admin/login": "open",
  "/admin/pro": "admin",
  "/admin/security": "admin",
  "/admin/setup": "setup",
  "/admin/signals": "admin",
  "/admin/signals/[id]": "admin",
  "/admin/signals/new": "admin",
  "/admin/verify": "verify",
  "/admin/waitlist": "admin",
};
