import { z } from "zod";
import type { AccountDeleteRequest, AccountDeleteResponse } from "@/lib/contracts";
import { deleteAccount } from "@/server/account/delete";
import { auth } from "@/server/auth";
import { htmlPage } from "@/server/html";
import { json, readJson, route } from "@/server/http";
import { requireUser } from "@/server/session";
import { withCookies } from "@/server/sign-in";

const body: z.ZodType<AccountDeleteRequest> = z.object({ confirm: z.literal(true) });

/** A plain page that works from any link, with no app and no sign-in (app stores ask for this). */
export const GET = route({ name: "delete-page", max: 120, windowSeconds: 60 }, async () =>
  htmlPage(
    "Delete your account",
    `<p>This removes your account, lesson progress, streak, trade journal, saved settings, any PRO access, and your place on our waiting lists. It cannot be undone.</p>
<p>A few things stay for a while. Backup copies are replaced within about two weeks. Our security log keeps scrambled entries without your name or email for up to one year, so we can find out about attacks.</p>
<p>Enter your email and we will send you a link to confirm.</p>
<form method="post" action="/api/account/delete/request"><label>Email <input type="email" name="email" required autocomplete="email"></label><button>Send the link</button></form>`,
  ),
);

/** Deletes the signed-in account straight away. */
export const POST = route({ name: "delete-ip", max: 60, windowSeconds: 3600 }, async (req) => {
  const user = await requireUser(req.headers);
  await readJson(req, body);
  const signedOut = await auth().api.signOut({ headers: req.headers, asResponse: true });
  await deleteAccount(user.id);
  return withCookies(json<AccountDeleteResponse>({ deleted: true }), signedOut.headers.getSetCookie());
});
