import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { verifyMfa } from "@/server/admin/mfa";
import { escapeHtml, htmlPage, seeOther } from "@/server/html";

export const POST = adminForm(
  z.object({ code: z.string().max(40) }),
  async ({ code }, admin) => {
    const { recoveryCodes } = await verifyMfa(admin, code);
    if (!recoveryCodes) return seeOther("/admin");
    return htmlPage(
      "Two-step login is on",
      `<p>Write down these recovery codes and keep them offline. Each works once if you lose your phone. They will not be shown again.</p>
<ul>${recoveryCodes.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}</ul><p><a href="/admin">I have saved them, continue</a></p>`,
    );
  },
  { secondStep: false },
);
