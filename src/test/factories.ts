import { randomUUID } from "node:crypto";
import { usernameKeyOf } from "@/features/auth/contract";
import { db } from "@/lib/db";

let counter = 0;

/** An onboarded user (pass `username: null` for one who has not onboarded). */
export async function createUser(overrides: { username?: string | null; email?: string } = {}) {
  counter += 1;
  const username = overrides.username === undefined ? `user${counter}_${randomUUID().slice(0, 6)}` : overrides.username;
  return db.user.create({
    data: {
      id: randomUUID(),
      name: username ?? "",
      email: overrides.email ?? `user${counter}-${randomUUID().slice(0, 8)}@example.com`,
      emailVerified: true,
      username,
      usernameKey: username ? usernameKeyOf(username) : null,
      onboardedAt: username ? new Date() : null,
    },
  });
}

export async function createUsers(n: number) {
  const users = [];
  for (let i = 0; i < n; i++) users.push(await createUser());
  return users;
}
