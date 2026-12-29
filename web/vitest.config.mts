import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname), "server-only": path.resolve(import.meta.dirname, "tests/fixtures/server-only.ts") } },
  test: { include: ["tests/**/*.test.ts"], testTimeout: 15_000, hookTimeout: 30_000 },
});
