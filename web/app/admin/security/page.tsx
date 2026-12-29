import { adminPage } from "@/server/admin/page";
import { SECURITY_EVENTS, securityOverview } from "@/server/security/log";
import { AdminHeader, Table, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function SecurityPage() {
  await adminPage("/admin/security");
  const { counts, latest } = await securityOverview();
  return (
    <>
      <AdminHeader title="Security" />
      <main className="space-y-8">
        <section>
          <h2 className="mb-2 text-xl font-bold">How often</h2>
          <Table head={["What", "Last 24 hours", "Last 7 days", "Last 30 days"]}>
            {counts.map((c) => (
              <tr key={c.kind}>
                <td>{c.label}</td>
                <td>{c.day}</td>
                <td>{c.week}</td>
                <td>{c.month}</td>
              </tr>
            ))}
          </Table>
          <p className="mt-2 text-sm">
            At most 1,000 of each are saved per day. Entries are removed after 365 days. You get an email for an admin sign-in, locked admin codes and a sharp rise in refused tries, at most one of each per hour.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xl font-bold">Newest</h2>
          <p className="mb-2">Who and where are scrambled on purpose: the same letters mean the same person or the same network.</p>
          {latest.length === 0 && <p>Nothing yet.</p>}
          {latest.length > 0 && (
            <Table head={["Time", "What", "Who", "Where from", "Detail"]}>
              {latest.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Time at={e.at} />
                  </td>
                  <td>{SECURITY_EVENTS[e.kind as keyof typeof SECURITY_EVENTS] ?? e.kind}</td>
                  <td>{e.account?.slice(0, 8)}</td>
                  <td>{e.address?.slice(0, 8)}</td>
                  <td className="break-all">{Object.entries(e.detail).map(([k, v]) => `${k}: ${v}`).join(", ")}</td>
                </tr>
              ))}
            </Table>
          )}
        </section>
      </main>
    </>
  );
}
