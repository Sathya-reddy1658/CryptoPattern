import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as callback } from "@/app/api/auth/callback/google/route";
import { POST as emailSignIn } from "@/app/api/auth/email/sign-in/route";
import { POST as sendCode } from "@/app/api/auth/email/send-code/route";
import { POST as googleStart } from "@/app/api/auth/google/start/route";
import { GET as session } from "@/app/api/auth/session/route";
import { POST as signOut } from "@/app/api/auth/sign-out/route";
import { getDb } from "@/db/client";
import { accounts, adminMfa, consents, sessions, users, verifications } from "@/db/schema";
import { requireAdmin } from "@/server/admin/guard";
import { setupKey, verifyMfa } from "@/server/admin/mfa";
import { getUser } from "@/server/session";
import { captureEmails, cookiesOf, get, post, requestCode, signIn, signInAdmin, SITE, totp, createTestDatabase } from "./setup";

vi.stubEnv("GOOGLE_CLIENT_ID", "client");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
createTestDatabase();
let emails: string[];
beforeEach(() => {
  vi.restoreAllMocks();
  emails = captureEmails();
});

const userCount = async (email: string) => (await getDb().select().from(users).where(eq(users.email, email))).length;

describe("email sign-in", () => {
  it("creates an account, records both consents, and signs out", async () => {
    const cookie = await signIn(emails, "New@Example.com ");
    const me = await (await session(get("/api/auth/session", cookie))).json();
    expect(me).toMatchObject({ signedIn: true, email: "new@example.com", signInMethods: ["email", "google"] });
    const kinds = (await getDb().select().from(consents)).map((c) => c.kind).sort();
    expect(kinds).toEqual(["age_18_plus", "privacy_policy"]);
    const [saved] = await getDb().select().from(sessions);
    expect(saved).toMatchObject({ ipAddress: null, userAgent: null });

    expect((await signOut(post("/api/auth/sign-out", {}, cookie))).status).toBe(200);
    expect(await (await session(get("/api/auth/session", cookie))).json()).toMatchObject({ signedIn: false });
  });

  it("creates nothing without the 18+ and privacy confirmations", async () => {
    for (const given of [{}, { ageConfirmed: true }, { ageConfirmed: false, privacyAccepted: true }]) {
      const code = await requestCode(emails, "minor@example.com");
      const response = await emailSignIn(post("/api/auth/email/sign-in", { email: "minor@example.com", code, ...given }));
      expect(response.status).toBe(403);
      expect((await response.json()).error.code).toBe("CONSENT_REQUIRED");
      expect(response.headers.getSetCookie()).toEqual([]);
    }
    expect(await userCount("minor@example.com")).toBe(0);
  });

  it("does not need the confirmations again for an existing account", async () => {
    await signIn(emails, "back@example.com");
    const code = await requestCode(emails, "back@example.com");
    expect((await emailSignIn(post("/", { email: "back@example.com", code }))).status).toBe(200);
  });

  it("refuses a wrong code, a used code, and a right code after three wrong ones", async () => {
    const email = "codes@example.com";
    const send = (code: string) => emailSignIn(post("/", { email, code, ageConfirmed: true, privacyAccepted: true }));
    let code = await requestCode(emails, email);
    const wrong = code === "000000" ? "111111" : "000000";
    expect((await send(wrong)).status).toBe(400);
    expect((await send(code)).status).toBe(200);
    expect((await send(code)).status).toBe(400);
    code = await requestCode(emails, email);
    for (let i = 0; i < 3; i++) expect((await send(wrong)).status).toBe(400);
    expect((await send(code)).status).toBe(400);
  });

  it("stores codes only as a hash", async () => {
    const code = await requestCode(emails, "hash@example.com");
    const rows = await getDb().select().from(verifications);
    expect(rows.length).toBeGreaterThan(0);
    expect(JSON.stringify(rows)).not.toContain(code);
  });

  it("limits codes per email address", async () => {
    for (let i = 0; i < 5; i++) await requestCode(emails, "flood@example.com");
    const response = await sendCode(post("/", { email: "FLOOD@example.com" }));
    expect(response.status).toBe(429);
    expect(Number(response.headers.get("retry-after"))).toBeGreaterThan(3000);
  });

  it("cannot be used to become an admin", async () => {
    const email = "sneaky@example.com";
    const code = await requestCode(emails, email);
    await emailSignIn(post("/", { email, code, ageConfirmed: true, privacyAccepted: true, role: "admin" }));
    const [user] = await getDb().select().from(users).where(eq(users.email, email));
    expect(user.role).toBe("user");
  });
});

