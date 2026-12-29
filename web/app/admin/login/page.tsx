import { Field, Submit } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { sent, notadmin } = await searchParams;
  return (
    <main className="max-w-md space-y-6">
      <h1 className="text-2xl font-bold">Admin sign-in</h1>
      {notadmin && <p role="alert">This account is not an admin. Sign in with a different email.</p>}
      {sent && <p role="status">If the email is correct, a code is on its way. Enter it below.</p>}
      <form method="post" action="/api/admin/auth/send-code" className="space-y-3">
        <h2 className="font-bold">1. Get a code</h2>
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Submit>Email me a code</Submit>
      </form>
      <form method="post" action="/api/admin/auth/sign-in" className="space-y-3">
        <h2 className="font-bold">2. Enter the code</h2>
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="6-digit code" name="code" inputMode="numeric" required autoComplete="one-time-code" />
        <Submit>Sign in</Submit>
      </form>
    </main>
  );
}
