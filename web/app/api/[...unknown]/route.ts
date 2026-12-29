import { HttpError, route } from "@/server/http";

/** Any other address under /api. Without this, visitors would get the site's whole 404 page here, scripts included. */
const unknown = route({ name: "unknown", max: 300, windowSeconds: 60 }, async () => {
  throw new HttpError(404, "NOT_FOUND", "Not found.");
});

export { unknown as DELETE, unknown as GET, unknown as PATCH, unknown as POST, unknown as PUT };
