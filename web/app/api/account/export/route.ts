import type { AccountExportResponse } from "@/lib/contracts";
import { exportAccount } from "@/server/account/export";
import { enforceLimit, json, route } from "@/server/http";
import { requireUser } from "@/server/session";

export const GET = route({ name: "export-ip", max: 60, windowSeconds: 3600 }, async (req) => {
  const user = await requireUser(req.headers);
  await enforceLimit({ name: "export", max: 10, windowSeconds: 3600 }, `user:${user.id}`);
  return json<AccountExportResponse>(await exportAccount(user), {
    headers: { "content-disposition": 'attachment; filename="my-data.json"' },
  });
});
