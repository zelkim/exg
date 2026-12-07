// Creates .env from .env.example on first run and fills in generated secrets.
// Safe to run repeatedly: existing values are never overwritten.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = resolve(root, ".env");
const examplePath = resolve(root, ".env.example");

export function ensureEnv() {
  const example = readFileSync(examplePath, "utf8");
  let env = existsSync(envPath) ? readFileSync(envPath, "utf8") : example;
  let changed = !existsSync(envPath);

  // Add any keys that were introduced in .env.example after .env was created.
  const present = new Set(
    env
      .split("\n")
      .map((line) => line.match(/^([A-Z0-9_]+)=/)?.[1])
      .filter(Boolean),
  );
  for (const line of example.split("\n")) {
    const key = line.match(/^([A-Z0-9_]+)=/)?.[1];
    if (key && !present.has(key)) {
      env = `${env.replace(/\n*$/, "\n")}${line}\n`;
      changed = true;
    }
  }

  // Generate secrets that are still blank.
  const generated = { BETTER_AUTH_SECRET: () => randomBytes(32).toString("base64") };
  for (const [key, make] of Object.entries(generated)) {
    const blank = new RegExp(`^${key}=(""|'')?$`, "m");
    if (blank.test(env)) {
      env = env.replace(blank, `${key}="${make()}"`);
      changed = true;
    }
  }

  if (changed) {
    writeFileSync(envPath, env);
    console.log("[env] .env is ready");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) ensureEnv();
