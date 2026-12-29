import { auth } from "@/server/auth";
import { route } from "@/server/http";

/** Google sends the browser back here. The only Better Auth address open to the internet. */
export const GET = route({ name: "google-callback", max: 120, windowSeconds: 3600 }, (req) => auth().handler(req));
