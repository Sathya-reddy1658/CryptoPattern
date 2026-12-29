import { waitUntil } from "@vercel/functions";
import { z } from "zod";
import { sendDeletionLink } from "@/server/account/delete";
import { htmlError, htmlPage } from "@/server/html";
import { checkOrigin, clientIp, enforceLimit, readForm } from "@/server/http";
import { emailField } from "@/server/sign-in";

const form = z.object({ email: emailField });

export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await enforceLimit({ name: "delete-link-ip", max: 60, windowSeconds: 3600 }, `ip:${clientIp(req)}`);
    const { email } = await readForm(req, form);
    await enforceLimit({ name: "delete-link", max: 5, windowSeconds: 3600 }, `email:${email}`);
    // Sent after answering, so the reply takes the same time whether or not the account exists.
    waitUntil(sendDeletionLink(email).catch((error: unknown) => console.error("Deletion link not sent:", error)));
    return htmlPage(
      "Check your email",
      "<p>If that email has an account, a link to delete it is on its way. The link works for one hour.</p>",
    );
  } catch (error) {
    return htmlError(error);
  }
}
