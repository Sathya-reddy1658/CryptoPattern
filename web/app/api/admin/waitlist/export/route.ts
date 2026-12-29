import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { sealed } from "@/server/http";
import { exportWaitlist } from "@/server/waitlist";

export const POST = adminForm(z.object({}), async (_input, admin) => {
  // The first character tells Excel the file is UTF-8.
  return sealed(new Response(`\uFEFF${await exportWaitlist(admin.id)}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="waiting-list.csv"',
    },
  }));
}, { freshCodeFor: "/admin/waitlist" });
