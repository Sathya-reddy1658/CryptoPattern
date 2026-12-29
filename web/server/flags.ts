import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { featureFlags } from "@/db/schema";
import { audit } from "./audit";
import { isLocal } from "./local";

/** Every switch the code knows. */
export const FLAGS = {
  assistant:
    "The AI assistant on public pages. Until you change it, it is on for local work and off on the live site. Without a key, or after the daily spending stop, it only searches the lessons.",
  paper_saves:
    "Paper trading for signed-in people. Off: nobody can open, change, close, import or reset, and nothing is saved when someone opens the page. Reading still works. Stops and targets passed in the meantime are worked out from past prices once it is on again. \"Save to journal\" is not covered: it belongs to the journal. On until you change it.",
  public_signals: "Shows signals and results to visitors. Until you change it, it is on for local work and off on the live site.",
  sign_ups: "New accounts. Off: people who already have an account can still sign in. On until you change it.",
} as const;
export type Flag = keyof typeof FLAGS;

const untouched = (key: Flag) => key === "paper_saves" || key === "sign_ups" || isLocal();

/** A switch nobody has touched: the two emergency switches are on, the rest only for local work. */
export async function isEnabled(key: Flag): Promise<boolean> {
  const [flag] = await getDb().select({ enabled: featureFlags.enabled }).from(featureFlags).where(eq(featureFlags.key, key));
  return flag?.enabled ?? untouched(key);
}

export async function listFlags() {
  const rows = await getDb().select().from(featureFlags).orderBy(asc(featureFlags.key));
  return (Object.keys(FLAGS) as Flag[]).map((key) => {
    const row = rows.find((r) => r.key === key);
    return { key, description: FLAGS[key], enabled: row?.enabled ?? untouched(key), updatedAt: row?.updatedAt ?? null };
  });
}

export async function setFlag(actor: string, key: Flag, enabled: boolean) {
  await getDb().transaction(async (tx) => {
    const updatedAt = new Date();
    await tx
      .insert(featureFlags)
      .values({ key, enabled, updatedAt })
      .onConflictDoUpdate({ target: featureFlags.key, set: { enabled, updatedAt } });
    await audit(tx, actor, "flag.set", { key, enabled });
  });
}
