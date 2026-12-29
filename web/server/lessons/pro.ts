import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { proLessons } from "@/db/schema";
import type { Locale, ProLessonResult } from "@/lib/contracts";
import { hasProAccess } from "../billing/access";
import { getUser } from "../session";

/**
 * The only way to a whole PRO lesson. Call it from a page with `await headers()`, inside <Suspense>, and never in
 * a "use cache" function: a saved page would show the lesson to everyone.
 */
export async function readProLesson(headers: Headers, slug: string, locale: Locale): Promise<ProLessonResult> {
  const user = await getUser(headers);
  if (!user) return { access: "signed-out" };
  if (!(await hasProAccess(user))) return { access: "pro-required" };
  const [row] = await getDb()
    .select()
    .from(proLessons)
    .where(and(eq(proLessons.slug, slug), eq(proLessons.locale, locale)));
  return row ? { access: "open", lesson: { ...row, updatedAt: row.updatedAt.toISOString() } } : { access: "missing" };
}