describe("Google sign-in", () => {
  async function throughGoogle(email: string, given: object, { verified = true } = {}) {
    const started = await googleStart(post("/api/auth/google/start", { returnTo: "/lessons", ...given }));
    expect(started.status).toBe(200);
    const url = new URL((await started.json()).url);
    expect(url.host).toBe("accounts.google.com");
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const idToken = `${part({ alg: "RS256" })}.${part({ iss: "https://accounts.google.com", aud: "client", sub: `google-${email}`, email, email_verified: verified, name: "Real Name", picture: "https://x.test/p.png", iat: now, exp: now + 600 })}.c2ln`;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      expect(String(input instanceof Request ? input.url : input)).toContain("oauth2.googleapis.com/token");
      return Response.json({ access_token: "google-access", id_token: idToken, token_type: "Bearer", expires_in: 3600 });
    });
    return callback(get(`/api/auth/callback/google?code=abc&state=${url.searchParams.get("state")}`, cookiesOf(started)));
  }

  it("creates an account without keeping the name, photo or Google tokens", async () => {
    const response = await throughGoogle("g@example.com", { ageConfirmed: true, privacyAccepted: true });
    expect(response.headers.get("location")).toBe(`${SITE}/lessons`);
    const user = await getUser(new Headers({ cookie: cookiesOf(response) }));
    expect(user?.email).toBe("g@example.com");
    const [row] = await getDb().select().from(users).where(eq(users.id, user!.id));
    expect(row).toMatchObject({ name: "", image: null });
    const [linked] = await getDb().select().from(accounts).where(eq(accounts.userId, user!.id));
    expect(linked).toMatchObject({ providerId: "google", accessToken: null, idToken: null, refreshToken: null });
    expect(await getDb().select().from(consents).where(eq(consents.userId, user!.id))).toHaveLength(2);
  });

  it("creates nothing without the confirmations", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await throughGoogle("gminor@example.com", { privacyAccepted: true });
    expect(await userCount("gminor@example.com")).toBe(0);
    const location = new URL(response.headers.get("location")!);
    expect(location.origin + location.pathname).toBe(`${SITE}/lessons`);
    expect(location.searchParams.get("error")).toBe("CONSENT_REQUIRED");
    expect(cookiesOf(response)).not.toMatch(/session_token=[^;]/);
  });

  it("signs a returning person in without the confirmations, on the same account", async () => {
    const first = await throughGoogle("greturn@example.com", { ageConfirmed: true, privacyAccepted: true });
    const again = await throughGoogle("greturn@example.com", {});
    const id = async (r: Response) => (await getUser(new Headers({ cookie: cookiesOf(r) })))?.id;
    expect(await id(again)).toBe(await id(first));
    expect(again.headers.get("location")).toBe(`${SITE}/lessons`);
    expect(await userCount("greturn@example.com")).toBe(1);
  });

  it("joins the account that first signed up with a code, and both ways in keep working", async () => {
    const byCode = (await getUser(new Headers({ cookie: await signIn(emails, "both@example.com") })))!;
    const response = await throughGoogle("both@example.com", {});
    expect((await getUser(new Headers({ cookie: cookiesOf(response) })))?.id).toBe(byCode.id);
    expect(await userCount("both@example.com")).toBe(1);
    const [linked] = await getDb().select().from(accounts).where(eq(accounts.userId, byCode.id));
    expect(linked).toMatchObject({ providerId: "google", accessToken: null, idToken: null });
    expect((await getUser(new Headers({ cookie: await signIn(emails, "both@example.com") })))?.id).toBe(byCode.id);
    expect(await getDb().select().from(consents).where(eq(consents.userId, byCode.id))).toHaveLength(2);
  });

  it("does not join accounts when Google has not verified the email", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await signIn(emails, "victim@example.com");
    const response = await throughGoogle("victim@example.com", {}, { verified: false });
    expect(cookiesOf(response)).not.toMatch(/session_token=[^;]/);
  });

  it("returns a person who cancels to where they started, signed out", async () => {
    const started = await googleStart(post("/", { returnTo: "/lessons", ageConfirmed: true, privacyAccepted: true }));
    const state = new URL((await started.json()).url).searchParams.get("state");
    const response = await callback(get(`/api/auth/callback/google?error=access_denied&state=${state}`, cookiesOf(started)));
    const location = new URL(response.headers.get("location")!);
    expect(location.origin + location.pathname).toBe(`${SITE}/lessons`);
    expect(location.searchParams.get("error")).toBe("access_denied");
    expect(cookiesOf(response)).not.toMatch(/session_token=[^;]/);
  });

  it("only returns to this site", async () => {
    for (const returnTo of ["https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)"])
      expect((await googleStart(post("/", { returnTo }))).status).toBe(400);
  });
});

