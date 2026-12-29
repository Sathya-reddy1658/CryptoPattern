import { z } from "zod";
import { htmlError, seeOther } from "@/server/html";
import { checkOrigin, clientIp, enforceLimit, readForm } from "@/server/http";
import { emailField, sendSignInCode } from "@/server/sign-in";

/** Works the same for every email, so it does not reveal who is an admin. */
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await enforceLimit({ name: "send-code-ip", max: 60, windowSeconds: 3600 }, `ip:${clientIp(req)}`);
    const { email } = await readForm(req, z.object({ email: emailField }));
    await sendSignInCode(email, req.headers);
    return seeOther("/admin/login?sent=1");
  } catch (error) {
    return htmlError(error);
  }
}
