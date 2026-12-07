// `pnpm dev`: one command from a fresh clone to a running app.
//   1. make sure .env exists
//   2. start Postgres + SeaweedFS and wait until they are healthy
//   3. generate the Prisma client and apply migrations
//   4. start Next.js
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ensureEnv } from "./ensure-env.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const servicesOnly = process.argv.includes("--services-only");

function run(label, command, args) {
  console.log(`[dev] ${label}`);
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit" });
  if (result.status !== 0) {
    console.error(`[dev] failed: ${command} ${args.join(" ")}`);
    process.exit(result.status ?? 1);
  }
}

ensureEnv();

run("starting Postgres and SeaweedFS", "docker", ["compose", "up", "-d", "--wait"]);

if (existsSync(resolve(root, "prisma/schema.prisma"))) {
  run("generating Prisma client", "pnpm", ["exec", "prisma", "generate"]);
  const migrations = resolve(root, "prisma/migrations");
  if (existsSync(migrations) && readdirSync(migrations).length > 0) {
    run("applying migrations", "pnpm", ["exec", "prisma", "migrate", "deploy"]);
  }
}

if (servicesOnly) process.exit(0);

const next = spawn("pnpm", ["exec", "next", "dev", ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => next.kill(signal));
next.on("exit", (code) => process.exit(code ?? 0));
