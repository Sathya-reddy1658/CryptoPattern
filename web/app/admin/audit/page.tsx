import { adminPage } from "@/server/admin/page";
import { recentAudit } from "@/server/audit";
import { AdminHeader, Table, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function AuditPage() {
  await adminPage("/admin/audit");
  const entries = await recentAudit();
  return (
    <>
      <AdminHeader title="Audit log" />
      <main>
        <p className="mb-4">The latest {entries.length} admin actions. Entries cannot be edited or deleted.</p>
        <Table head={["Time", "Who", "Action", "Detail"]}>
          {entries.map((e) => (
            <tr key={e.id}>
              <td>
                <Time at={e.createdAt} />
              </td>
              <td>{e.actor}</td>
              <td>{e.action}</td>
              <td className="break-all">{JSON.stringify(e.detail)}</td>
            </tr>
          ))}
        </Table>
      </main>
    </>
  );
}
