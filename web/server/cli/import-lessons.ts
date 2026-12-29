/**
 * Puts the whole PRO lessons into the database, from a folder that is never pushed to the public repo:
 *   npm run lessons:import -- /path/to/content-pro
 * Files are <locale>/<slug>.mdx. Safe to run again after changes.
 */
import path from "node:path";
import { closeDb } from "@/db/client";
import { importProLessons } from "../lessons/import";

async function main() {
  const folder = process.argv[2];
  if (!folder) throw new Error("Use: npm run lessons:import -- /path/to/content-pro");
  const { imported, notInFolder } = await importProLessons(path.resolve(folder));
  console.log(`${imported} lesson files are in the database.`);
  if (notInFolder.length > 0) console.log(`Also in the database but not in this folder, left as they are: ${notInFolder.join(", ")}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(closeDb);
