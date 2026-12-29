import path from "node:path";
import { defineConfig } from "vitest/config";

/** Asks the real model the test questions. Costs money, so it is not part of `npm test`. See docs/handover-backend.md. */
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname) } },
  test: { include: ["tests/assistant.check.ts"], testTimeout: 300_000, hookTimeout: 30_000 },
});
