import { adminPage } from "@/server/admin/page";
import { Field, Submit } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function VerifyPage() {
  await adminPage("/admin/verify");
  return (
    <main className="max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Second step</h1>
      <form method="post" action="/api/admin/auth/mfa" className="space-y-3">
        <Field
          label="Code from your authenticator app"
          hint="Lost your phone? Type a recovery code instead."
          name="code"
          required
          autoComplete="one-time-code"
        />
        <Submit>Continue</Submit>
      </form>
    </main>
  );
}
