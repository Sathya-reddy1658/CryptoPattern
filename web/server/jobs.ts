import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { jobClaims } from "@/db/schema";

/** True for one caller only, at most once per `seconds`, across all servers. */
export async function claimJob(job: string, seconds: number): Promise<boolean> {
  const claimed = await getDb()
    .insert(jobClaims)
    .values({ job, claimedAt: sql`now()` })
    .onConflictDoUpdate({
      target: jobClaims.job,
      set: { claimedAt: sql`now()` },
      setWhere: sql`${jobClaims.claimedAt} <= now() - make_interval(secs => ${seconds})`,
    })
    .returning({ job: jobClaims.job });
  return claimed.length === 1;
}

export async function finishJob(job: string) {
  await getDb()
    .insert(jobClaims)
    .values({ job, claimedAt: sql`now()`, finishedAt: sql`now()` })
    .onConflictDoUpdate({ target: jobClaims.job, set: { finishedAt: sql`now()` } });
}

/** When the job last finished without a problem. */
export async function lastFinished(job: string): Promise<Date | null> {
  const [row] = await getDb().select({ at: jobClaims.finishedAt }).from(jobClaims).where(eq(jobClaims.job, job));
  return row?.at ?? null;
}
