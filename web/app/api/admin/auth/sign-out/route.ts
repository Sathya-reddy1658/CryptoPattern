import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { getDb } from "@/db/client";
import { sessions } from "@/db/schema";
import { audit } from "@/server/audit";
import { seeOther } from "@/server/html";
import { eq } from "drizzle-orm";

export const POST = adminForm(
  z.object({}),
  async (_input, admin) => {
    await getDb().transaction(async (tx) => {
      await tx.delete(sessions).where(eq(sessions.id, admin.sessionId));
      await audit(tx, admin.id, "admin.sign_out");
    });
    return seeOther("/admin/login");
  },
  { secondStep: false },
);
