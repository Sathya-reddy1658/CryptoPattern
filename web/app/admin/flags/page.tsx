import { adminPage } from "@/server/admin/page";
import { listFlags } from "@/server/flags";
import { AdminHeader, Field, Submit, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function FlagsPage() {
  await adminPage("/admin/flags");
  const flags = await listFlags();
  return (
    <>
      <AdminHeader title="Feature flags" />
      <main className="space-y-8">
        {flags.map((flag) => (
          <form key={flag.key} method="post" action="/api/admin/flags" className="max-w-xl space-y-3">
            <h2 className="text-xl font-bold">
              {flag.key}: {flag.enabled ? "ON" : "Off"}
            </h2>
            <p>{flag.description}</p>
            {flag.updatedAt && (
              <p className="text-sm">
                Last changed <Time at={flag.updatedAt} />
              </p>
            )}
            <input type="hidden" name="key" value={flag.key} />
            <input type="hidden" name="enabled" value={String(!flag.enabled)} />
            {!flag.enabled && <Field label={`Type ${flag.key} to switch it on`} name="confirm" autoComplete="off" required />}
            <Submit>{flag.enabled ? "Switch off" : "Switch on"}</Submit>
          </form>
        ))}
      </main>
    </>
  );
}
