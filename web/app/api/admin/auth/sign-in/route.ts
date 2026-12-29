import { z } from "zod";
import { htmlError, seeOther } from "@/server/html";
import { checkOrigin, clientIp, enforceLimit, readForm } from "@/server/http";
import { codeField, emailField, signInWithCode, withCookies } from "@/server/sign-in";

/** Signs in an existing account. The role and second step are checked by every admin page after this. */
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await enforceLimit({ name: "use-code-ip", max: 120, windowSeconds: 3600 }, `ip:${clientIp(req)}`);
    const cookies = await signInWithCode(await readForm(req, z.object({ email: emailField, code: codeField })), req.headers);
    return withCookies(seeOther("/admin"), cookies);
  } catch (error) {
    return htmlError(error);
  }
}
