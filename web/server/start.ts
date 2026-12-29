import { env } from "./env";

/** The server does not start with settings that are not safe. */
export function checkSettings() {
  // The pages alone, with sample data and no database, need no settings.
  if (!process.env.VERCEL && !process.env.DATABASE_URL && process.env.NEXT_PUBLIC_API_MODE !== "live") return;
  try {
    env();
  } catch (error) {
    console.error(`The server did not start. ${error instanceof Error ? error.message : ""}`);
    // On Vercel an error here fails every request. On another machine the program has to stop by itself.
    if (process.env.VERCEL) throw error;
    process.exit(1);
  }
}
