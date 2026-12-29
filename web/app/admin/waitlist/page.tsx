import { hasFreshCode } from "@/server/admin/fresh-code";
import { adminPage } from "@/server/admin/page";
import { waitlistCounts } from "@/server/waitlist";
import { AdminHeader, FreshCode, Submit } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function WaitlistPage() {
  const fresh = await hasFreshCode(await adminPage("/admin/waitlist"));
  const counts = await waitlistCounts();
  return (
    <>
      <AdminHeader title="Waiting list" />
      {!fresh && <FreshCode page="/admin/waitlist" />}
      <main className="max-w-xl space-y-4">
        <p>Waiting for PRO: {counts.pro.toLocaleString("en-IN")}</p>
        <p>Waiting for the app: {counts.app.toLocaleString("en-IN")}</p>
        <form method="post" action="/api/admin/waitlist/export" className="space-y-3">
          <p>
            The file has each person&apos;s own removal link. Put it in every email you send them, and use the list only for
            what they joined. Download a new copy before each email, so people who left are not contacted.
          </p>
          <Submit>Download as a spreadsheet (CSV)</Submit>
        </form>
      </main>
    </>
  );
}
