import { db } from "@/lib/db";
import { imageUrl } from "@/lib/people";
import type { CurrentUserDTO } from "./contract";

export async function getCurrentUserById(userId: string): Promise<CurrentUserDTO | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, username: true, avatarKey: true, onboardedAt: true },
  });
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    avatarUrl: imageUrl(user.avatarKey),
    onboarded: user.onboardedAt !== null && user.username !== null,
  };
}
