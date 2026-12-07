import { config } from "dotenv";
import { defineConfig } from "vitest/config";

config({ path: ".env", quiet: true });

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      // `server-only` throws outside React Server Components; it is a no-op guard in tests.
      "server-only": new URL("./src/test/server-only.ts", import.meta.url).pathname,
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globalSetup: ["src/test/global-setup.ts"],
    // Integration tests share one test database, so files run one at a time.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      // Tests must never touch the dev database.
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://exg:exg@localhost:5440/exg_test",
      // A real key in .env must never spend credits from a test; tests stub their own.
      SERPER_API_KEY: "",
    },
  },
});
