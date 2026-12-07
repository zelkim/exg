import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

/** Brings the test database schema up to date once per `vitest` run. */
export default function setup() {
  const root = resolve(__dirname, "../..");
  const url = process.env.TEST_DATABASE_URL ?? "postgresql://exg:exg@localhost:5440/exg_test";
  const run = (args: string[]) =>
    execFileSync("pnpm", ["exec", "prisma", ...args], {
      cwd: root,
      env: { ...process.env, DATABASE_URL: url },
      stdio: "pipe",
    });
  if (!existsSync(resolve(root, "src/generated/prisma/client.ts"))) run(["generate"]);
  run(["migrate", "deploy"]);
}
