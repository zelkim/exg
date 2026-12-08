import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createUser } from "@/test/factories";
import { resetDatabase } from "@/test/db";
import { checkUsername, completeOnboarding, updateUsername, validateUsername } from "./service";
import { getCurrentUserById } from "@/features/auth/service";

beforeEach(resetDatabase);

describe("validateUsername", () => {
  it.each([
    ["a", "Too short"],
    ["  a  ", "Too short"],
    ["a".repeat(31), "Too long"],
    ["emoji🎁", "Use letters, numbers, spaces and . _ - ' &"],
    ["<b>hi</b>", "Use letters, numbers, spaces and . _ - ' &"],
    ["...", "Include at least one letter or number"],
  ])("rejects %s", (name, reason) => {
    expect(validateUsername(name)).toEqual({ ok: false, reason });
  });

  it.each(["Bea.Santos_2", "Tita Baby", "Jun-jun", "Ma'am Joy", "Ñora", "Tom & Jerry", "Ate Lyn 2"])("accepts %s", (name) => {
    expect(validateUsername(name)).toEqual({ ok: true, username: name });
  });

  it("trims and collapses whitespace", () => {
    expect(validateUsername("  migo ")).toEqual({ ok: true, username: "migo" });
    expect(validateUsername(" Tita   Baby ")).toEqual({ ok: true, username: "Tita Baby" });
  });
});

describe("checkUsername", () => {
  it("treats names that differ only in case or spacing as taken", async () => {
    await createUser({ username: "Tita Baby" });
    const viewer = await createUser({ username: null });
    expect(await checkUsername(viewer.id, "tita   BABY")).toEqual({ available: false, reason: "That username is taken" });
  });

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
    const result = await completeOnboarding(me.id, { username: "<script>" });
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
