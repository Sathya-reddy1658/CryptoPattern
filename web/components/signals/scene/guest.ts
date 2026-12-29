import "server-only";
import { cacheLife } from "next/cache";
import type { SignalResponse, SignalsResponse } from "@/lib/contracts";
import { sampleSignals } from "@/lib/ui/mock/signals";
import type { BoardData } from "./use-board";

/*
 * What a visitor without an account may see, put into the page itself, so it is there at once and without JavaScript.
 * These pages are kept and shown to everybody. So the viewer below is always a guest: never read a cookie or an account
 * here, and never pass `seesAll: true`. The browser asks the API again for what this person may see.
 */
const GUEST = { seesAll: false } as const;
const live = () => process.env.NEXT_PUBLIC_API_MODE === "live";

const nothing: SignalsResponse = { signals: [], nextCursor: null, counts: { waiting: 0, active: 0, closed: 0 }, checkedAt: null };

/** Null when the database does not answer, for example while the site is being built. Then the browser asks by itself. */
export async function guestBoard(): Promise<BoardData | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  if (!live()) return join(sampleSignals({ status: "active" }), sampleSignals({ status: "waiting" }), sampleSignals({ status: "closed" }));
  try {
    const [{ isEnabled }, { listSignals }, { lastChecked }] = await Promise.all([import("@/server/flags"), import("@/server/signals/view"), import("@/server/signals/tracker")]);
    if (!(await isEnabled("public_signals"))) return join(nothing, nothing, nothing);
    const [active, waiting, closed, at] = await Promise.all([listSignals({ status: "active" }, GUEST), listSignals({ status: "waiting" }, GUEST), listSignals({ status: "closed" }, GUEST), lastChecked()]);
    const checkedAt = at?.toISOString() ?? null;
    return join({ ...active, checkedAt }, { ...waiting, checkedAt }, { ...closed, checkedAt });
  } catch {
    return null;
  }
}

function join(active: SignalsResponse, waiting: SignalsResponse, closed: SignalsResponse): BoardData {
  return { signals: [...active.signals, ...waiting.signals, ...closed.signals], next: { active: active.nextCursor, waiting: waiting.nextCursor, closed: closed.nextCursor }, counts: closed.counts, checkedAt: closed.checkedAt };
}

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Null when it could not be read, "missing" when there is no such signal. */
export async function guestSignal(id: string): Promise<SignalResponse | "missing" | null> {
  // Example signals have short names instead of ids. The browser loads them itself.
  if (!live()) return null;
  if (!ID.test(id)) return "missing";
  return readOne(id.toLowerCase());
}

async function readOne(id: string): Promise<SignalResponse | "missing" | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  try {
    const [{ isEnabled }, { getSignal }, { lastChecked }] = await Promise.all([import("@/server/flags"), import("@/server/signals/view"), import("@/server/signals/tracker")]);
    if (!(await isEnabled("public_signals"))) return "missing";
    const [signal, at] = await Promise.all([getSignal(id, GUEST), lastChecked()]);
    return signal ? { signal, checkedAt: at?.toISOString() ?? null } : "missing";
  } catch {
    return null;
  }
}
