/**
 * Admin roles, from a terminal with DATABASE_URL set. There is no web page for this on purpose.
 *   npm run admin -- grant you@example.com       make an existing account an admin
 *   npm run admin -- revoke you@example.com      remove the role and the two-step login
 *   npm run admin -- reset-mfa you@example.com   lost phone and recovery codes: set up two-step login again
 */
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "@/db/client";
import { adminMfa, sessions, users } from "@/db/schema";
import { audit } from "../audit";

async function main() {
  const [command, email] = process.argv.slice(2);
  if (!["grant", "revoke", "reset-mfa"].includes(command) || !email)
    throw new Error("Use: npm run admin -- grant|revoke|reset-mfa email");
  await getDb().transaction(async (tx) => {
    const [user] = await tx.select().from(users).where(eq(users.email, email.trim().toLowerCase()));
    if (!user) throw new Error("No account has that email. Sign in on the website once first.");
    if (command !== "reset-mfa")
      await tx.update(users).set({ role: command === "grant" ? "admin" : "user" }).where(eq(users.id, user.id));
    if (command !== "grant") {
      await tx.delete(adminMfa).where(eq(adminMfa.userId, user.id));
    }
    // Every change ends old sessions, so nobody already signed in gains from it.
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
    await audit(tx, "cli", `admin.${command}`, { userId: user.id });
  });
  console.log("Done. Sign in again at /admin/login.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
