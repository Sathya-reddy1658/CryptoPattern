import { auth } from "@/server/auth";
import { route, sealed } from "@/server/http";

/** Google sends the browser back here. The only Better Auth address open to the internet. */
export const GET = route({ name: "google-callback", max: 120, windowSeconds: 3600 }, async (req) => {
  const { status, headers, body } = await auth().handler(req);
  // Copied, because the headers of an answer made elsewhere can be locked.
  return sealed(new Response(body, { status, headers }));
});
