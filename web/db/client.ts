import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/server/env";

let cached: { pool: Pool; db: NodePgDatabase } | undefined;

function connect() {
  const pool = new Pool({ connectionString: env().DATABASE_URL, max: 10, idleTimeoutMillis: 5_000 });
  // An idle connection dropped by the server must not crash the process.
  pool.on("error", (error) => console.error("Idle database connection dropped:", error.message));
  // Lets Vercel close idle connections before it pauses the function (Neon and Vercel both advise this).
  attachDatabasePool(pool);
  return { pool, db: drizzle({ client: pool }) };
}

/** Connects on first use, so building the site needs no database. */
export function getDb(): NodePgDatabase {
  return (cached ??= connect()).db;
}

export async function closeDb() {
  await cached?.pool.end();
  cached = undefined;
}

/** The database, or an open transaction on it. */
export type Db = Pick<NodePgDatabase, "select" | "insert" | "update" | "delete" | "execute">;
