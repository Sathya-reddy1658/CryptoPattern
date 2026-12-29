import { hasFreshCode } from "@/server/admin/fresh-code";
import { adminPage } from "@/server/admin/page";
import { listPro } from "@/server/billing/entitlements";
import { AdminHeader, Field, FreshCode, Submit, Table, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function ProPage() {
  const fresh = await hasFreshCode(await adminPage("/admin/pro"));
  const members = await listPro();
  return (
    <>
      <AdminHeader title="PRO" />
      {!fresh && <FreshCode page="/admin/pro" />}
      <main className="space-y-8">
        <form method="post" action="/api/admin/pro/grant" className="max-w-xl space-y-3">
          <h2 className="text-xl font-bold">Give PRO</h2>
          <p>PRO shows every open signal in full and opens the PRO lessons, breakdowns, signal emails and the unlimited journal. If the person already has PRO, the new period replaces it.</p>
          <Field label="Email of their account" name="email" type="email" autoComplete="off" required />
          <label className="block">
            <span className="font-medium">For how long</span>
            <select name="days" className="mt-1 w-full rounded border border-neutral-500 p-2">
              <option value="30">30 days</option>
              <option value="90">90 days</option>
              <option value="365">1 year</option>
              <option value="forever">No end date</option>
            </select>
          </label>
          <Submit>Give PRO</Submit>
        </form>
        <section>
          <h2 className="mb-2 text-xl font-bold">People with PRO now ({members.length})</h2>
          {members.length > 0 && (
            <Table head={["Email", "Since", "Until", ""]}>
              {members.map((m) => (
                <tr key={m.userId}>
                  <td className="break-all">{m.email}</td>
                  <td>
                    <Time at={m.startsAt} />
                  </td>
                  <td>{m.endsAt ? <Time at={m.endsAt} /> : "No end date"}</td>
                  <td>
                    <form method="post" action="/api/admin/pro/end">
                      <input type="hidden" name="userId" value={m.userId} />
                      <button className="cursor-pointer py-2 underline" aria-label={`End PRO now for ${m.email}`}>
                        End now
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </section>
      </main>
    </>
  );
}
