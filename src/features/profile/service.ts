import { fail, ok, okVoid, type ActionResult } from "@/features/shared/result";
import { usernameKeyOf } from "@/features/auth/contract";
import { db } from "@/lib/db";
import { AVATAR_VARIANT, ImageDecodeError, storeImage } from "@/lib/images";
import { imageUrl } from "@/lib/people";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { deleteObject } from "@/lib/s3";
import { AVATAR_ACCEPT, AVATAR_FIELD, AVATAR_MAX_BYTES, type AvatarDTO, type UsernameCheckDTO } from "./contract";
import { USERNAME_TAKEN, usernameInputSchema, usernameSchema } from "./schema";

export function validateUsername(raw: unknown): { ok: true; username: string } | { ok: false; reason: string } {
  const parsed = usernameSchema.safeParse(raw);
  return parsed.success ? { ok: true, username: parsed.data } : { ok: false, reason: parsed.error.issues[0].message };
}

async function isTakenByOther(userId: string, username: string) {
  const owner = await db.user.findUnique({ where: { usernameKey: usernameKeyOf(username) }, select: { id: true } });
  return owner !== null && owner.id !== userId;
}

export async function checkUsername(userId: string, raw: unknown): Promise<UsernameCheckDTO> {
  const valid = validateUsername(raw);
  if (!valid.ok) return { available: false, reason: valid.reason };
  if (await isTakenByOther(userId, valid.username)) return { available: false, reason: USERNAME_TAKEN };
  return { available: true };
}

async function setUsername(userId: string, input: unknown, markOnboarded: boolean): Promise<ActionResult> {
  const parsed = usernameInputSchema.safeParse(input);
  if (!parsed.success) {
    const reason = parsed.error.issues[0].message;
    return fail("VALIDATION", reason, { username: reason });
  }
  const { username } = parsed.data;
  if (await isTakenByOther(userId, username)) {
    return fail("CONFLICT", `${USERNAME_TAKEN}.`, { username: USERNAME_TAKEN });
  }
  try {
    const user = await db.user.findUnique({ where: { id: userId }, select: { onboardedAt: true } });
    if (!user) return fail("UNAUTHENTICATED", "Please sign in again.");
    await db.user.update({
      where: { id: userId },
      data: {
        username,
        usernameKey: usernameKeyOf(username),
        name: username,
        ...(markOnboarded && !user.onboardedAt ? { onboardedAt: new Date() } : {}),
      },
    });
  } catch (error) {
    // Lost a race with someone claiming the same name between the check and the write.
    if (isUniqueViolation(error)) return fail("CONFLICT", `${USERNAME_TAKEN}.`, { username: USERNAME_TAKEN });
    throw error;
  }
  return okVoid();
}

/** Sets the username and marks onboarding finished. */
export const completeOnboarding = (userId: string, input: unknown) => setUsername(userId, input, true);

export const updateUsername = (userId: string, input: unknown) => setUsername(userId, input, false);

// ---------------------------------------------------------------------------
// Display picture
// ---------------------------------------------------------------------------

export const AVATAR_TYPES = AVATAR_ACCEPT.split(",");

/** Validates and re-encodes the upload to a 512px WebP, stores it, and swaps it in. */
export async function uploadAvatar(userId: string, formData: FormData): Promise<ActionResult<AvatarDTO>> {
  const file = formData.get(AVATAR_FIELD);
  if (!(file instanceof File) || file.size === 0) {
    return fail("VALIDATION", "Choose a picture to upload.", { [AVATAR_FIELD]: "Required" });
  }
  if (!AVATAR_TYPES.includes(file.type)) {
    return fail("VALIDATION", "Use a JPEG, PNG or WebP picture.", { [AVATAR_FIELD]: "Unsupported file type" });
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return fail("VALIDATION", "That picture is over 8 MB.", { [AVATAR_FIELD]: "Too large" });
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { avatarKey: true } });
  if (!user) return fail("UNAUTHENTICATED", "Please sign in again.");

  let key: string;
  try {
    key = await storeImage(Buffer.from(await file.arrayBuffer()), "avatars", AVATAR_VARIANT);
  } catch (error) {
    if (error instanceof ImageDecodeError) {
      return fail("VALIDATION", "We couldn't read that picture. Try a different one.", { [AVATAR_FIELD]: "Unreadable image" });
    }
    console.error("[profile] avatar upload failed", error);
    return fail("UPSTREAM", "Uploading failed. Try again in a moment.");
  }
  await db.user.update({ where: { id: userId }, data: { avatarKey: key } });
  await deleteObject(user.avatarKey);
  return ok({ avatarUrl: imageUrl(key)! });
}

export async function removeAvatar(userId: string): Promise<ActionResult> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { avatarKey: true } });
  if (!user) return fail("UNAUTHENTICATED", "Please sign in again.");
  if (user.avatarKey) {
    await db.user.update({ where: { id: userId }, data: { avatarKey: null } });
    await deleteObject(user.avatarKey);
  }
  return okVoid();
}
