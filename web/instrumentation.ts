/** Runs once when the server starts, before it answers anyone. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  // The pages alone, with sample data and no database, need no settings.
  if (!process.env.VERCEL && !process.env.DATABASE_URL && process.env.NEXT_PUBLIC_API_MODE !== "live") return;
  const { env } = await import("./server/env");
  try {
    env();
  } catch (error) {
    console.error(`The server did not start. ${error instanceof Error ? error.message : ""}`);
    // On Vercel an error here fails every request. On another machine the program has to stop by itself.
    if (process.env.VERCEL) throw error;
    process.exit(1);
  }
}
