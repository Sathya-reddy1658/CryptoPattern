import { hasFreshCode } from "@/server/admin/fresh-code";
import { adminPage } from "@/server/admin/page";
import { listFlags } from "@/server/flags";
import { getSetting } from "@/server/settings";
import { AdminHeader, Field, FreshCode, Submit, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function FlagsPage() {
  const fresh = await hasFreshCode(await adminPage("/admin/flags"));
  const [flags, free] = await Promise.all([listFlags(), getSetting("free_active_signals")]);
  return (
    <>
      <AdminHeader title="Settings" />
      {!fresh && <FreshCode page="/admin/flags" />}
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
        <form method="post" action="/api/admin/settings" className="max-w-xl space-y-3">
          <h2 className="text-xl font-bold">Free signals</h2>
          <Field
            label="Open signals everyone can see in full"
            hint="The oldest open ones are free. The rest are locked for people without PRO. Closed signals are always free."
            name="free_active_signals"
            type="number"
            inputMode="numeric"
            min={0}
            max={999}
            defaultValue={free}
            required
          />
          <Submit>Save</Submit>
        </form>
      </main>
    </>
  );
}
