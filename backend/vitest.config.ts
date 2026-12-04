import { defineConfig } from "vitest/config";

// Two projects: "unit" needs no database; "db" resets safeplate_test (npm run db:reset:test) and loads
// test/fixture.sql once before its files, which then run one at a time against that database.
export default defineConfig({
  test: {
    projects: [
      { test: { name: "unit", include: ["test/unit/**/*.test.ts"], testTimeout: 30_000 } },
      {
        test: {
          name: "db",
          include: ["test/db/**/*.test.ts"],
          globalSetup: ["test/global-setup.ts"],
          fileParallelism: false,
          testTimeout: 60_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
