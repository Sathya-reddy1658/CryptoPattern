import { expect, it, vi } from "vitest";
import { POST as consent } from "@/app/api/assistant/consent/route";
import { GET as assistant } from "@/app/api/assistant/route";
import { POST as emailSignIn } from "@/app/api/auth/email/sign-in/route";
import { POST as sendCode } from "@/app/api/auth/email/send-code/route";
import { POST as googleStart } from "@/app/api/auth/google/start/route";
import { GET as session } from "@/app/api/auth/session/route";
import { POST as signOut } from "@/app/api/auth/sign-out/route";
import { ASSISTANT_NOTICE_VERSION } from "@/config/assistant";
import { setFlag } from "@/server/flags";
import { captureEmails, cookiesOf, createTestDatabase, post } from "./setup";

createTestDatabase();
const SITE = "https://site.example";
vi.stubEnv("SITE_URL", SITE);
vi.stubEnv("GOOGLE_CLIENT_ID", "client");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
const send = (body: object, cookie = "") => post("/", body, cookie, SITE);
const read = (cookie: string) => new Request(SITE, { headers: { cookie } });

/** What a browser demands of a "__Host-" cookie. Without it the cookie is thrown away and nobody can sign in. */
const strict = (cookie: string) => {
  expect(cookie).toMatch(/^__Host-/);
  expect(cookie).toMatch(/; Path=\/(;|$)/);
  expect(cookie).toMatch(/; Secure/);
  expect(cookie).toMatch(/; HttpOnly/);
  expect(cookie).toMatch(/; SameSite=Lax/i);
  expect(cookie).not.toMatch(/; Domain=/i);
};

it("on https every cookie is tied to exactly this host, and signing in and out works", async () => {
  const emails = captureEmails();
  const all: string[] = [];
  await sendCode(send({ email: "ann@example.com" }));
  const code = /code is (\d{6})/.exec(emails.at(-1)!)![1];
  const response = await emailSignIn(send({ email: "ann@example.com", code, ageConfirmed: true, privacyAccepted: true }));
  expect(response.status).toBe(200);
  const cookie = cookiesOf(response);
  expect(await (await session(read(cookie))).json()).toMatchObject({ signedIn: true });
  // The same value under the plain name is not believed.
  expect(await (await session(read(cookie.replaceAll("__Host-", "")))).json()).toMatchObject({ signedIn: false });
  const out = await signOut(send({}, cookie));
  expect(await (await session(read(cookie))).json()).toMatchObject({ signedIn: false });
  const google = await googleStart(send({}));
  await setFlag("test", "assistant", true);
  const guest = await consent(send({ noticeVersion: ASSISTANT_NOTICE_VERSION, ageConfirmed: true }));
  for (const r of [response, out, google, guest]) {
    expect(r.headers.getSetCookie().length).toBeGreaterThan(0);
    all.push(...r.headers.getSetCookie());
  }
  all.forEach(strict);
  expect((await (await assistant(read(cookiesOf(guest)))).json()).consent.needed).toBe(false);
});
