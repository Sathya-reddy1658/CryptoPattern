import { isEnabled } from "../flags";
import { HttpError } from "../http";

/** Signals look like pages that do not exist until the owner turns them on. */
export async function requireSignalsOn() {
  if (!(await isEnabled("public_signals"))) throw new HttpError(404, "NOT_FOUND", "Not found.");
}
