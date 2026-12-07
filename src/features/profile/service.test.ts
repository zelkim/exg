import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createUser } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { checkUsername, completeOnboarding, updateUsername, validateUsername } from "./service";
import { getCurrentUserById } from "@/features/auth/service";

beforeEach(resetDatabase);

describe("validateUsername", () => {
  it.each([
    ["ab", "Too short"],
    ["a".repeat(21), "Too long"],
    ["has space", "Use letters, numbers, underscores or periods"],
    ["emoji🎁", "Use letters, numbers, underscores or periods"],
  ])("rejects %s", (name, reason) => {
    expect(validateUsername(name)).toEqual({ ok: false, reason });
  });

  it("accepts letters, digits, underscore and period", () => {
    expect(validateUsername("Bea.Santos_2")).toEqual({ ok: true, username: "Bea.Santos_2" });
  });

  it("trims surrounding whitespace", () => {
    expect(validateUsername("  migo ")).toEqual({ ok: true, username: "migo" });
  });
});

describe("checkUsername", () => {
  it("is case-insensitive about taken names", async () => {
    await createUser({ username: "Migo" });
    const viewer = await createUser({ username: null });
    expect(await checkUsername(viewer.id, "migo")).toEqual({ available: false, reason: "That username is taken" });
    expect(await checkUsername(viewer.id, "MIGO")).toMatchObject({ available: false });
    expect(await checkUsername(viewer.id, "migo2")).toEqual({ available: true });
  });

  it("treats your own current name as available", async () => {
    const me = await createUser({ username: "sean" });
    expect(await checkUsername(me.id, "Sean")).toEqual({ available: true });
  });

  it("returns the validation reason for invalid names", async () => {
    const me = await createUser({ username: null });
    expect(await checkUsername(me.id, "a")).toEqual({ available: false, reason: "Too short" });
  });
});

describe("completeOnboarding", () => {
  it("sets the username and marks the user onboarded", async () => {
    const me = await createUser({ username: null });
    const result = await completeOnboarding(me.id, { username: "Trish_R" });
    expect(result.ok).toBe(true);
    const current = await getCurrentUserById(me.id);
    expect(current).toMatchObject({ username: "Trish_R", onboarded: true, avatarUrl: null, email: me.email });
  });

  it("rejects a name taken in another case", async () => {
    await createUser({ username: "paolo" });
    const me = await createUser({ username: null });
    const result = await completeOnboarding(me.id, { username: "PAOLO" });
    expect(result).toMatchObject({ ok: false, error: { code: "CONFLICT", fieldErrors: { username: "That username is taken" } } });
  });

  it("rejects invalid input", async () => {
    const me = await createUser({ username: null });
    const result = await completeOnboarding(me.id, { username: "no spaces" });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
  });

  it("handles a race on the unique key as a conflict", async () => {
    const a = await createUser({ username: null });
    const b = await createUser({ username: null });
    const [ra, rb] = await Promise.all([
      completeOnboarding(a.id, { username: "same" }),
      completeOnboarding(b.id, { username: "SAME" }),
    ]);
    expect([ra.ok, rb.ok].sort()).toEqual([false, true]);
  });
});

describe("updateUsername", () => {
  it("changes the username of an onboarded user", async () => {
    const me = await createUser({ username: "old_name" });
    expect((await updateUsername(me.id, { username: "new.name" })).ok).toBe(true);
    const row = await db.user.findUniqueOrThrow({ where: { id: me.id } });
    expect(row).toMatchObject({ username: "new.name", usernameKey: "new.name" });
  });

  it("allows changing only the letter case of your own name", async () => {
    const me = await createUser({ username: "sean" });
    expect((await updateUsername(me.id, { username: "Sean" })).ok).toBe(true);
  });
});

describe("getCurrentUserById", () => {
  it("returns null for an unknown id", async () => {
    expect(await getCurrentUserById("nope")).toBeNull();
  });

  it("reports onboarded false before a username is chosen", async () => {
    const me = await createUser({ username: null });
    expect(await getCurrentUserById(me.id)).toMatchObject({ username: null, onboarded: false });
  });
});
