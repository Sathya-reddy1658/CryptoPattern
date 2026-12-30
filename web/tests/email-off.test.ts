import { expect, it, vi } from "vitest";
import { POST as sendCode } from "@/app/api/auth/email/send-code/route";
import { GET as session } from "@/app/api/auth/session/route";
import { captureEmails, createTestDatabase, get, post } from "./setup";

vi.stubEnv("GOOGLE_CLIENT_ID", "client");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
createTestDatabase();
// After the helper, which switches printing on.
vi.stubEnv("EMAIL_TRANSPORT", "off");

it("with email off, only Google is offered and no code is sent or printed", async () => {
  const emails = captureEmails();
  expect(await (await session(get("/api/auth/session"))).json()).toEqual({ signedIn: false, signInMethods: ["google"] });
  expect((await sendCode(post("/api/auth/email/send-code", { email: "a@example.com" }))).status).toBe(503);
  expect(emails).toEqual([]);
});
