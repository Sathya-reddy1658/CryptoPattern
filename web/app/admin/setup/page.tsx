import { renderSVG } from "uqr";
import { setupKey } from "@/server/admin/mfa";
import { adminPage } from "@/server/admin/page";
import { Field, Submit } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function SetupPage() {
  const admin = await adminPage("/admin/setup");
  const { uri, key } = await setupKey(admin);
  const qr = `data:image/svg+xml;base64,${Buffer.from(renderSVG(uri)).toString("base64")}`;
  return (
    <main className="max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Set up two-step login</h1>
      <p>Scan this with an authenticator app, such as Google Authenticator, then type the 6-digit code it shows.</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small inline image, nothing to optimise */}
      <img src={qr} alt="QR code for your authenticator app" width={240} height={240} />
      <p>
        On this phone? <a className="underline" href={uri}>Open the app</a>, or type this key by hand:
        <code className="block break-all">{key}</code>
      </p>
      <form method="post" action="/api/admin/auth/mfa" className="space-y-3">
        <Field label="Code from the app" name="code" inputMode="numeric" required autoComplete="one-time-code" />
        <Submit>Switch on</Submit>
      </form>
    </main>
  );
}
