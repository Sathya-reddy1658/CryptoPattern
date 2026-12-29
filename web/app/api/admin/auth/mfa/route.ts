import { z } from "zod";
import { adminForm } from "@/server/admin/form";
import { FRESH_CODE_PAGES } from "@/server/admin/fresh-code";
import { verifyMfa } from "@/server/admin/mfa";
import { escapeHtml, htmlPage, seeOther } from "@/server/html";
import { clientIp } from "@/server/http";

export const POST = adminForm(
  z.object({ code: z.string().max(40), next: z.enum(FRESH_CODE_PAGES).optional() }),
  async ({ code, next }, admin, req) => {
    const { recoveryCodes } = await verifyMfa(admin, code, clientIp(req));
    if (!recoveryCodes) return seeOther(next ?? "/admin");
    return htmlPage(
      "Two-step login is on",
      `<p>Write down these recovery codes and keep them offline. Each works once if you lose your phone. They will not be shown again.</p>
<ul>${recoveryCodes.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}</ul><p><a href="/admin">I have saved them, continue</a></p>`,
    );
  },
  { secondStep: false },
);