describe("requests from other sites", () => {
  it("are refused", async () => {
    for (const origin of ["https://evil.test", "null"])
      expect((await sendCode(post("/", { email: "a@example.com" }, "", origin))).status).toBe(403);
    expect(emails).toEqual([]);
  });
});

describe("admin two-step login", () => {
  it("keeps out users, and admins who have not finished the second step", async () => {
    const cookie = await signIn(emails, "plain@example.com");
    const headers = new Headers({ cookie });
    await expect(requireAdmin(new Headers())).rejects.toMatchObject({ status: 401 });
    await expect(requireAdmin(headers)).rejects.toMatchObject({ status: 403 });
    await getDb().update(users).set({ role: "admin" }).where(eq(users.email, "plain@example.com"));
    await expect(requireAdmin(headers)).rejects.toMatchObject({ status: 403 });
  });

  it("verifies one session at a time and never accepts a code twice", async () => {
    const { cookie, key } = await signInAdmin(emails, "admin1@example.com");
    expect((await requireAdmin(new Headers({ cookie }))).email).toBe("admin1@example.com");

    const second = new Headers({ cookie: await signIn(emails, "admin1@example.com") });
    await expect(requireAdmin(second)).rejects.toMatchObject({ status: 403 });
    const user = (await getUser(second))!;
    await expect(setupKey(user)).rejects.toMatchObject({ status: 409 });
    await expect(verifyMfa(user, await totp(key))).rejects.toMatchObject({ code: "INVALID_CODE" });
    await verifyMfa(user, await totp(key, 1));
    expect((await requireAdmin(second)).id).toBe(user.id);
  });

  it("accepts each recovery code once", async () => {
    const { user, recoveryCodes } = await signInAdmin(emails, "admin2@example.com");
    expect(recoveryCodes).toHaveLength(10);
    await verifyMfa(user, recoveryCodes[0].toUpperCase());
    await expect(verifyMfa(user, recoveryCodes[0])).rejects.toMatchObject({ code: "INVALID_CODE" });
  });

  it("locks after five wrong codes, even sent together", async () => {
    const { user, recoveryCodes, key } = await signInAdmin(emails, "admin3@example.com");
    const tries = await Promise.allSettled(Array.from({ length: 8 }, () => verifyMfa(user, "wrong")));
    const codes = tries.map((t) => (t as PromiseRejectedResult).reason.code);
    expect(codes.filter((c) => c === "INVALID_CODE")).toHaveLength(5);
    expect(codes.filter((c) => c === "RATE_LIMITED")).toHaveLength(3);
    await expect(verifyMfa(user, recoveryCodes[0])).rejects.toMatchObject({ code: "RATE_LIMITED" });
    await expect(verifyMfa(user, await totp(key, 1))).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("stores the key encrypted", async () => {
    const { key, user } = await signInAdmin(emails, "admin4@example.com");
    const [row] = await getDb().select().from(adminMfa).where(eq(adminMfa.userId, user.id));
    expect(row.secretEncrypted).not.toContain(key);
  });
});
